interface ConfirmationEmailData {
  attendeeName: string;
  eventName: string;
  code: string;
  ticketName: string;
  whenText: string;
  whereText: string;
  confirmationUrl: string;
  organizerName: string;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function registrationConfirmationEmail(data: ConfirmationEmailData) {
  const d = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, escapeHtml(v)])) as unknown as ConfirmationEmailData;
  const subject = `You're registered: ${data.eventName}`;
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#f4f4f7;padding:24px">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
      <div style="background:#4f46e5;color:#ffffff;padding:24px">
        <p style="margin:0;font-size:13px;opacity:.85">Registration confirmed</p>
        <h1 style="margin:6px 0 0;font-size:22px">${d.eventName}</h1>
      </div>
      <div style="padding:24px;color:#0f172a;font-size:15px;line-height:1.6">
        <p>Hi ${d.attendeeName},</p>
        <p>Your registration is confirmed. Keep this email; you'll need your registration ID at check-in.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <tr><td style="padding:6px 0;color:#64748b">Registration ID</td><td style="padding:6px 0;font-weight:bold">${d.code}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b">Ticket</td><td style="padding:6px 0">${d.ticketName}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b">When</td><td style="padding:6px 0">${d.whenText}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b">Where</td><td style="padding:6px 0">${d.whereText}</td></tr>
        </table>
        <p><a href="${d.confirmationUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none">View your ticket</a></p>
        <p style="color:#64748b;font-size:13px">Your ticket with a QR code is attached as a PDF.<br/>Organized by ${d.organizerName}.</p>
      </div>
    </div>
  </div>`;
  const text = [
    `Hi ${data.attendeeName},`,
    `Your registration for ${data.eventName} is confirmed.`,
    `Registration ID: ${data.code}`,
    `Ticket: ${data.ticketName}`,
    `When: ${data.whenText}`,
    `Where: ${data.whereText}`,
    `View your ticket: ${data.confirmationUrl}`,
  ].join('\n');
  return { subject, html, text };
}
