CREATE TABLE public.night_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_date date NOT NULL UNIQUE,
  data jsonb NOT NULL,
  scenario text NOT NULL DEFAULT '',
  regime text NOT NULL,
  direction text NOT NULL,
  confidence text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.night_calls TO anon, authenticated;
GRANT ALL ON public.night_calls TO service_role;
ALTER TABLE public.night_calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read night calls" ON public.night_calls FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "insert night calls" ON public.night_calls FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "update night calls" ON public.night_calls FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);