import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const admin = createClient(supabaseUrl, serviceRoleKey)

    // Bootstrap key from environment secret (rotate via Supabase Edge Function secrets)
    const BOOTSTRAP = Deno.env.get('ADMIN_BOOTSTRAP_KEY') ?? ''
    const provided = req.headers.get('X-Bootstrap-Key') || ''

    // Allow either: (1) valid bootstrap key, OR (2) authenticated existing admin
    let authorized = false
    if (BOOTSTRAP && provided && provided === BOOTSTRAP) {
      authorized = true
    } else {
      const authHeader = req.headers.get('Authorization') || ''
      const token = authHeader.replace(/^Bearer\s+/i, '')
      if (token) {
        const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
          global: { headers: { Authorization: `Bearer ${token}` } },
        })
        const { data: userData } = await userClient.auth.getUser()
        if (userData?.user) {
          const { data: roleRow } = await admin
            .from('user_roles')
            .select('role')
            .eq('user_id', userData.user.id)
            .eq('role', 'admin')
            .maybeSingle()
          if (roleRow) authorized = true
        }
      }
    }

    if (!authorized) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }
    const { email, password, fullNameAr, fullNameEn, makeAdmin } = await req.json()

    // Create user with confirmed email
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name_ar: fullNameAr, full_name_en: fullNameEn },
    })
    if (createErr) {
      return new Response(JSON.stringify({ error: createErr.message }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    const userId = created.user!.id

    // Update profile (created by handle_new_user trigger)
    await admin.from('profiles').update({
      full_name_ar: fullNameAr || null,
      full_name_en: fullNameEn || null,
      activated_at: new Date().toISOString(),
    }).eq('id', userId)

    // Roles
    await admin.from('user_roles').upsert({ user_id: userId, role: 'guest' }, { onConflict: 'user_id,role' })
    if (makeAdmin) {
      await admin.from('user_roles').upsert({ user_id: userId, role: 'admin' }, { onConflict: 'user_id,role' })
    }

    return new Response(JSON.stringify({ success: true, userId }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})
