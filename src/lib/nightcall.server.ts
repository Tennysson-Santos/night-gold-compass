import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildNightCall, type EconEvent, type NightCallData, type Quote } from "./nightcall";

export function db() {
  return createClient<Database>(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

type Bar = { open: number; high: number; low: number; close: number };

async function fetchBars(symbol: string): Promise<Bar[]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=10d&interval=1d`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`Cotação ${symbol} indisponível (${res.status})`);
  const json = (await res.json()) as {
    chart: { result?: { indicators: { quote: { open: (number | null)[]; high: (number | null)[]; low: (number | null)[]; close: (number | null)[] }[] } }[] };
  };
  const q = json.chart.result?.[0]?.indicators.quote[0];
  if (!q) throw new Error(`Sem dados para ${symbol}`);
  const bars: Bar[] = [];
  for (let i = 0; i < q.close.length; i++) {
    const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
    if (o != null && h != null && l != null && c != null) bars.push({ open: o, high: h, low: l, close: c });
  }
  if (bars.length < 2) throw new Error(`Dados insuficientes para ${symbol}`);
  return bars;
}

function toQuote(symbol: string, name: string, bars: Bar[]): Quote {
  const last = bars[bars.length - 1]!;
  const prev = bars[bars.length - 2]!;
  return {
    symbol, name,
    open: last.open, high: last.high, low: last.low, close: last.close,
    prevClose: prev.close,
    changePct: ((last.close - prev.close) / prev.close) * 100,
  };
}

export async function fetchMarket(): Promise<NightCallData> {
  const [gc, vix, dxy, jpy, aud, tnx] = await Promise.all(
    ["GC=F", "^VIX", "DX-Y.NYB", "JPY=X", "AUDUSD=X", "^TNX"].map(fetchBars),
  );
  const week = gc!.slice(-5);
  return buildNightCall({
    gc: toQuote("GC", "Ouro (GC) COMEX", gc!),
    weekHigh: Math.max(...week.map((b) => b.high)),
    weekLow: Math.min(...week.map((b) => b.low)),
    vix: toQuote("VIX", "VIX", vix!),
    dxy: toQuote("DXY", "Índice Dólar", dxy!),
    usdjpy: toQuote("USDJPY", "USD/JPY", jpy!),
    audusd: toQuote("AUDUSD", "AUD/USD", aud!),
    tnx: toQuote("TNX", "Juros 10 anos EUA", tnx!),
  });
}

export async function writeScenario(d: NightCallData, date: string): Promise<string> {
  const f = (n: number, dp = 2) => n.toFixed(dp);
  const pct = (q: Quote) => `${q.changePct >= 0 ? "+" : ""}${q.changePct.toFixed(2)}%`;
  const brief = `Data: ${date}
GC: fechamento ${f(d.gc.close)} (${pct(d.gc)}), máx ${f(d.gc.high)}, mín ${f(d.gc.low)}; semana máx ${f(d.weekHigh)} mín ${f(d.weekLow)}
Pivôs: P ${d.pivots.p} R1 ${d.pivots.r1} R2 ${d.pivots.r2} R3 ${d.pivots.r3} S1 ${d.pivots.s1} S2 ${d.pivots.s2} S3 ${d.pivots.s3}
VIX ${f(d.vix.close)} (${pct(d.vix)}); DXY ${f(d.dxy.close)} (${pct(d.dxy)}); USD/JPY ${f(d.usdjpy.close)} (${pct(d.usdjpy)}); AUD/USD ${f(d.audusd.close, 4)} (${pct(d.audusd)}); Juros 10a ${f(d.tnx.close)}% (${pct(d.tnx)})
Regime calculado: ${d.regime} (${d.regimeReasons.join("; ")})
Direção calculada do ouro: ${d.direction}, confiança ${d.confidence}
${agendaBrief(d.agenda)}`;

  const apiKey = process.env["OPENAI_API_KEY"];
  if (!apiKey) throw new Error("OPENAI_API_KEY não configurada.");

  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env["OPENAI_MODEL"] ?? "gpt-4o-mini",
      instructions:
        "Você é um analista de ouro (GC/COMEX) escrevendo o 'Night Call': preparação para operar a sessão noturna (Ásia/Globex). Escreva em português do Brasil, direto, em Markdown simples com estas seções: '## Contexto macro' (dólar, juros, Fed, inflação e como afetam o ouro, com base nos dados e na agenda econômica fornecida), '## Leitura de risco' (explique o Risk On/Off), '## Plano para a noite' com '**Cenário comprador**' e '**Cenário vendedor**', cada um com gatilho, alvos e stop usando os níveis dados, e '## Agenda que importa' (eventos de alto impacto de hoje à noite e amanhã, com horário de Brasília e o efeito provável no ouro se vier acima ou abaixo da projeção; se não houver, diga isso) e '## O que observar' (3 a 5 itens). Seja coerente com a direção calculada. Não invente números de preço além dos fornecidos; não cite notícias específicas que você não pode confirmar. Máximo de 450 palavras.",
      input: brief,
    }),
  });
  if (!res.ok) throw new Error(`Falha ao gerar cenário (${res.status})`);
  const json = (await res.json()) as { output_text?: string };
  if (!json.output_text?.trim()) throw new Error("A IA não retornou texto para o cenário.");
  return json.output_text.trim();
}

type FFRow = { title: string; country: string; date: string; impact: string; forecast?: string; previous?: string };
const CAL_SOURCES = [
  { id: "thisweek", url: "https://nfs.faireconomy.media/ff_calendar_thisweek.json" },
  { id: "nextweek", url: "https://nfs.faireconomy.media/ff_calendar_nextweek.json" },
];
const CAL_TTL_MS = 60 * 60 * 1000; // the source updates hourly and blocks more frequent requests

/** Economic calendar, cached in the database for an hour; falls back to the stale copy on failure. */
export async function fetchCalendar(): Promise<EconEvent[]> {
  const client = db();
  const { data: cached } = await client.from("calendar_cache").select("id, events, fetched_at");
  const out: EconEvent[] = [];
  for (const src of CAL_SOURCES) {
    const row = cached?.find((r) => r.id === src.id);
    let events = (row?.events as EconEvent[] | undefined) ?? [];
    const fresh = row && Date.now() - new Date(row.fetched_at).getTime() < CAL_TTL_MS;
    if (!fresh) {
      try {
        const res = await fetch(src.url, { headers: { "User-Agent": "Mozilla/5.0" } });
        if (res.ok) {
          const rows = (await res.json()) as FFRow[];
          events = rows.map((r) => ({ title: r.title, country: r.country, time: r.date, impact: r.impact, forecast: r.forecast ?? "", previous: r.previous ?? "" }));
          await client.from("calendar_cache").upsert({ id: src.id, events: events as never, fetched_at: new Date().toISOString() });
        } else if (res.status === 404) {
          await client.from("calendar_cache").upsert({ id: src.id, events: [] as never, fetched_at: new Date().toISOString() });
          events = [];
        } else {
          console.error(`calendar ${src.id} status ${res.status}`);
          // Back off for an hour so repeated visits don't extend the source's block.
          await client.from("calendar_cache").upsert({ id: src.id, events: events as never, fetched_at: new Date().toISOString() });
        }
      } catch (e) {
        console.error(e);
      }
    }
    out.push(...events);
  }
  return out;
}

export function agendaBrief(a: { today: EconEvent[]; tomorrow: EconEvent[] } | undefined): string {
  if (!a) return "Agenda econômica indisponível.";
  const line = (e: EconEvent) =>
    `${new Date(e.time).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })} (Brasília) ${e.country} ${e.title} [${e.impact}]${e.forecast ? ` proj ${e.forecast}` : ""}${e.previous ? ` ant ${e.previous}` : ""}`;
  const pick = (l: EconEvent[]) => l.filter((e) => e.impact === "High" || e.impact === "Medium");
  const t = pick(a.today), n = pick(a.tomorrow);
  return `Agenda hoje (alto/médio impacto):\n${t.map(line).join("\n") || "nenhum evento"}\nAgenda amanhã (alto/médio impacto):\n${n.map(line).join("\n") || "nenhum evento"}`;
}
