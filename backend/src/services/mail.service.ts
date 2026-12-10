import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';

let transporter: Transporter;

function getTransporter(): Transporter {
  if (transporter) return transporter;
  transporter = env.mailEnabled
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
  const info = await getTransporter().sendMail({ from: env.MAIL_FROM, ...input });
  if (!env.mailEnabled && !env.isTest) {
    console.info(`[mail:dev] SMTP not configured. Would send "${input.subject}" to ${input.to} (id ${info.messageId})`);
  }
}
