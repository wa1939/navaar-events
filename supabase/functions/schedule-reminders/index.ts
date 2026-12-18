import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

import { reminderWindow } from './window.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const operatorKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!operatorKey || req.headers.get('Authorization') !== `Bearer ${operatorKey}`) {
      return Response.json({ error: 'Forbidden' }, { status: 403, headers: corsHeaders });
    }
    const { data: settings, error } = await admin.from('event_settings')
      .select('start_date,days,timezone').eq('id', 1).maybeSingle();
    if (error) throw error;
    const window = settings && reminderWindow(settings, Date.now());
    if (!window) return Response.json({ ok: true, matched: 0 }, { headers: corsHeaders });
    const { dayNum, targetTime } = window;

    // Activities starting in 15 min
    const { data: items, error: itemsErr } = await admin
      .from('schedule_items')
      .select('id, title_ar, title_en, time, end_time, location, day_num, is_mandatory')
      .eq('is_active', true)
      .eq('day_num', dayNum)
      .eq('time', targetTime);
    if (itemsErr) throw itemsErr;

    if (!items?.length) {
      return new Response(JSON.stringify({ ok: true, dayNum, targetTime, matched: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let totalNotified = 0;
    const summary: any[] = [];

    for (const item of items) {
      let userIds: string[] = [];

      if (item.is_mandatory) {
        // Mandatory → notify ALL activated guests
        const { data: profs } = await admin
          .from('profiles')
          .select('id')
          .not('activated_at', 'is', null);
        userIds = (profs ?? []).map(p => p.id);
      } else {
        // Users who said "going"
        const { data: goings } = await admin
          .from('guest_activity_status')
          .select('user_id')
          .eq('schedule_item_id', item.id)
          .eq('status', 'going');

        // Tournament registrations on this schedule item
        const { data: regs } = await admin
          .from('tournament_registrations')
          .select('user_id')
          .eq('schedule_item_id', item.id);

        userIds = Array.from(new Set([
          ...(goings ?? []).map(g => g.user_id),
          ...(regs ?? []).map(r => r.user_id),
        ]));
      }

      if (!userIds.length) { summary.push({ item: item.id, recipients: 0 }); continue; }

      // Skip ones we've already reminded
      const { data: alreadySent } = await admin
        .from('reminder_log')
        .select('user_id')
        .eq('schedule_item_id', item.id)
        .eq('kind', 'pre_15m')
        .in('user_id', userIds);
      const sentSet = new Set((alreadySent ?? []).map(r => r.user_id));
      const toNotify = userIds.filter(u => !sentSet.has(u));

      if (!toNotify.length) { summary.push({ item: item.id, recipients: 0, dedup: true }); continue; }

      // Build payload
      const titleAr = item.title_ar || 'فعاليتك تبدأ قريباً';
      const titleEn = item.title_en || 'Your activity starts soon';
      const locText = item.location ? ` · ${item.location}` : '';
      const payload = {
        title: `⏰ ${titleAr}`,
        body: `يبدأ بعد ١٥ دقيقة (${item.time})${locText}\nStarts in 15 min (${item.time})${locText}`,
        url: '/today',
        tag: `reminder-${item.id}`,
        requireInteraction: false,
        dir: 'rtl',
        lang: 'ar',
        data: { scheduleItemId: item.id, kind: 'pre_15m' },
      };

      // Trigger send-push-notification with explicit user_ids
      const url = `${Deno.env.get('SUPABASE_URL')}/functions/v1/send-push-notification`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        },
        body: JSON.stringify({ payload, user_ids: toNotify }),
      });
      if (!resp.ok) throw new Error('Notification request rejected');

      // Log so we don't repeat
      await admin.from('reminder_log').insert(
        toNotify.map(uid => ({ user_id: uid, schedule_item_id: item.id, kind: 'pre_15m' }))
      );

      totalNotified += toNotify.length;
      summary.push({ item: item.id, recipients: toNotify.length, accepted: true });
    }

    return new Response(JSON.stringify({ ok: true, dayNum, targetTime, totalNotified, summary }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Reminder processing failed' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
