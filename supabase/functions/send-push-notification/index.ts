import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";
import webpush from "https://esm.sh/web-push@3.6.7";

const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com';

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
      return new Response(JSON.stringify({ error: 'VAPID keys not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const notificationId: string | undefined = body?.notification_id;
    const directPayload = body?.payload;
    const targetUserIds: string[] | undefined = body?.user_ids;
    const testSelf: boolean = !!body?.test_self;

    // DB-triggered sends (notification_id / user_ids without a user session) must carry a
    // service_role JWT — the same key the pg_net trigger reads from the vault.
    const authHeader0 = req.headers.get('Authorization') ?? '';
    const roleOf = (token: string) => { try { const p = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/'); return (JSON.parse(atob(p.padEnd(Math.ceil(p.length / 4) * 4, '='))) as { role?: string }).role ?? null } catch { return null } };
    if (!testSelf && roleOf(authHeader0.replace(/^Bearer\s+/i, '')) !== 'service_role') {
      return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // For "test_self" mode, look up caller from JWT and target only their devices
    let resolvedUserIds = targetUserIds;
    if (testSelf) {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const userClient = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_ANON_KEY')!,
        { global: { headers: { Authorization: authHeader } } },
      );
      const token = authHeader.replace('Bearer ', '');
      const { data: claimData } = await userClient.auth.getClaims(token);
      const uid = claimData?.claims?.sub as string | undefined;
      if (!uid) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      resolvedUserIds = [uid];
    }

    // Build payload
    let payload: Record<string, unknown>;
    if (notificationId) {
      const { data: notif, error } = await admin
        .from('notifications').select('*').eq('id', notificationId).single();
      if (error || !notif) {
        return new Response(JSON.stringify({ error: 'notification not found' }), {
          status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      // Extract first http(s) URL from body to use as the click target
      const combinedBody = `${notif.body_ar ?? ''}\n${notif.body_en ?? ''}`;
      const urlMatch = combinedBody.match(/https?:\/\/[^\s<>"')]+/);
      const clickUrl = urlMatch ? urlMatch[0] : '/notifications';
      payload = {
        title: notif.title_ar || notif.title_en || 'Navaar',
        title_ar: notif.title_ar,
        title_en: notif.title_en,
        body: notif.body_ar || notif.body_en || '',
        body_ar: notif.body_ar,
        body_en: notif.body_en,
        url: clickUrl,
        tag: `notif-${notif.id}`,
        requireInteraction: notif.priority === 'high',
        dir: 'rtl',
        lang: 'ar',
        data: { notificationId: notif.id, type: notif.type, priority: notif.priority },
      };
    } else if (testSelf) {
      payload = {
        title: '✅ Navaar — تجربة الإشعارات',
        body: 'وصلك هذا التنبيه؟ ممتاز! نظام الإشعارات يعمل بشكل صحيح.\nTest notification — your device is receiving push alerts correctly.',
        url: '/notifications',
        tag: 'navaar-test',
        dir: 'rtl',
        lang: 'ar',
      };
    } else if (directPayload) {
      payload = directPayload;
    } else {
      return new Response(JSON.stringify({ error: 'notification_id or payload required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Load subscriptions
    let q = admin.from('push_subscriptions').select('id, endpoint, p256dh, auth_key, user_id');
    if (resolvedUserIds && resolvedUserIds.length) q = q.in('user_id', resolvedUserIds);
    const { data: subs, error: subsErr } = await q;
    if (subsErr) throw subsErr;

    if (!subs?.length) {
      return new Response(JSON.stringify({ ok: true, sent: 0, removed: 0, total: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const json = JSON.stringify(payload);
    const priority = String((payload as any)?.data?.priority ?? (payload as any)?.priority ?? 'normal');
    const isUrgent = testSelf || priority === 'high' || String((payload as any)?.tag ?? '').includes('reminder');
    let sent = 0, removed = 0;
    const deadIds: string[] = [];

    await Promise.all(subs.map(async (s) => {
      try {
        await webpush.sendNotification({
          endpoint: s.endpoint,
          keys: { p256dh: s.p256dh, auth: s.auth_key },
        }, json, {
          TTL: isUrgent ? 60 * 15 : 60 * 60 * 24,
          urgency: isUrgent ? 'high' : 'normal',
        });
        sent++;
      } catch (err: any) {
        const code = err?.statusCode;
        if (code === 404 || code === 410) {
          deadIds.push(s.id);
        } else {
          console.error('[push] send error', code, err?.body || err?.message);
        }
      }
    }));

    if (deadIds.length) {
      await admin.from('push_subscriptions').delete().in('id', deadIds);
      removed = deadIds.length;
    }

    return new Response(JSON.stringify({ ok: true, sent, removed, total: subs.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('[send-push] fatal', e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
