import nodemailer from 'nodemailer';
import type { Config } from '../config.js';
import type { Mailer } from '../mail/types.js';

export type OtpIntent = 'login' | 'register';

const SUBJECT = 'Your eql login code';

/** Ported from supabase/templates/magic_link.html (login) and confirmation.html (register). */
export function renderOtpEmail(
  code: string,
  intent: OtpIntent
): { subject: string; html: string; text: string } {
  const lead =
    intent === 'register'
      ? 'Enter this code to finish creating your account:'
      : 'Enter this code to sign in:';
  const footer =
    "This code expires in 10 minutes. If you didn't request it, you can ignore this email.";
  const html = [
    '<h2>Your eql login code</h2>',
    '',
    `<p>${lead}</p>`,
    '',
    `<p style="font-size: 32px; font-weight: bold; letter-spacing: 6px; margin: 24px 0;">${code}</p>`,
    '',
    `<p>${footer}</p>`,
    '',
  ].join('\n');
  const text = `${lead}\n\n${code}\n\n${footer}\n`;
  return { subject: SUBJECT, html, text };
}

/** SMTP mailer: Mailpit locally (no auth), Resend SMTP (implicit TLS on 465) elsewhere. */
export function createMailer(config: Config): Mailer {
  const { host, port, user, pass, from } = config.smtp;
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    ...(user ? { auth: { user, pass } } : {}),
  });
  return {
    async send(to, subject, html, text) {
      await transport.sendMail({ from, to, subject, html, text });
    },
  };
}
