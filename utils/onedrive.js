const { Buffer } = require('buffer');

const GRAPH_BASE_URL = 'https://graph.microsoft.com/v1.0';

function buildShareId(shareUrl) {
    const encoded = Buffer.from(shareUrl).toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    return `u!${encoded}`;
}

async function graphFetch(path, token, options = {}) {
    const url = path.startsWith('http') ? path : `${GRAPH_BASE_URL}${path}`;
    const headers = {
        Authorization: `Bearer ${token}`,
        ...options.headers,
    };

    if (!headers['Content-Type'] && options.body) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, { ...options, headers });
    const rawText = await response.text();
    const data = rawText ? JSON.parse(rawText) : null;

    if (!response.ok) {
        const message = data?.error?.message || rawText || response.statusText;
        const error = new Error(`Graph API error (${response.status}): ${message}`);
        error.status = response.status;
        throw error;
    }

    return data;
}

async function getGraphAccessToken() {
    if (process.env.MS_GRAPH_ACCESS_TOKEN) {
        return process.env.MS_GRAPH_ACCESS_TOKEN;
    }

    const clientId = process.env.MS_GRAPH_CLIENT_ID;
    const tenantId = process.env.MS_GRAPH_TENANT_ID;
    const clientSecret = process.env.MS_GRAPH_CLIENT_SECRET;

    if (!clientId || !tenantId || !clientSecret) {
        throw new Error(
            'OneDrive Graph auth is not configured. Set MS_GRAPH_ACCESS_TOKEN or MS_GRAPH_CLIENT_ID, MS_GRAPH_CLIENT_SECRET, and MS_GRAPH_TENANT_ID.'
        );
    }

    const tokenUrl = `https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/oauth2/v2.0/token`;
    const body = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        scope: 'https://graph.microsoft.com/.default',
        grant_type: 'client_credentials',
    }).toString();

    const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
    });

    if (!response.ok) {
        const raw = await response.text();
        throw new Error(`Failed to acquire Graph token: ${response.status} ${raw}`);
    }

    const json = await response.json();
    return json.access_token;
}

function getWorkbookBasePath() {
    if (process.env.ONEDRIVE_SHARE_URL) {
        const shareId = buildShareId(process.env.ONEDRIVE_SHARE_URL);
        return `/shares/${shareId}/driveItem/workbook`;
    }

    if (process.env.ONEDRIVE_ITEM_ID) {
        if (process.env.ONEDRIVE_DRIVE_ID) {
            return `/drives/${process.env.ONEDRIVE_DRIVE_ID}/items/${process.env.ONEDRIVE_ITEM_ID}/workbook`;
        }
        return `/me/drive/items/${process.env.ONEDRIVE_ITEM_ID}/workbook`;
    }

    throw new Error('OneDrive Excel path is not configured. Set ONEDRIVE_SHARE_URL or ONEDRIVE_ITEM_ID.');
}

function toExcelColumn(columnIndex) {
    let letter = '';
    while (columnIndex > 0) {
        const remainder = (columnIndex - 1) % 26;
        letter = String.fromCharCode(65 + remainder) + letter;
        columnIndex = Math.floor((columnIndex - 1) / 26);
    }
    return letter;
}

async function getWorksheetId(workbookBasePath, worksheetName, token) {
    const list = await graphFetch(`${workbookBasePath}/worksheets`, token);
    const existing = list.value.find((sheet) => sheet.name === worksheetName);
    if (existing) {
        return existing.id;
    }

    const created = await graphFetch(`${workbookBasePath}/worksheets/add`, token, {
        method: 'POST',
        body: JSON.stringify({ name: worksheetName }),
    });

    return created.id;
}

async function getUsedRowCount(workbookBasePath, worksheetId, token) {
    try {
        const range = await graphFetch(
            `${workbookBasePath}/worksheets/${worksheetId}/usedRange(valuesOnly=true)`,
            token
        );
        return Array.isArray(range.values) ? range.values.length : 0;
    } catch (err) {
        if (err.status === 404) {
            return 0;
        }
        throw err;
    }
}

async function writeRange(workbookBasePath, worksheetId, address, values, token) {
    await graphFetch(`${workbookBasePath}/worksheets/${worksheetId}/range(address='${address}')`, token, {
        method: 'PATCH',
        body: JSON.stringify({ values }),
    });
}

async function appendOneDriveRow(resourceName, record) {
    const token = await getGraphAccessToken();
    const workbookBasePath = getWorkbookBasePath();
    const worksheetName = process.env.ONEDRIVE_EXCEL_SHEET_NAME || 'NewAdds';
    const worksheetId = await getWorksheetId(workbookBasePath, worksheetName, token);

    const headers = ['Resource', 'Record ID', 'Created At', 'Details'];
    const rowCount = await getUsedRowCount(workbookBasePath, worksheetId, token);

    if (rowCount === 0) {
        const headerRange = `A1:${toExcelColumn(headers.length)}1`;
        await writeRange(workbookBasePath, worksheetId, headerRange, [headers], token);
    }

    const nextRow = rowCount === 0 ? 2 : rowCount + 1;
    const rowValues = [
        resourceName,
        record._id?.toString() || '',
        new Date().toISOString(),
        JSON.stringify(record),
    ];
    const rowRange = `A${nextRow}:${toExcelColumn(rowValues.length)}${nextRow}`;
    await writeRange(workbookBasePath, worksheetId, rowRange, [rowValues], token);
}

module.exports = {
    appendOneDriveRow,
};
