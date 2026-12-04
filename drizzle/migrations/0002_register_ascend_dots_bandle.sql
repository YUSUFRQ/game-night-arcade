INSERT INTO public.game_stats (game_id) VALUES
  ('ascend'), ('dots-and-boxes'), ('bandle')
ON CONFLICT (game_id) DO NOTHING;