import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { agendaFor, type NightCallData } from "./nightcall";
import { db, fetchCalendar, fetchMarket, writeScenario } from "./nightcall.server";

export type NightCall = {
  callDate: string;
  data: NightCallData;
  scenario: string;
  updatedAt: string;
};

function todayBR() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

type Row = { call_date: string; data: unknown; scenario: string; updated_at: string };
const toCall = (r: Row): NightCall => ({
  callDate: r.call_date,
  data: r.data as NightCallData,
  scenario: r.scenario,
  updatedAt: r.updated_at,
});

export const getLatestCall = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await db().from("night_calls").select("*").order("call_date", { ascending: false }).limit(1);
  if (error) throw new Error("Não foi possível carregar o Night Call");
  const row = data[0];
  return { call: row ? toCall(row) : null, today: todayBR() };
});

export const listCalls = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await db()
    .from("night_calls")
    .select("call_date, regime, direction, confidence")
    .order("call_date", { ascending: false })
    .limit(200);
  if (error) throw new Error("Não foi possível carregar o histórico");
  return data.map((r) => ({ callDate: r.call_date, regime: r.regime, direction: r.direction, confidence: r.confidence }));
});

export const getCall = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(d))
  .handler(async ({ data }) => {
    const { data: row, error } = await db().from("night_calls").select("*").eq("call_date", data.date).maybeSingle();
    if (error) throw new Error("Não foi possível carregar o relatório");
    return row ? toCall(row) : null;
  });

export const generateCall = createServerFn({ method: "POST" }).handler(async () => {
  const date = todayBR();
  let market: NightCallData;
  try {
    market = await fetchMarket();
  } catch (e) {
    console.error(e);
    return { ok: false as const, error: "Não consegui buscar as cotações agora. Tente novamente em alguns minutos." };
  }
  try {
    market.agenda = agendaFor(await fetchCalendar(), date);
  } catch (e) {
    console.error(e);
  }
  let scenario = "";
  try {
    scenario = await writeScenario(market, date);
  } catch (e) {
    console.error(e);
    scenario = "_O texto do cenário não pôde ser gerado agora. Os níveis e sinais abaixo foram calculados normalmente — clique em Atualizar para tentar de novo._";
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Writes go through the server only; visitors can read but never write night_calls directly.
  const { error } = await supabaseAdmin.from("night_calls").upsert(
    {
      call_date: date,
      data: market as never,
      scenario,
      regime: market.regime,
      direction: market.direction,
      confidence: market.confidence,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "call_date" },
  );
  if (error) {
    console.error(error);
    return { ok: false as const, error: "Não foi possível salvar o relatório." };
  }
  return { ok: true as const, date };
});

export const getAgenda = createServerFn({ method: "GET" }).handler(async () => {
  const today = todayBR();
  const events = await fetchCalendar();
  if (events.length === 0) return { today, error: "Agenda indisponível no momento.", agenda: { today: [], tomorrow: [] } };
  return { today, error: null as string | null, agenda: agendaFor(events, today) };
});
