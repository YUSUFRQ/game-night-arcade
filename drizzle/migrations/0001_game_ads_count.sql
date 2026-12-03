ALTER TABLE public.game_stats ADD COLUMN ads bigint NOT NULL DEFAULT 0;

CREATE FUNCTION public.record_game_ads(p_game text, p_count integer)
RETURNS bigint
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.game_stats s
  SET ads = s.ads + LEAST(GREATEST(COALESCE(p_count, 0), 0), 10)
  WHERE s.game_id = p_game
  RETURNING s.ads
$$;

REVOKE EXECUTE ON FUNCTION public.record_game_ads(text, integer) FROM public;
GRANT EXECUTE ON FUNCTION public.record_game_ads(text, integer) TO anon, authenticated, service_role;