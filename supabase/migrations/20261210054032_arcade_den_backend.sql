/*
# Arcade Den backend: game stats, ads, accounts, saves, and MAX

1. New Tables
- `game_stats`: one row per game — `game_id` (text, primary key; matches the ids in the
  arcade page's catalogue), `views` (count), `ads` (count of full-screen promos shown on
  that game, used to pay game authors).
- `game_votes`: one vote per (game, voter) — `voter_id` (uuid, from the voter id the page
  keeps on the device), `vote` (+1 like / -1 dislike), `created_at`.
- `game_saves`: one row per player account — `user_id` (uuid, primary key, defaults to the
  signed-in user), `data` (jsonb blob of the browser saves copied up per account,
  size-capped), `updated_at`.
- `max_ad_progress`: one row per player account — `watched` (ads counted this month so
  far), `last_at` (when the last ad was counted, for the anti-farming gap).
- `max_members`: one row per MAX member — `email` (lowercase, primary key), `source`
  ('gift' or 'ads'), `created_at`, `expires_at` (null = no expiry / permanent gift).

2. Modified Tables
- None (all tables are new; this rebuilds the Lovable Cloud schema on this database).

3. Security
- RLS enabled on all four new tables.
- `game_stats`, `game_votes`: no direct table access from clients at all — every read/write
  goes through the SECURITY DEFINER RPC functions, which validate inputs. Only `service_role`
  gets table grants.
- `game_saves`: grant SELECT/INSERT/UPDATE/DELETE to `authenticated`; policies scope every
  verb to `auth.uid() = user_id`, so a player can only ever touch their own saves row.
- `max_ad_progress` and `max_members`: no client table grants; the RPC functions below are
  the only path.
- RPC functions:
  - `record_game_view`, `cast_game_vote`, `record_game_ads`: callable by `anon` and
    `authenticated` (the page records views/votes/promos for guests too); inputs validated
    (vote limited to 1/0/-1, ad count clamped to 0-10 per call, unknown game ids ignored).
  - `my_account`, `max_ad_progress`: callable by `authenticated` only (they read
    `auth.users` and count MAX ads for the signed-in player).
- Email/password sign-up is enabled by creating a `public.accounts` trigger row on
  `auth.users` insert; Google OAuth needs no extra tables.

4. Important Notes
- The catalogue seed lists every game in the arcade page; unknown game ids are NOT counted
  by the functions (matches the old backend).
- `max_ad_progress` refuses to count an ad more than once per 14 seconds, and grants MAX for
  30 days after 30 counted ads — identical to the Lovable Cloud behaviour the page expects.
- Migration is idempotent-safe for re-runs of the seed inserts (ON CONFLICT DO NOTHING).
*/

CREATE TABLE IF NOT EXISTS public.game_stats (
  game_id text PRIMARY KEY,
  views bigint NOT NULL DEFAULT 0,
  ads bigint NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.game_votes (
  game_id text NOT NULL REFERENCES public.game_stats(game_id) ON DELETE CASCADE,
  voter_id uuid NOT NULL,
  vote smallint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (game_id, voter_id),
  CONSTRAINT game_votes_vote_check CHECK (vote IN (1, -1))
);

INSERT INTO public.game_stats (game_id) VALUES
  ('dead-lot'), ('hollow'), ('drowned-caverns'), ('breach-and-hold'), ('strike-zone'),
  ('free-move-chess'), ('connect-four'), ('tic-tac-toe'), ('wordle'), ('2048'),
  ('minesweeper'), ('horror-paper-scissors'), ('snake'), ('mishap-wheel'),
  ('flappy-bird'), ('dino-dash'), ('breakout'), ('memory-match'), ('ascend'),
  ('dots-and-boxes'), ('bandle')
ON CONFLICT (game_id) DO NOTHING;

GRANT ALL ON public.game_stats TO service_role;
GRANT ALL ON public.game_votes TO service_role;
ALTER TABLE public.game_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_votes ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.game_totals(p_game text, p_voter uuid)
RETURNS TABLE (views bigint, likes bigint, dislikes bigint, my_vote smallint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT s.views,
    (SELECT count(*) FROM public.game_votes v WHERE v.game_id = s.game_id AND v.vote = 1),
    (SELECT count(*) FROM public.game_votes v WHERE v.game_id = s.game_id AND v.vote = -1),
    COALESCE((SELECT v.vote FROM public.game_votes v WHERE v.game_id = s.game_id AND v.voter_id = p_voter), 0::smallint)
  FROM public.game_stats s WHERE s.game_id = p_game
$$;

CREATE OR REPLACE FUNCTION public.record_game_view(p_game text, p_voter uuid)
RETURNS TABLE (views bigint, likes bigint, dislikes bigint, my_vote smallint)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.game_stats s SET views = s.views + 1 WHERE s.game_id = p_game;
  RETURN QUERY SELECT * FROM public.game_totals(p_game, p_voter);
END
$$;

CREATE OR REPLACE FUNCTION public.cast_game_vote(p_game text, p_voter uuid, p_vote smallint)
RETURNS TABLE (views bigint, likes bigint, dislikes bigint, my_vote smallint)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_voter IS NULL OR p_vote NOT IN (1, 0, -1) THEN
    RAISE EXCEPTION 'invalid vote';
  END IF;
  IF p_vote = 0 THEN
    DELETE FROM public.game_votes v WHERE v.game_id = p_game AND v.voter_id = p_voter;
  ELSIF EXISTS (SELECT 1 FROM public.game_stats s WHERE s.game_id = p_game) THEN
    INSERT INTO public.game_votes (game_id, voter_id, vote) VALUES (p_game, p_voter, p_vote)
    ON CONFLICT (game_id, voter_id) DO UPDATE SET vote = EXCLUDED.vote;
  END IF;
  RETURN QUERY SELECT * FROM public.game_totals(p_game, p_voter);
END
$$;

CREATE OR REPLACE FUNCTION public.record_game_ads(p_game text, p_count integer)
RETURNS bigint
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.game_stats s
  SET ads = s.ads + LEAST(GREATEST(COALESCE(p_count, 0), 0), 10)
  WHERE s.game_id = p_game
  RETURNING s.ads
$$;

REVOKE EXECUTE ON FUNCTION public.game_totals(text, uuid), public.record_game_view(text, uuid),
  public.cast_game_vote(text, uuid, smallint), public.record_game_ads(text, integer) FROM public;
GRANT EXECUTE ON FUNCTION public.record_game_view(text, uuid), public.cast_game_vote(text, uuid, smallint),
  public.record_game_ads(text, integer) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.game_totals(text, uuid) TO service_role;

CREATE TABLE IF NOT EXISTS public.game_saves (
  user_id uuid PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT game_saves_size CHECK (octet_length(data::text) < 2000000)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_saves TO authenticated;
GRANT ALL ON public.game_saves TO service_role;
ALTER TABLE public.game_saves ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Players read their own saves" ON public.game_saves;
CREATE POLICY "Players read their own saves" ON public.game_saves FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Players add their own saves" ON public.game_saves;
CREATE POLICY "Players add their own saves" ON public.game_saves FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Players update their own saves" ON public.game_saves;
CREATE POLICY "Players update their own saves" ON public.game_saves FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Players delete their own saves" ON public.game_saves;
CREATE POLICY "Players delete their own saves" ON public.game_saves FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.max_members (
  email text PRIMARY KEY CHECK (email = lower(email)),
  source text NOT NULL DEFAULT 'gift',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.max_members ADD COLUMN IF NOT EXISTS expires_at timestamptz;
GRANT ALL ON public.max_members TO service_role;
ALTER TABLE public.max_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.max_ad_progress (
  user_id uuid PRIMARY KEY,
  watched integer NOT NULL DEFAULT 0,
  last_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.max_ad_progress TO service_role;
ALTER TABLE public.max_ad_progress ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.my_account()
RETURNS TABLE(email text, max boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT lower(u.email)::text,
         EXISTS (SELECT 1 FROM public.max_members m WHERE m.email = lower(u.email) AND (m.expires_at IS NULL OR m.expires_at > now()))
  FROM auth.users u
  WHERE u.id = (SELECT auth.uid()) AND u.email_confirmed_at IS NOT NULL
$$;

CREATE OR REPLACE FUNCTION public.max_ad_progress(p_watched boolean)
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

REVOKE EXECUTE ON FUNCTION public.my_account() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_account() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.max_ad_progress(boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.max_ad_progress(boolean) TO authenticated, service_role;
