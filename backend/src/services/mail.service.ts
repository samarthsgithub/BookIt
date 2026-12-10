import nodemailer, { Transporter } from 'nodemailer';
import { Resend } from 'resend';
import { env } from '../config/env';

let transporter: Transporter;
let resend: Resend;

function getTransporter(): Transporter {
  if (transporter) return transporter;
  transporter = env.SMTP_HOST
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      })
    : // No SMTP configured: "send" to a JSON transport and log it, so local setup works without credentials.
      nodemailer.createTransport({ jsonTransport: true });
  return transporter;
}

export interface MailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
}

export async function sendMail(input: MailInput): Promise<void> {
  // Resend is an HTTPS API (port 443), so it isn't affected by hosts that block or severely
  // throttle outbound raw SMTP (port 465/587) -- that's exactly what broke delivery on Render's
  // free tier. Preferred whenever it's configured; SMTP remains a fallback for other hosts.
  if (env.RESEND_API_KEY) {
    resend ??= new Resend(env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: env.MAIL_FROM,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      attachments: input.attachments?.map((a) => ({ filename: a.filename, content: a.content })),
    });
    if (error) throw new Error(error.message);
    return;
  }

  const info = await getTransporter().sendMail({ from: env.MAIL_FROM, ...input });
  if (!env.mailEnabled && !env.isTest) {
    console.info(`[mail:dev] No mail provider configured. Would send "${input.subject}" to ${input.to} (id ${info.messageId})`);
  }
}
