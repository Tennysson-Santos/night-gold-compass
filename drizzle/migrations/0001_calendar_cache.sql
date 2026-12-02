CREATE TABLE public.calendar_cache (
  id text PRIMARY KEY,
  events jsonb NOT NULL DEFAULT '[]'::jsonb,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.calendar_cache TO anon, authenticated;
GRANT ALL ON public.calendar_cache TO service_role;
ALTER TABLE public.calendar_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read calendar cache" ON public.calendar_cache FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "insert calendar cache" ON public.calendar_cache FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "update calendar cache" ON public.calendar_cache FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);