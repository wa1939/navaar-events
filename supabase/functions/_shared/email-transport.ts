/**
 * Provider-neutral e-mail transport for Edge Functions.
 *
 *   EMAIL_PROVIDER=resend   → Resend REST API   (RESEND_API_KEY)
 *   EMAIL_PROVIDER=smtp     → any SMTP provider  (SMTP_URL, e.g. smtp://user:pass@host:465)
 *   EMAIL_PROVIDER=console  → logs the message, sends nothing (local development)
 *
 * Shared by the auth "Send Email" hook (transactional auth mail) and the
 * pgmq queue processor (admin-triggered mail). Keep every provider returning
 * the same SendResult shape so callers do not branch on vendors.
 */
import nodemailer from 'npm:nodemailer@^7';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
  /** RFC 5322 from header. Defaults to EMAIL_FROM or `"APP_NAME" <onboarding@resend.dev>`. */
  from?: string;
  replyTo?: string;
  headers?: Record<string, string>;
}

export interface SendResult {
  sent: boolean;
  provider: string;
  id?: string;
  status?: number;
  rateLimited?: boolean;
  retryAfterSeconds?: number;
  forbidden?: boolean;
  error?: string;
}

export class EmailSendError extends Error {
  status?: number;
  retryAfterSeconds?: number;
  constructor(message: string, opts: { status?: number; retryAfterSeconds?: number } = {}) {
    super(message);
    this.status = opts.status;
    this.retryAfterSeconds = opts.retryAfterSeconds;
  }
}

export const EMAIL_PROVIDER = (Deno.env.get('EMAIL_PROVIDER') ?? 'console').toLowerCase();
export const APP_NAME = Deno.env.get('APP_NAME') ?? 'Navaar';
export const DEFAULT_FROM = Deno.env.get('EMAIL_FROM') ?? `${APP_NAME} <onboarding@resend.dev>`;

const retryAfter = (res: Response): number | undefined => {
  const h = res.headers.get('retry-after');
  const s = h ? Number(h) : NaN;
  return Number.isFinite(s) ? s : undefined;
};

async function sendViaResend(msg: EmailMessage): Promise<SendResult> {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) throw new EmailSendError('RESEND_API_KEY not configured', { status: 500 });
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      from: msg.from ?? DEFAULT_FROM,
      to: [msg.to],
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
      reply_to: msg.replyTo,
      headers: msg.headers,
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 429) throw new EmailSendError('resend: rate limited', { status: 429, retryAfterSeconds: retryAfter(res) ?? 60 });
  if (res.status === 403) throw new EmailSendError('resend: forbidden (sending disabled or domain not verified)', { status: 403 });
  if (!res.ok) throw new EmailSendError(`resend: ${res.status} ${body?.message ?? res.statusText}`, { status: res.status });
  return { sent: true, provider: 'resend', id: body?.id, status: res.status };
}

async function sendViaSmtp(msg: EmailMessage): Promise<SendResult> {
  const url = Deno.env.get('SMTP_URL');
  if (!url) throw new EmailSendError('SMTP_URL not configured', { status: 500 });
  const transporter = nodemailer.createTransport(url);
  const info = await transporter.sendMail({
    from: msg.from ?? DEFAULT_FROM,
    to: msg.to,
    subject: msg.subject,
    html: msg.html,
    text: msg.text,
    replyTo: msg.replyTo,
    headers: msg.headers,
  });
  const rejected = (info as unknown as { rejectedErrors?: unknown[] }).rejectedErrors ?? [];
  if (rejected.length) throw new EmailSendError(`smtp: rejected ${rejected.length} recipient(s)`, { status: 550 });
  return { sent: true, provider: 'smtp', id: info.messageId, status: 250 };
}

function sendViaConsole(msg: EmailMessage): SendResult {
  console.log('[email:console]', JSON.stringify({ to: msg.to, from: msg.from ?? DEFAULT_FROM, subject: msg.subject, text: msg.text ?? msg.html.replace(/<[^>]+>/g, ' ').slice(0, 200) }));
  return { sent: true, provider: 'console', id: `console-${crypto.randomUUID()}` };
}

/** Send one e-mail through the configured provider. Throws EmailSendError on failure. */
export async function sendEmail(msg: EmailMessage): Promise<SendResult> {
  switch (EMAIL_PROVIDER) {
    case 'resend':
      return sendViaResend(msg);
    case 'smtp':
      return sendViaSmtp(msg);
    case 'console':
    default:
      return sendViaConsole(msg);
  }
}

/** True when the recipient is on the suppression list (bounces / complaints). */
export async function isSuppressed(supabaseAdmin: { from(table: string): any }, email: string): Promise<boolean> {
  try {
    const { data } = await supabaseAdmin.from('suppressed_emails').select('email').eq('email', email.toLowerCase()).maybeSingle();
    return !!data;
  } catch {
    return false;
  }
}
