DROP POLICY IF EXISTS "insert night calls" ON public.night_calls;
DROP POLICY IF EXISTS "update night calls" ON public.night_calls;
REVOKE INSERT, UPDATE ON public.night_calls FROM anon, authenticated;