import * as React from 'npm:react@18.3.1'
import { renderAsync } from 'npm:@react-email/components@0.0.22'
import { Webhook, WebhookVerificationError } from 'npm:standardwebhooks@^1'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { SignupEmail } from '../_shared/email-templates/signup.tsx'
import { InviteEmail } from '../_shared/email-templates/invite.tsx'
import { MagicLinkEmail } from '../_shared/email-templates/magic-link.tsx'
import { RecoveryEmail } from '../_shared/email-templates/recovery.tsx'
import { EmailChangeEmail } from '../_shared/email-templates/email-change.tsx'
import { ReauthenticationEmail } from '../_shared/email-templates/reauthentication.tsx'
import { APP_NAME, DEFAULT_FROM, isSuppressed, sendEmail } from '../_shared/email-transport.ts'

/**
 * Supabase Auth "Send Email" hook (standard contract).
 *
 * Supabase POSTs `{ user, email_data }` signed with Standard Webhooks headers
 * (`webhook-id`, `webhook-timestamp`, `webhook-signature`). We render the
 * matching React Email template and deliver it through the configured
 * provider (see _shared/email-transport.ts), then answer 200 so Supabase does
 * NOT fall back to its built-in mailer.
 *
 * Dashboard wiring: Authentication → Auth Hooks → Send Email → HTTPS →
 * <project>/functions/v1/auth-email-hook, secret stored as SEND_EMAIL_HOOK_SECRET.
 * Deploy with: supabase functions deploy auth-email-hook --no-verify-jwt
 */

const corsHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' }

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const HOOK_SECRET = Deno.env.get('SEND_EMAIL_HOOK_SECRET') ?? ''
const PREVIEW_SECRET = Deno.env.get('EMAIL_PREVIEW_SECRET') ?? ''

const EMAIL_SUBJECTS: Record<string, string> = {
  signup: `Confirm your email · ${APP_NAME}`,
  invite: `You've been invited to ${APP_NAME}`,
  magiclink: `Your login link · ${APP_NAME}`,
  recovery: `Reset your password · ${APP_NAME}`,
  email_change: `Confirm your new email · ${APP_NAME}`,
  email_changed_notification: `Your email was changed · ${APP_NAME}`,
  password_changed_notification: `Your password was changed · ${APP_NAME}`,
  reauthentication: `Your verification code · ${APP_NAME}`,
}

// Template mapping (notification-only actions have no template; we still send a short note)
const EMAIL_TEMPLATES: Record<string, React.ComponentType<any>> = {
  signup: SignupEmail,
  invite: InviteEmail,
  magiclink: MagicLinkEmail,
  recovery: RecoveryEmail,
  email_change: EmailChangeEmail,
  reauthentication: ReauthenticationEmail,
}

type EmailData = {
  token?: string
  token_hash?: string
  redirect_to?: string
  email_action_type?: string
  site_url?: string
  token_new?: string
  token_hash_new?: string
  old_email?: string
}

function siteUrlFrom(redirectTo?: string, fallback?: string): string {
  try {
    return new URL(redirectTo || fallback || SUPABASE_URL).origin
  } catch {
    return SUPABASE_URL
  }
}

function verifyUrl(tokenHash: string, type: string, redirectTo: string): string {
  return `${SUPABASE_URL}/auth/v1/verify?token=${encodeURIComponent(tokenHash)}&type=${encodeURIComponent(type)}&redirect_to=${encodeURIComponent(redirectTo)}`
}

function adminClient() {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!SUPABASE_URL || !key) return null
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false } })
}

async function logSend(admin: ReturnType<typeof createClient> | null, fields: Record<string, unknown>) {
  if (!admin) return
  await admin.from('email_send_log').insert(fields).catch(() => undefined)
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

async function renderAndSend(action: string, user: { email?: string }, data: EmailData): Promise<Response> {
  const to = user.email
  if (!to) return json({ error: 'missing recipient' }, 400)

  const admin = adminClient()
  if (admin && (await isSuppressed(admin, to))) {
    await logSend(admin, { message_id: null, template_name: action, recipient_email: to, status: 'suppressed' })
    return json({ sent: false, reason: 'recipient_suppressed' })
  }

  const redirectTo = data.redirect_to || data.site_url || SUPABASE_URL
  const siteUrl = siteUrlFrom(redirectTo, data.site_url)
  const tokenHash = data.token_hash_new || data.token_hash || ''
  const confirmationUrl = tokenHash ? verifyUrl(tokenHash, data.email_action_type || action, redirectTo) : siteUrl

  let subject = EMAIL_SUBJECTS[action] ?? `${APP_NAME}`
  let html = ''
  let text: string | undefined

  const Template = EMAIL_TEMPLATES[action]
  if (Template) {
    const props =
      action === 'reauthentication'
        ? { token: data.token ?? '' }
        : action === 'email_change'
          ? { siteName: APP_NAME, siteUrl, email: data.old_email ?? to, newEmail: to, confirmationUrl }
          : action === 'signup'
            ? { siteName: APP_NAME, siteUrl, recipient: to, confirmationUrl }
            : { siteName: APP_NAME, siteUrl, confirmationUrl }
    const element = React.createElement(Template, props)
    html = await renderAsync(element)
    text = await renderAsync(element, { plainText: true })
  } else {
    // Notification-only actions (password/email changed) — plain but branded note.
    const heading = EMAIL_SUBJECTS[action] ?? APP_NAME
    html = `<div style="font-family:Inter,'IBM Plex Sans Arabic',system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#0E2140">
      <h2 style="margin:0 0 12px;font-size:20px">${heading}</h2>
      <p style="line-height:1.6;color:#3b4a5f">This is a confirmation that the change was made to your account on <strong>${siteUrl}</strong>.</p>
      <p style="line-height:1.6;color:#3b4a5f;font-size:13px">If this wasn't you, contact your organiser's support team immediately.</p>
    </div>`
    text = `${heading}\n\nThis is a confirmation that the change was made to your account on ${siteUrl}. If this wasn't you, contact your organiser's support team immediately.`
  }

  try {
    const result = await sendEmail({ to, subject, html, text, from: DEFAULT_FROM })
    await logSend(admin, { message_id: result.id ?? null, template_name: action, recipient_email: to, status: result.sent ? 'sent' : 'failed' })
    return json({ sent: result.sent, provider: result.provider, id: result.id })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    await logSend(admin, { message_id: null, template_name: action, recipient_email: to, status: 'failed', error_message: message.slice(0, 1000) })
    console.error('auth-email-hook: send failed', { action, message })
    // Non-2xx makes Supabase fall back to its default mailer — still better than silent loss.
    return json({ sent: false, error: 'send_failed' }, 500)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  // GET /auth-email-hook?type=invite — render a template with sample data (design preview).
  if (req.method === 'GET') {
    if (!PREVIEW_SECRET || req.headers.get('Authorization') !== `Bearer ${PREVIEW_SECRET}`) return json({ error: 'Unauthorized' }, 401)
    const url = new URL(req.url)
    const action = url.searchParams.get('type') ?? 'invite'
    const Template = EMAIL_TEMPLATES[action]
    if (!Template) return json({ error: `unknown type: ${action}` }, 400)
    const sample = action === 'reauthentication' ? { token: '123456' } : { siteName: APP_NAME, siteUrl: 'https://example.com', recipient: 'guest@example.com', email: 'old@example.com', newEmail: 'guest@example.com', confirmationUrl: 'https://example.com/set-password?type=invite&token_hash=sample' }
    const html = await renderAsync(React.createElement(Template, sample))
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
  }

  if (!HOOK_SECRET) {
    console.error('SEND_EMAIL_HOOK_SECRET not configured')
    return json({ error: 'Server configuration error' }, 500)
  }

  let payload: { user?: { email?: string }; email?: EmailData; email_data?: EmailData }
  try {
    const secret = HOOK_SECRET.startsWith('v1,whsec_') ? HOOK_SECRET.slice('v1,whsec_'.length) : HOOK_SECRET.replace(/^whsec_/, '')
    const { user, email, email_data } = new Webhook(secret).verify(await req.text(), Object.fromEntries(req.headers)) as typeof payload
    payload = { user, email, email_data }
  } catch (err) {
    if (err instanceof WebhookVerificationError) return json({ error: 'Invalid webhook signature' }, 401)
    console.error('auth-email-hook: verify failed', err)
    return json({ error: 'Invalid payload' }, 400)
  }

  // Supabase names the object `email_data`; some deployments send `email`. Accept both.
  const data: EmailData = payload.email_data ?? payload.email ?? {}
  const action = (data.email_action_type ?? '').toString()
  if (!action) return json({ error: 'missing email_action_type' }, 400)

  return renderAndSend(action, payload.user ?? {}, data)
})
