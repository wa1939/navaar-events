-- Navaar platform settings: event window, SSO allow-list, support roster, provider tracking.
-- Everything an organiser changes between deployments lives in data, not code.
-- Safe to run on an existing project (idempotent DDL + a single seed row).

-- ---------------------------------------------------------------------------
-- Event settings (one row, id = 1)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name_ar text NOT NULL DEFAULT 'جدول الفعالية',
  name_en text NOT NULL DEFAULT 'Event planner',
  start_date date NOT NULL DEFAULT '2027-09-10',
  days int NOT NULL DEFAULT 3 CHECK (days BETWEEN 1 AND 30),
  timezone text NOT NULL DEFAULT 'UTC',
  -- Empty array = any e-mail domain may sign in with SSO. List domains to restrict,
  -- e.g. ARRAY['example.org']. Enforced by public.handle_new_user() below.
  sso_allowed_domains text[] NOT NULL DEFAULT '{}',
  rating_opens_at timestamptz,
  weather_label text,
  weather_lat double precision CHECK (weather_lat BETWEEN -90 AND 90),
  weather_lon double precision CHECK (weather_lon BETWEEN -180 AND 180),
  venue_name_ar text,
  venue_name_en text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated can view event settings" ON public.event_settings;
CREATE POLICY "Authenticated can view event settings" ON public.event_settings
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Admins manage event settings" ON public.event_settings;
CREATE POLICY "Admins manage event settings" ON public.event_settings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP TRIGGER IF EXISTS update_event_settings_updated_at ON public.event_settings;
CREATE TRIGGER update_event_settings_updated_at
  BEFORE UPDATE ON public.event_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.event_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Support roster (replaces hard-coded contacts in the app)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.support_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text,
  name_en text,
  role_ar text,
  role_en text,
  email text NOT NULL,
  phone text,                                 -- international format, e.g. +9665XXXXXXXX
  teams boolean NOT NULL DEFAULT true,        -- show a Microsoft Teams deep link
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.support_contacts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated can view active support contacts" ON public.support_contacts;
CREATE POLICY "Authenticated can view active support contacts" ON public.support_contacts
  FOR SELECT TO authenticated USING (is_active = true);
DROP POLICY IF EXISTS "Admins manage support contacts" ON public.support_contacts;
CREATE POLICY "Admins manage support contacts" ON public.support_contacts
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------------
-- Column additions
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS auth_provider text;   -- 'email' | 'google' | 'microsoft' | 'oidc' …
ALTER TABLE public.restaurants ADD COLUMN IF NOT EXISTS menu_url text;      -- optional link to a menu (PDF/page)

-- ---------------------------------------------------------------------------
-- User provisioning (e-mail invites AND SSO / OAuth)
--   * enforce the SSO e-mail-domain allow-list (event_settings.sso_allowed_domains)
--   * copy display name / avatar from the identity provider's user_metadata
--   * create the profile row and grant the default 'guest' role
-- Raising inside the trigger aborts sign-up; Supabase then redirects the OAuth
-- flow back with ?error=access_denied, which the app shows on /auth/callback.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_provider text := coalesce(NEW.raw_app_meta_data->>'provider', 'email');
  v_meta jsonb := coalesce(NEW.raw_user_meta_data, '{}'::jsonb);
  v_full_name text := coalesce(v_meta->>'full_name', v_meta->>'name', '');
  v_domains text[];
  v_domain text := lower(split_part(coalesce(NEW.email, ''), '@', 2));
BEGIN
  SELECT sso_allowed_domains INTO v_domains FROM public.event_settings WHERE id = 1;

  IF v_provider <> 'email' AND v_domains IS NOT NULL AND array_length(v_domains, 1) > 0
     AND v_domain NOT IN (SELECT lower(trim(d)) FROM unnest(v_domains) AS d) THEN
    RAISE EXCEPTION 'SSO_SIGNUP_DOMAIN_NOT_ALLOWED' USING ERRCODE = '28000';
  END IF;

  INSERT INTO public.profiles (id, email, full_name_en, full_name_ar, avatar_url, auth_provider)
  VALUES (
    NEW.id,
    coalesce(NEW.email, ''),
    nullif(v_full_name, ''),
    nullif(v_meta->>'full_name_ar', ''),
    nullif(v_meta->>'avatar_url', ''),
    v_provider
  )
  ON CONFLICT (id) DO UPDATE SET
    auth_provider = EXCLUDED.auth_provider,
    avatar_url = coalesce(public.profiles.avatar_url, EXCLUDED.avatar_url);

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'guest')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;
