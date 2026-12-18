import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

    // Check if email is in the invited guests list
    const { data: profile } = await admin
      .from('profiles')
      .select('id, email, activated_at')
      .ilike('email', normalized)
      .maybeSingle()

    if (!profile) {
      return new Response(JSON.stringify({ found: false }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // If not yet activated, send invite (lets them set password)
    if (!profile.activated_at) {
      await admin.auth.admin.inviteUserByEmail(profile.email, {
        redirectTo: redirectTo || undefined,
      })
    } else {
      // Activated → send password reset
      await admin.auth.resetPasswordForEmail(profile.email, {
        redirectTo: redirectTo || undefined,
      })
    }

    return new Response(JSON.stringify({ found: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('request-password-reset error:', err)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
