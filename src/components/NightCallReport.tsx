import ReactMarkdown from "react-markdown";
import type { NightCall } from "@/lib/nightcall.functions";
import type { Quote } from "@/lib/nightcall";
import { AgendaList } from "./AgendaList";

const fmt = (n: number, dp = 2) => n.toLocaleString("pt-BR", { minimumFractionDigits: dp, maximumFractionDigits: dp });
const pct = (n: number) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;
const tone = (n: number) => (n > 0.05 ? "text-up" : n < -0.05 ? "text-down" : "text-muted-foreground");

function goldRead(sym: string, ch: number) {
  const up = ch > 0.05, down = ch < -0.05;
  if (!up && !down) return "Estável — sem efeito relevante";
  switch (sym) {
    case "VIX": return up ? "Medo subindo — favorece proteção (ouro)" : "Medo caindo — menos demanda por proteção";
    case "DXY": return up ? "Dólar forte — pressão de baixa no ouro" : "Dólar fraco — suporte ao ouro";
    case "USDJPY": return up ? "Iene fraco — apetite a risco" : "Iene forte — aversão a risco";
    case "AUDUSD": return up ? "AUD forte — commodities e risco em alta" : "AUD fraco — aversão a risco";
    case "TNX": return up ? "Juros subindo — pesa sobre o ouro" : "Juros caindo — favorece o ouro";
    default: return "";
  }
}

function QuoteRow({ q, dp = 2 }: { q: Quote; dp?: number }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-b border-border py-3 last:border-0 sm:grid-cols-[8rem_7rem_5rem_minmax(0,1fr)] sm:items-center">
      <div className="min-w-0 font-medium">{q.name}</div>
      <div className="text-right font-mono sm:text-left">{fmt(q.close, dp)}</div>
      <div className={`font-mono text-sm ${tone(q.changePct)}`}>{pct(q.changePct)}</div>
      <div className="min-w-0 text-right text-sm text-muted-foreground sm:text-left">{goldRead(q.symbol, q.changePct)}</div>
    </div>
  );
}

function Level({ label, value, kind }: { label: string; value: number; kind?: "r" | "s" | "p" }) {
  const c = kind === "r" ? "text-down" : kind === "s" ? "text-up" : "text-gold";
  return (
    <div className="flex items-baseline justify-between border-b border-border py-1.5 last:border-0">
      <span className={`text-xs font-semibold tracking-wider ${c}`}>{label}</span>
      <span className="font-mono">{fmt(value)}</span>
    </div>
  );
}

export function NightCallReport({ call }: { call: NightCall }) {
  const d = call.data;
  const regimeClass = d.regime === "RISK ON" ? "bg-up/15 text-up border-up/40" : d.regime === "RISK OFF" ? "bg-down/15 text-down border-down/40" : "bg-muted text-muted-foreground border-border";
  const dirClass = d.direction === "COMPRA" ? "bg-up text-background" : d.direction === "VENDA" ? "bg-down text-background" : "bg-muted text-foreground";
  const p = d.pivots;
  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <div className="panel">
          <div className="label">Ouro GC · COMEX</div>
          <div className="mt-2 font-mono text-4xl text-gold">{fmt(d.gc.close)}</div>
          <div className={`mt-1 font-mono ${tone(d.gc.changePct)}`}>{pct(d.gc.changePct)} no dia</div>
          <div className="mt-3 text-xs text-muted-foreground">Máx {fmt(d.gc.high)} · Mín {fmt(d.gc.low)}</div>
        </div>
        <div className="panel">
          <div className="label">Regime de mercado</div>
          <div className={`mt-3 inline-block rounded-md border px-4 py-2 font-display text-2xl font-bold tracking-wide ${regimeClass}`}>{d.regime}</div>
          <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
            {d.regimeReasons.map((r) => <li key={r}>• {r}</li>)}
          </ul>
        </div>
        <div className="panel">
          <div className="label">Direção provável do ouro</div>
          <div className={`mt-3 inline-block rounded-md px-5 py-2 font-display text-2xl font-bold tracking-wide ${dirClass}`}>{d.direction}</div>
          <div className="mt-2 text-sm">Confiança <span className="font-semibold text-gold">{d.confidence}</span></div>
          <ul className="mt-3 space-y-1 text-sm">
            {d.factors.map((f) => (
              <li key={f.label} className="flex gap-2">
                <span className={f.effect === "alta" ? "text-up" : f.effect === "baixa" ? "text-down" : "text-muted-foreground"}>
                  {f.effect === "alta" ? "▲" : f.effect === "baixa" ? "▼" : "■"}
                </span>
                <span className="text-muted-foreground">{f.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="panel">
          <div className="label mb-2">Níveis-chave</div>
          <Level label="R3" value={p.r3} kind="r" />
          <Level label="R2" value={p.r2} kind="r" />
          <Level label="R1" value={p.r1} kind="r" />
          <Level label="PIVÔ" value={p.p} kind="p" />
          <Level label="S1" value={p.s1} kind="s" />
          <Level label="S2" value={p.s2} kind="s" />
          <Level label="S3" value={p.s3} kind="s" />
          <div className="label mb-2 mt-5">Referências</div>
          <Level label="MÁX DIA" value={d.gc.high} />
          <Level label="MÍN DIA" value={d.gc.low} />
          <Level label="MÁX SEMANA" value={d.weekHigh} />
          <Level label="MÍN SEMANA" value={d.weekLow} />
          <div className="mt-3 text-xs text-muted-foreground">Números redondos: {d.roundLevels.map((n) => fmt(n, 0)).join(" · ")}</div>
        </div>
        <div className="panel">
          <div className="label mb-2">Correlações e macro</div>
          <QuoteRow q={d.vix} />
          <QuoteRow q={d.dxy} />
          <QuoteRow q={d.usdjpy} />
          <QuoteRow q={d.audusd} dp={4} />
          <QuoteRow q={d.tnx} />
          {d.agenda && (
            <>
              <div className="label mb-1 mt-6">Agenda de hoje (alto/médio impacto)</div>
              <AgendaList events={d.agenda.today} onlyImportant />
              <div className="label mb-1 mt-4">Agenda de amanhã (alto/médio impacto)</div>
              <AgendaList events={d.agenda.tomorrow} onlyImportant />
            </>
          )}
          <div className="label mb-2 mt-6">Cenário para a noite</div>
          <div className="prose-call">
            <ReactMarkdown>{call.scenario}</ReactMarkdown>
          </div>
        </div>
      </section>
      <p className="text-center text-xs text-muted-foreground">
        Atualizado em {new Date(call.updatedAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} · Análise automática, não é recomendação de investimento.
      </p>
    </div>
  );
}
