
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Deployment settings (run once per project; see docs/GETTING-STARTED.md):
--   ALTER DATABASE postgres SET "app.settings.supabase_url" = 'https://<ref>.supabase.co';
--   SELECT vault.create_secret('<service_role_key>', 'edge_caller_key');
-- The Edge Function only accepts service_role callers, so no anon key is embedded here.

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname='navaar-schedule-reminders') THEN
    PERFORM cron.unschedule('navaar-schedule-reminders');
  END IF;
END $$;

SELECT cron.schedule(
  'navaar-schedule-reminders',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := current_setting('app.settings.supabase_url', true) || '/functions/v1/schedule-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || coalesce(
        (select decrypted_secret from vault.decrypted_secrets where name = 'edge_caller_key' limit 1),
        current_setting('app.settings.edge_caller_key', true))
    ),
    body := jsonb_build_object('triggered_at', now())
  );
  $$
);
