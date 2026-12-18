
-- Remove broad peer access; only owner/admin via existing policies
DROP POLICY IF EXISTS "Peers can view profile rows (use view for safe columns)" ON public.profiles;

-- Recreate view as SECURITY DEFINER equivalent (owner bypasses RLS) for safe columns only
DROP VIEW IF EXISTS public.profiles_public;
CREATE VIEW public.profiles_public
WITH (security_invoker = off) AS
SELECT id, full_name_en, full_name_ar, avatar_url
FROM public.profiles;

GRANT SELECT ON public.profiles_public TO authenticated, anon;

-- Lock down event-photos bucket listing: require authenticated to list/read
-- Drop overly-permissive public policies if any exist
DO $$
DECLARE p record;
BEGIN
  FOR p IN
    SELECT policyname FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects'
      AND (qual ILIKE '%event-photos%' OR with_check ILIKE '%event-photos%')
  LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', p.policyname);
  END LOOP;
END$$;

CREATE POLICY "Authenticated can read event-photos"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'event-photos');

CREATE POLICY "Users upload own event-photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'event-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users delete own event-photos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'event-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
