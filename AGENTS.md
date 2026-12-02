## Night Call
- Signal rules (pivots, Risk On/Off, gold direction) live in pure `src/lib/nightcall.ts` with tests in `src/test/nightcall.test.ts`; why: they decide what the app tells the trader, so keep them deterministic and tested.
- Quotes come from Yahoo Finance chart API in `src/lib/nightcall.server.ts` (no key); why: free, covers GC=F, ^VIX, DX-Y.NYB, JPY=X, AUDUSD=X, ^TNX.
- The AI only writes the scenario text from the computed numbers; why: direction must not depend on the model.
- Economic calendar (ForexFactory export) is cached in `calendar_cache` for 1h; why: the source blocks more than one request per hour.
- One row per São Paulo date in `night_calls`; anon can only read, the server writes it with the admin client; why: no sign-in yet, so direct writes must not be open.
