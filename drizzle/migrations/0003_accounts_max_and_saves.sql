CREATE TABLE public.max_members (
  email text PRIMARY KEY CHECK (email = lower(email)),
  source text NOT NULL DEFAULT 'gift',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.max_members TO service_role;
ALTER TABLE public.max_members ENABLE ROW LEVEL SECURITY;
INSERT INTO public.max_members (email, source) VALUES ('toughrqrattech2@gmail.com', 'gift');

CREATE FUNCTION public.my_account()
RETURNS TABLE(email text, max boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT lower(u.email)::text,
         EXISTS (SELECT 1 FROM public.max_members m WHERE m.email = lower(u.email))
  FROM auth.users u
  WHERE u.id = (SELECT auth.uid()) AND u.email_confirmed_at IS NOT NULL
$$;
REVOKE EXECUTE ON FUNCTION public.my_account() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_account() TO authenticated, service_role;

CREATE TABLE public.game_saves (
  user_id uuid PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT game_saves_size CHECK (octet_length(data::text) < 2000000)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_saves TO authenticated;
GRANT ALL ON public.game_saves TO service_role;
ALTER TABLE public.game_saves ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read their own saves" ON public.game_saves FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Players add their own saves" ON public.game_saves FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Players update their own saves" ON public.game_saves FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Players delete their own saves" ON public.game_saves FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);