import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export interface TicketPdfData {
  code: string;
  attendeeName: string;
  attendeeEmail: string;
  eventName: string;
  ticketName: string;
  whenText: string;
  whereText: string;
  organizerName: string;
  verifyUrl: string;
}

/** Builds a one-page PDF ticket with a QR code that links to the confirmation page. */
export async function generateTicketPdf(data: TicketPdfData): Promise<Buffer> {
  const qr = await QRCode.toBuffer(data.verifyUrl, { margin: 1, width: 220 });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A5', layout: 'landscape', margin: 0 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const width = doc.page.width;
    const height = doc.page.height;

    doc.rect(0, 0, width, 70).fill('#4f46e5');
    doc.fillColor('#ffffff').fontSize(11).text('EVENT TICKET', 32, 18);
    doc.fontSize(20).text(data.eventName, 32, 34, { width: width - 64, ellipsis: true, height: 26 });

    const left = 32;
    let y = 100;
    const row = (label: string, value: string) => {
      doc.fillColor('#64748b').fontSize(9).text(label.toUpperCase(), left, y);
      doc.fillColor('#0f172a').fontSize(13).text(value, left, y + 12, { width: width - 300 });
      y += 44;
    };
    row('Attendee', `${data.attendeeName} (${data.attendeeEmail})`);
    row('Ticket', data.ticketName);
    row('When', data.whenText);
    row('Where', data.whereText);

    doc.image(qr, width - 240, 100, { width: 200 });
    doc.fillColor('#0f172a').fontSize(14).text(data.code, width - 240, 306, { width: 200, align: 'center' });

    doc.moveTo(0, height - 40).lineTo(width, height - 40).strokeColor('#e2e8f0').stroke();
    doc.fillColor('#64748b').fontSize(9).text(`Organized by ${data.organizerName}  •  Show this QR code at the entrance`, 32, height - 27);

    doc.end();
  });
}
