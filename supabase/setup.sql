-- ---------------------------------------------------------------------------
-- Navaar — one-time project settings (run once in the SQL Editor after the
-- migrations). Values live outside the repo because they are per-deployment.
--
--   1. Project URL for DB → Edge Function calls (push trigger + reminders cron)
--   2. Caller key stored in Vault (service_role) — the Edge Functions require it
--
-- Replace <PROJECT_REF> and paste the service_role key from Dashboard →
-- Project Settings → API. Never commit either value to git.
-- ---------------------------------------------------------------------------
ALTER DATABASE postgres SET "app.settings.supabase_url" = 'https://<PROJECT_REF>.supabase.co';

-- Upsert the Vault secret (idempotent).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'edge_caller_key') THEN
    PERFORM vault.update_secret('<SERVICE_ROLE_KEY>', 'edge_caller_key');
  ELSE
    PERFORM vault.create_secret('<SERVICE_ROLE_KEY>', 'edge_caller_key');
  END IF;
END $$;

-- Verify
SELECT current_setting('app.settings.supabase_url', true) AS supabase_url,
       (SELECT name FROM vault.secrets WHERE name = 'edge_caller_key') AS vault_secret;

-- Optional: restrict SSO to your approved e-mail domain(s)
-- UPDATE public.event_settings SET sso_allowed_domains = ARRAY['yourcompany.com'] WHERE id = 1;

-- Optional: add support contacts shown on the Support screen
-- INSERT INTO public.support_contacts (name_ar, name_en, role_ar, role_en, email, phone, teams, sort_order)
-- VALUES ('الاسم', 'Name', 'فريق التنظيم', 'Organising team', 'name@example.com', '+9665XXXXXXXX', true, 1);

-- Bootstrap the first admin (create the user in Dashboard → Authentication → Users first):
-- INSERT INTO public.user_roles (user_id, role) VALUES ('<USER_UUID>', 'admin') ON CONFLICT DO NOTHING;
