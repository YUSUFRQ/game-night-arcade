CREATE TABLE public.game_stats (
  game_id text PRIMARY KEY,
  views bigint NOT NULL DEFAULT 0
);
GRANT ALL ON public.game_stats TO service_role;
ALTER TABLE public.game_stats ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.game_votes (
  game_id text NOT NULL REFERENCES public.game_stats(game_id) ON DELETE CASCADE,
  voter_id uuid NOT NULL,
  vote smallint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (game_id, voter_id),
  CONSTRAINT game_votes_vote_check CHECK (vote IN (1, -1))
);
GRANT ALL ON public.game_votes TO service_role;
ALTER TABLE public.game_votes ENABLE ROW LEVEL SECURITY;

INSERT INTO public.game_stats (game_id) VALUES
  ('dead-lot'), ('hollow'), ('drowned-caverns'), ('breach-and-hold'), ('strike-zone'),
  ('free-move-chess'), ('connect-four'), ('tic-tac-toe'), ('wordle'), ('2048'),
  ('minesweeper'), ('horror-paper-scissors'), ('snake'), ('mishap-wheel'),
  ('flappy-bird'), ('dino-dash'), ('breakout'), ('memory-match');

CREATE FUNCTION public.game_totals(p_game text, p_voter uuid)
RETURNS TABLE (views bigint, likes bigint, dislikes bigint, my_vote smallint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT s.views,
    (SELECT count(*) FROM public.game_votes v WHERE v.game_id = s.game_id AND v.vote = 1),
    (SELECT count(*) FROM public.game_votes v WHERE v.game_id = s.game_id AND v.vote = -1),
    COALESCE((SELECT v.vote FROM public.game_votes v WHERE v.game_id = s.game_id AND v.voter_id = p_voter), 0::smallint)
  FROM public.game_stats s WHERE s.game_id = p_game
$$;

CREATE FUNCTION public.record_game_view(p_game text, p_voter uuid)
RETURNS TABLE (views bigint, likes bigint, dislikes bigint, my_vote smallint)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.game_stats s SET views = s.views + 1 WHERE s.game_id = p_game;
  RETURN QUERY SELECT * FROM public.game_totals(p_game, p_voter);
END
$$;

CREATE FUNCTION public.cast_game_vote(p_game text, p_voter uuid, p_vote smallint)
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

REVOKE EXECUTE ON FUNCTION public.game_totals(text, uuid), public.record_game_view(text, uuid), public.cast_game_vote(text, uuid, smallint) FROM public;
GRANT EXECUTE ON FUNCTION public.record_game_view(text, uuid), public.cast_game_vote(text, uuid, smallint) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.game_totals(text, uuid) TO service_role;