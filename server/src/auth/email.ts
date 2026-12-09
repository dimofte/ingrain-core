import nodemailer from 'nodemailer';
import type { Config } from '../config.js';
import type { Mailer } from '../mail/types.js';

export type OtpIntent = 'login' | 'register';

const SITE_URL = 'https://example.com';
const SUPPORT_EMAIL = 'support@example.com';

/**
 * The login / sign-up code email. Branded "Ingrain" end to end (subject, heading,
 * footer) to match the From name: a brand mismatch or a bare code-only body is what
 * spam filters (Yahoo especially) read as phishing. "eql" is the internal project
 * name and must not appear here.
 */
export function renderOtpEmail(
  code: string,
  intent: OtpIntent
): { subject: string; html: string; text: string } {
  const register = intent === 'register';
  const subject = register ? 'Your Ingrain sign-up code' : 'Your Ingrain sign-in code';
  const lead = register
    ? 'Enter this code in Ingrain to finish creating your account:'
    : 'Enter this code in Ingrain to sign in:';
  const why = `You're getting this email because someone asked to ${
    register ? 'create an Ingrain account' : 'sign in to Ingrain'
  } with this address. The code expires in 10 minutes. If it wasn't you, you can ignore this email.`;
  const footer = `Ingrain · example.com · Questions? ${SUPPORT_EMAIL}`;

  const html = [
    '<div style="font-family: Georgia, serif; color: #222; max-width: 480px;">',
    `<h2 style="margin: 0 0 16px;">${subject}</h2>`,
    `<p>${lead}</p>`,
    `<p style="font-size: 32px; font-weight: bold; letter-spacing: 6px; margin: 24px 0;">${code}</p>`,
    `<p style="color: #555;">${why}</p>`,
    '<hr style="border: none; border-top: 1px solid #ddd; margin: 24px 0;">',
    `<p style="font-family: Arial, sans-serif; font-size: 12px; color: #888;">Ingrain · <a href="${SITE_URL}" style="color: #888;">example.com</a> · Questions? <a href="mailto:${SUPPORT_EMAIL}" style="color: #888;">${SUPPORT_EMAIL}</a></p>`,
    '</div>',
    '',
  ].join('\n');
  const text = `${lead}\n\n${code}\n\n${why}\n\n--\n${footer}\n`;
  return { subject, html, text };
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
