// Pure Night Call logic: pivots, risk regime and gold direction. Client-safe.

export type Quote = {
  symbol: string;
  name: string;
  open: number;
  high: number;
  low: number;
  close: number;
  prevClose: number;
  changePct: number;
};

export type Pivots = { p: number; r1: number; r2: number; r3: number; s1: number; s2: number; s3: number };
export type Regime = "RISK ON" | "RISK OFF" | "NEUTRO";
export type Direction = "COMPRA" | "VENDA" | "NEUTRO";
export type Confidence = "forte" | "moderada" | "fraca";

export type Factor = { label: string; effect: "alta" | "baixa" | "neutro"; detail: string };

export type EconEvent = {
  title: string;
  country: string;
  time: string;
  impact: string;
  forecast: string;
  previous: string;
};

export const AGENDA_COUNTRIES = ["USD", "CNY", "JPY", "AUD", "EUR", "GBP", "All"];

/** Date (YYYY-MM-DD) of an instant in São Paulo time. */
export function spDate(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}

export function addDays(date: string, n: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Events for `today` and the next day (São Paulo dates), relevant currencies only, sorted by time. */
export function agendaFor(events: EconEvent[], today: string): { today: EconEvent[]; tomorrow: EconEvent[] } {
  const tomorrow = addDays(today, 1);
  const rel = events
    .filter((e) => AGENDA_COUNTRIES.includes(e.country))
    .sort((a, b) => a.time.localeCompare(b.time) || 0);
  const byDay = (day: string) => rel.filter((e) => spDate(new Date(e.time)) === day).sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  return { today: byDay(today), tomorrow: byDay(tomorrow) };
}

export type NightCallData = {
  agenda?: { today: EconEvent[]; tomorrow: EconEvent[] };
  gc: Quote;
  weekHigh: number;
  weekLow: number;
  pivots: Pivots;
  roundLevels: number[];
  vix: Quote;
  dxy: Quote;
  usdjpy: Quote;
  audusd: Quote;
  tnx: Quote;
  regime: Regime;
  regimeReasons: string[];
  direction: Direction;
  confidence: Confidence;
  score: number;
  factors: Factor[];
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function classicPivots(high: number, low: number, close: number): Pivots {
  const p = (high + low + close) / 3;
  return {
    p: r2(p),
    r1: r2(2 * p - low),
    s1: r2(2 * p - high),
    r2: r2(p + (high - low)),
    s2: r2(p - (high - low)),
    r3: r2(high + 2 * (p - low)),
    s3: r2(low - 2 * (high - p)),
  };
}

export function roundLevels(price: number, step = 50, count = 2): number[] {
  const base = Math.floor(price / step) * step;
  const out: number[] = [];
  for (let i = -count + 1; i <= count; i++) out.push(base + i * step);
  return out;
}

/** Moves smaller than this (in %) count as flat. */
export const FLAT = 0.05;
const dir = (pct: number) => (pct > FLAT ? 1 : pct < -FLAT ? -1 : 0);

/** Risk Off: VIX up, yen stronger (USD/JPY down), AUD down. Risk On: the opposite. */
export function riskRegime(vixPct: number, usdjpyPct: number, audPct: number): { regime: Regime; score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  const v = dir(vixPct);
  if (v > 0) { score -= 1; reasons.push("VIX subindo (medo aumentando)"); }
  if (v < 0) { score += 1; reasons.push("VIX caindo (apetite a risco)"); }
  const j = dir(usdjpyPct);
  if (j < 0) { score -= 1; reasons.push("Iene se fortalecendo (busca por proteção)"); }
  if (j > 0) { score += 1; reasons.push("Iene enfraquecendo (apetite a risco)"); }
  const a = dir(audPct);
  if (a < 0) { score -= 1; reasons.push("AUD caindo (aversão a risco)"); }
  if (a > 0) { score += 1; reasons.push("AUD subindo (apetite a risco)"); }
  if (reasons.length === 0) reasons.push("Correlações de risco sem direção clara");
  const regime: Regime = score >= 2 ? "RISK ON" : score <= -2 ? "RISK OFF" : "NEUTRO";
  return { regime, score, reasons };
}

export function goldDirection(input: {
  dxyPct: number;
  tnxPct: number;
  regime: Regime;
  close: number;
  pivot: number;
}): { direction: Direction; confidence: Confidence; score: number; factors: Factor[] } {
  const factors: Factor[] = [];
  let score = 0;
  const d = dir(input.dxyPct);
  if (d < 0) { score += 1; factors.push({ label: "DXY", effect: "alta", detail: "Dólar caindo favorece o ouro" }); }
  else if (d > 0) { score -= 1; factors.push({ label: "DXY", effect: "baixa", detail: "Dólar subindo pressiona o ouro" }); }
  else factors.push({ label: "DXY", effect: "neutro", detail: "Dólar estável" });

  const t = dir(input.tnxPct);
  if (t < 0) { score += 1; factors.push({ label: "Juros 10 anos EUA", effect: "alta", detail: "Juros caindo reduzem o custo de carregar ouro" }); }
  else if (t > 0) { score -= 1; factors.push({ label: "Juros 10 anos EUA", effect: "baixa", detail: "Juros subindo competem com o ouro" }); }
  else factors.push({ label: "Juros 10 anos EUA", effect: "neutro", detail: "Juros estáveis" });

  if (input.regime === "RISK OFF") { score += 1; factors.push({ label: "Regime", effect: "alta", detail: "Risk Off: busca por proteção favorece o ouro" }); }
  else if (input.regime === "RISK ON") { score -= 1; factors.push({ label: "Regime", effect: "baixa", detail: "Risk On: capital sai da proteção" }); }
  else factors.push({ label: "Regime", effect: "neutro", detail: "Regime de risco indefinido" });

  if (input.close > input.pivot) { score += 1; factors.push({ label: "Preço x Pivô", effect: "alta", detail: "Fechamento acima do pivô" }); }
  else if (input.close < input.pivot) { score -= 1; factors.push({ label: "Preço x Pivô", effect: "baixa", detail: "Fechamento abaixo do pivô" }); }
  else factors.push({ label: "Preço x Pivô", effect: "neutro", detail: "Fechamento no pivô" });

  const direction: Direction = score >= 2 ? "COMPRA" : score <= -2 ? "VENDA" : "NEUTRO";
  const abs = Math.abs(score);
  const confidence: Confidence = abs >= 4 ? "forte" : abs === 3 ? "moderada" : "fraca";
  return { direction, confidence, score, factors };
}

export function buildNightCall(q: {
  gc: Quote; weekHigh: number; weekLow: number; vix: Quote; dxy: Quote; usdjpy: Quote; audusd: Quote; tnx: Quote;
}): NightCallData {
  const pivots = classicPivots(q.gc.high, q.gc.low, q.gc.close);
  const risk = riskRegime(q.vix.changePct, q.usdjpy.changePct, q.audusd.changePct);
  const gold = goldDirection({ dxyPct: q.dxy.changePct, tnxPct: q.tnx.changePct, regime: risk.regime, close: q.gc.close, pivot: pivots.p });
  return {
    ...q,
    pivots,
    roundLevels: roundLevels(q.gc.close),
    regime: risk.regime,
    regimeReasons: risk.reasons,
    direction: gold.direction,
    confidence: gold.confidence,
    score: gold.score,
    factors: gold.factors,
  };
}
