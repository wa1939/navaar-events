
-- Extend push_subscriptions
ALTER TABLE public.push_subscriptions
  ADD COLUMN IF NOT EXISTS user_agent text,
  ADD COLUMN IF NOT EXISTS last_used_at timestamptz NOT NULL DEFAULT now();

-- Unique endpoint (one subscription per device endpoint)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'push_subscriptions_endpoint_key'
  ) THEN
    ALTER TABLE public.push_subscriptions ADD CONSTRAINT push_subscriptions_endpoint_key UNIQUE (endpoint);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS push_subscriptions_user_id_idx ON public.push_subscriptions(user_id);

-- Allow service role to manage all (for sending)
DROP POLICY IF EXISTS "Service role can manage all push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Service role can manage all push subscriptions"
  ON public.push_subscriptions
  FOR ALL
  TO public
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- pg_net for async HTTP from trigger
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Trigger function: invoke send-push-notification edge function with new notification id
CREATE OR REPLACE FUNCTION public.trigger_send_push_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
-- The project URL and the caller key are deployment settings, never literals:
--   ALTER DATABASE postgres SET "app.settings.supabase_url" = 'https://<ref>.supabase.co';
--   SELECT vault.create_secret('<service_role_key>', 'edge_caller_key');
-- (see docs/GETTING-STARTED.md). The Edge Function requires a service_role JWT for
-- DB-triggered sends, so the anon key is deliberately not used here.
DECLARE
  v_url text := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-push-notification';
  v_key text := coalesce(
    (select decrypted_secret from vault.decrypted_secrets where name = 'edge_caller_key' limit 1),
    current_setting('app.settings.edge_caller_key', true));
BEGIN
  IF v_url IS NULL OR v_url = '/functions/v1/send-push-notification' OR v_key IS NULL THEN
    RAISE WARNING 'send-push trigger not configured: set app.settings.supabase_url and vault secret edge_caller_key';
    RETURN NEW;
  END IF;
  PERFORM net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_key
    ),
    body := jsonb_build_object('notification_id', NEW.id::text)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notifications_send_push ON public.notifications;
CREATE TRIGGER notifications_send_push
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_send_push_notification();
