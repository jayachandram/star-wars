const { google } = require('googleapis');

function getServiceAccountCredentials() {
    if (process.env.GOOGLE_SERVICE_ACCOUNT_KEY) {
        try {
            return JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY);
        } catch (err) {
            throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY is invalid JSON.');
        }
    }

    const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY;

    if (!clientEmail || !privateKey) {
        throw new Error(
            'Google Sheets auth is not configured. Set GOOGLE_SERVICE_ACCOUNT_KEY or GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY.'
        );
    }

    return {
        client_email: clientEmail,
        private_key: privateKey.replace(/\\n/g, '\n'),
    };
}

async function getSheetsClient() {
    const credentials = getServiceAccountCredentials();
    const auth = new google.auth.JWT({
        email: credentials.client_email,
        key: credentials.private_key,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    await auth.authorize();
    return google.sheets({ version: 'v4', auth });
}

async function ensureSheetExists(sheets, spreadsheetId, sheetName) {
    const response = await sheets.spreadsheets.get({
        spreadsheetId,
        includeGridData: false,
    });

    const sheet = response.data.sheets?.find((item) => item.properties?.title === sheetName);
    if (sheet) {
        return;
    }

    await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
            requests: [
                {
                    addSheet: {
                        properties: {
                            title: sheetName,
                        },
                    },
                },
            ],
        },
    });
}

async function ensureHeaderRow(sheets, spreadsheetId, sheetName) {
    const range = `${sheetName}!A1:D1`;
    const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range,
    });

    const values = response.data.values;
    if (!values || values.length === 0 || !values[0].some((cell) => cell !== '')) {
        await sheets.spreadsheets.values.update({
            spreadsheetId,
            range,
            valueInputOption: 'RAW',
            requestBody: {
                values: [['Resource', 'Record ID', 'Created At', 'Details']],
            },
        });
    }
}

async function appendGoogleSheetRow(resourceName, record) {
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;
    if (!spreadsheetId) {
        throw new Error('Google Sheet ID is not configured. Set GOOGLE_SHEET_ID.');
    }

    const sheetName = process.env.GOOGLE_SHEET_NAME || 'NewAdds';
    const sheets = await getSheetsClient();

    await ensureSheetExists(sheets, spreadsheetId, sheetName);
    await ensureHeaderRow(sheets, spreadsheetId, sheetName);

    const rowValues = [
        [
            resourceName,
            record._id?.toString() || '',
            new Date().toISOString(),
            JSON.stringify(record),
        ],
    ];

    await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `${sheetName}!A:D`,
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
            values: rowValues,
        },
    });
}

module.exports = {
    appendGoogleSheetRow,
};