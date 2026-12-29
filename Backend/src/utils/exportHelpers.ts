import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

export function stringifyCsv(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const escapeCell = (val: string | number | boolean | null | undefined): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map(escapeCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(','));
  }
  return lines.join('\r\n');
}

export async function buildExcelBuffer(
  sheetTitle: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Gift Project Super Admin';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetTitle.slice(0, 31));

  sheet.addRow(headers);
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF3D5C8' },
    };
  });

  for (const row of rows) {
    sheet.addRow(row.map((cell) => (cell === null || cell === undefined ? '' : cell)));
  }

  sheet.columns.forEach((col) => {
    col.width = 22;
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function buildPdfBuffer(
  reportTitle: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 36, size: 'A4', layout: 'landscape' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(16).font('Helvetica-Bold').text(reportTitle);
    doc.fontSize(9).font('Helvetica').fillColor('#555555').text(`Generated at: ${new Date().toISOString()}`);
    doc.moveDown(1);

    const colWidth = Math.max(60, Math.floor((doc.page.width - 72) / Math.max(1, headers.length)));
    let y = doc.y;

    const drawRow = (cells: string[], isHeader = false) => {
      if (y > doc.page.height - 50) {
        doc.addPage();
        y = 36;
      }
      doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(8).fillColor('#111827');
      cells.forEach((cell, idx) => {
        doc.text(cell.slice(0, 28), 36 + idx * colWidth, y, {
          width: colWidth - 4,
          ellipsis: true,
        });
      });
      y += isHeader ? 20 : 16;
    };

    drawRow(headers, true);
    for (const row of rows.slice(0, 500)) {
      drawRow(row.map((v) => (v === null || v === undefined ? '' : String(v))));
    }

    doc.end();
  });
}
