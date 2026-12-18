# Navaar notifications · from the host desk to a phone

[Event overview](../README.md) · [Host checklist](ADMIN-GUIDE.md) · [All screenshots](TOUR.md)

**For a personal test, use your own inbox.** The host’s **Send to All** button is a broadcast. It is not the test button.

<p align="center">
  <a href="assets/features/notifications-en.png"><img src="assets/features/notifications-en.png" width="246" alt="Allow push notifications and read previous announcements"></a>
  <a href="assets/features/notifications-ar.png"><img src="assets/features/notifications-ar.png" width="246" alt="Find the same opt-in and inbox in Arabic"></a>
  <a href="assets/features/phone-admin-notifications-en.png"><img src="assets/features/phone-admin-notifications-en.png" width="246" alt="Draft a bilingual update with high priority — unsent"></a>
</p>

*English and Arabic inboxes, then a host draft. Real mobile-layout browser captures with fictional content. No announcement was sent and no OS notification was fabricated.*

## Enable alerts on a phone

1. Use your own HTTPS installation in a browser with service workers and Web Push. Sign in as an attendee. On iOS or iPadOS 16.4 or later, use Safari → Share → Add to Home Screen, then launch the installed web app. On supported Android browsers use the browser or install the app. If an embedded browser does not support push, open the link in the system browser.
2. Open the bell on **Plan**, or **Directory → Notifications** in the navigation menu. The route is `/notifications`. Choose **Allow notifications** / **السماح بالإشعارات**, then allow the browser prompt. If permission was blocked, use the browser’s site settings instead of repeatedly pressing the button.
3. After subscription, choose **Send test notification** / **إرسال تنبيه تجريبي** on that same screen. The request uses `test_self` with the signed-in user’s identity. It can reach that user’s subscribed devices, not the rest of the attendee list.
4. Verify the actual OS notification, then tap it. Check whether the app opens or comes forward. Compare foreground and background behavior on each supported device. Use **Turn off** to remove this browser’s subscription. Permission, an active subscription and successful delivery are three separate checks.

The [preview](../src/fixtures/README.md) shows the opt-in control. It has no live push service. The [personal test implementation](../src/components/EnablePushCard.tsx) runs after subscribing on a configured installation.

## Publish an announcement

In **Host desk → Notifications** (`/admin/notifications`), enter a title in both languages, add optional body text, choose Info, Reminder, Alert or Update, and select normal or high priority. Review both versions. Use **Send to All** only when ready to notify the whole event.

[Open the full bilingual draft](assets/features/admin-notifications-en.png) · [View the important notice on Plan](assets/features/phone-plan-wide.png)

- **Inbox:** the composer inserts a `notifications` row. The inbox is available even when device push is disabled. `notification_reads` tracks per-person read state. Plan derives its badge and unread alert previews from the latest ten notices. Alert-type and high-priority items qualify for the preview.
- **Web Push:** `notifications_send_push` uses `pg_net` to pass the new row ID to `send-push-notification`. The function loads the notice and subscriptions and sends Web Push with VAPID. A row under Previous is not proof of phone delivery.
- **Text and links:** the announcement push uses the Arabic title and body first with English fallback. It does not choose text separately for each device. The first HTTP(S) link found in the combined body supplies the target; otherwise the target is `/notifications`. Check any included links before broadcasting.
- **On the device:** [the service worker](../src/sw.ts) passes the payload to `showNotification`. A click focuses or opens the app and requests navigation. Browser and OS settings determine the final presentation.

## Timed session reminders

The `navaar-schedule-reminders` cron job runs every minute. [The reminder function](../supabase/functions/schedule-reminders/index.ts) uses the event start date, duration and timezone to identify sessions starting in 15 minutes.

- Required activities target activated attendees.
- Other activities target people who marked **Going** or have a registration for that item. Registration is not the same as a confirmed seat. A reminder is not an admission ticket.
- `reminder_log` records the user, schedule item and reminder kind for deduplication. The tap target is `/today`. This is separate from a host announcement. A schedule edit alone is not a broadcast.

## Configure the delivery path

Follow [Getting started](GETTING-STARTED.md) for the database, extensions, deployed functions and authentication URLs. Use a non-production project with test accounts first.

1. Generate one VAPID pair in a private setup environment with `npx web-push generate-vapid-keys --json`. Store `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (a monitored `mailto:` contact) in the function secret store. Keep the private key and all privileged credentials out of the frontend and Git.
2. Verify the `get-vapid-public-key` and `save-push-subscription` functions. The browser uses the public key with `PushManager.subscribe`; the authenticated save associates the endpoint with the current user. Re-subscribe test browsers after replacing the VAPID pair.
3. Check the database project URL, Vault entry `edge_caller_key`, `pg_net`, `pg_cron` and job configuration in [one-time database settings](GETTING-STARTED.md#6-one-time-database-settings). Database-initiated delivery and reminders depend on this wiring. Inspect secret **names**, not secret values, in shared diagnostics.
4. Align `event_settings.start_date`, `days` and `timezone` with the event. Compare a known session time in the host desk and attendee view. Test a personal notification first, an announcement in an isolated test event second, then a timed reminder.

## If something is missing

| Observation | Check next |
| --- | --- |
| No prompt or test button | Installed app on iOS, site permission, worker activation, successful subscription and the signed-in account. |
| Personal test works but no event announcement | Confirm the inbox row exists, then check the trigger, database-to-function call and delivery logs. A personal test bypasses that trigger. |
| Inbox updated but device stayed quiet | Browser subscription, VAPID key pair, OS notification settings, focus modes and the push provider’s response. |
| Only timed reminders fail | Event timezone and day, job execution, session time, attendee eligibility and an existing deduplication record. |
| Notification displays but the tap is wrong | Inspect the first link in the notice body, the worker version and the destination’s sign-in requirements. |

[Browser checks](../scripts/verify-browser.mjs) dispatch a **simulated** push to the built service worker and inspect notification options and click navigation. They also exercise offline navigation. They do not test a remote push provider, an operating system’s lock screen or a live subscription.

## Email is separate

The [auth email hook](../supabase/functions/auth-email-hook/index.ts) renders account messages such as invitations and recovery mail. Set `EMAIL_PROVIDER` server-side: `console` logs locally by default; `resend` uses `RESEND_API_KEY` and a verified sender; `smtp` uses `SMTP_URL`. Configure `EMAIL_FROM` and the [Supabase auth hook](GETTING-STARTED.md#5-wire-the-auth-e-mail-hook) before testing delivery. Keep development logs private.

Queued mail has a separate [queue worker](../supabase/functions/process-email-queue/index.ts). Do not infer email delivery from a successful inbox insert, Web Push or a session reminder.
