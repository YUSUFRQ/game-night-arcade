ALTER TABLE public.max_members ADD COLUMN expires_at timestamptz;

CREATE OR REPLACE FUNCTION public.my_account()
RETURNS TABLE(email text, max boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT lower(u.email)::text,
         EXISTS (SELECT 1 FROM public.max_members m WHERE m.email = lower(u.email) AND (m.expires_at IS NULL OR m.expires_at > now()))
  FROM auth.users u
  WHERE u.id = (SELECT auth.uid()) AND u.email_confirmed_at IS NOT NULL
$$;

CREATE TABLE public.max_ad_progress (
  user_id uuid PRIMARY KEY,
  watched integer NOT NULL DEFAULT 0,
  last_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.max_ad_progress TO service_role;
ALTER TABLE public.max_ad_progress ENABLE ROW LEVEL SECURITY;

-- p_watched false = just read progress; true = count one finished ad (at most one per 14 seconds).
CREATE FUNCTION public.max_ad_progress(p_watched boolean)
RETURNS TABLE(watched integer, needed integer, expires_at timestamptz, forever boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_email text;
  v_count integer := 0;
  v_needed constant integer := 30;
BEGIN
  SELECT lower(u.email) INTO v_email FROM auth.users u WHERE u.id = v_uid AND u.email_confirmed_at IS NOT NULL;
  IF v_email IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF p_watched THEN
    INSERT INTO public.max_ad_progress AS p (user_id, watched, last_at) VALUES (v_uid, 1, now())
    ON CONFLICT (user_id) DO UPDATE SET watched = p.watched + 1, last_at = now()
      WHERE p.last_at < now() - interval '14 seconds';
  END IF;
  SELECT p.watched INTO v_count FROM public.max_ad_progress p WHERE p.user_id = v_uid;
  v_count := coalesce(v_count, 0);
  IF v_count >= v_needed THEN
    INSERT INTO public.max_members AS m (email, source, expires_at) VALUES (v_email, 'ads', now() + interval '30 days')
    ON CONFLICT (email) DO UPDATE SET expires_at = greatest(m.expires_at, now()) + interval '30 days'
      WHERE m.expires_at IS NOT NULL;
    UPDATE public.max_ad_progress p SET watched = 0 WHERE p.user_id = v_uid;
    v_count := 0;
  END IF;
  RETURN QUERY SELECT v_count, v_needed,
    (SELECT m.expires_at FROM public.max_members m WHERE m.email = v_email AND m.expires_at > now()),
    EXISTS (SELECT 1 FROM public.max_members m WHERE m.email = v_email AND m.expires_at IS NULL);
END $$;
REVOKE EXECUTE ON FUNCTION public.max_ad_progress(boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.max_ad_progress(boolean) TO authenticated, service_role;