const { Resend } = require('resend');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const { appendGoogleSheetRow } = require('./googleSheets');

const resend = new Resend(process.env.RESEND_API_KEY);
const excelFilePath = path.join(__dirname, '..', 'data', 'new-adds.xlsx');

async function ensureExcelFile(headers) {
    const dir = path.dirname(excelFilePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    const workbook = new ExcelJS.Workbook();
    if (fs.existsSync(excelFilePath)) {
        await workbook.xlsx.readFile(excelFilePath);
    }

    let worksheet = workbook.getWorksheet('NewAdds');
    if (!worksheet) {
        worksheet = workbook.addWorksheet('NewAdds');
        worksheet.addRow(headers);
    }

    return { workbook, worksheet };
}

async function appendExcelRow(resourceName, record) {
    if (process.env.GOOGLE_SHEET_ID) {
        await appendGoogleSheetRow(resourceName, record);
        return;
    }

    const headers = ['Resource', 'Record ID', 'Created At', 'Details'];
    const { workbook, worksheet } = await ensureExcelFile(headers);

    const rowValues = [
        resourceName,
        record._id?.toString() || '',
        new Date().toISOString(),
        JSON.stringify(record),
    ];

    worksheet.addRow(rowValues);
    await workbook.xlsx.writeFile(excelFilePath);
}

async function sendResendEmail(resourceName, record) {
    const fromEmail = process.env.RESEND_FROM_EMAIL;
    const toEmail = process.env.RESEND_TO_EMAIL;

    if (!fromEmail || !toEmail) {
        throw new Error('RESEND_FROM_EMAIL and RESEND_TO_EMAIL must be set');
    }

    await resend.emails.send({
        from: fromEmail,
        to: toEmail,
        subject: `New ${resourceName} record added`,
        html: `
      <h1>New ${resourceName} added</h1>
      <p><strong>ID:</strong> ${record._id || 'N/A'}</p>
      <p><strong>Name/Title:</strong> ${record.name || record.title || 'N/A'}</p>
      <pre style="white-space: pre-wrap;">${JSON.stringify(record, null, 2)}</pre>
    `,
    });
}

module.exports = {
    appendExcelRow,
    sendResendEmail,
};
