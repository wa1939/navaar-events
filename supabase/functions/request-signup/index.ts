import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Generic message — never reveal whether an email exists.
const GENERIC_OK = {
  success: true,
  message: 'If your email is on the invitation list, an activation email has been sent.',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { email, redirectTo } = await req.json().catch(() => ({}))
    if (!email || typeof email !== 'string') {
      return new Response(JSON.stringify({ error: 'Email required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const normalized = email.trim().toLowerCase()
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const admin = createClient(supabaseUrl, serviceRoleKey)

    // Check allowlist (profiles row pre-loaded by admin)
    const { data: profile } = await admin
      .from('profiles')
      .select('id, email, activated_at, full_name_ar, full_name_en')
      .ilike('email', normalized)
      .maybeSingle()

    if (!profile) {
      // Don't reveal — return generic success
      return new Response(JSON.stringify(GENERIC_OK), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // If already activated, send a password reset (so they can recover access)
    if (profile.activated_at) {
      await admin.auth.resetPasswordForEmail(profile.email, {
        redirectTo: redirectTo || undefined,
      })
      return new Response(JSON.stringify(GENERIC_OK), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Send invite (sets a session for the user to set their password)
    const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(profile.email, {
      data: {
        full_name_ar: profile.full_name_ar,
        full_name_en: profile.full_name_en,
      },
      redirectTo: redirectTo || undefined,
    })

    if (inviteError && !/already registered|already exists/i.test(inviteError.message)) {
      // If user already exists in auth but not activated, fall back to magic link / reset
      await admin.auth.resetPasswordForEmail(profile.email, {
        redirectTo: redirectTo || undefined,
      })
    }

    await admin
      .from('profiles')
      .update({ invited_at: new Date().toISOString() })
      .eq('id', profile.id)

    return new Response(JSON.stringify(GENERIC_OK), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    // Even on error, return generic success to avoid leaking info
    return new Response(JSON.stringify(GENERIC_OK), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
