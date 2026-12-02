import type { EconEvent } from "@/lib/nightcall";

const impactClass = (i: string) =>
  i === "High" ? "bg-down/15 text-down border-down/40" : i === "Medium" ? "bg-gold/15 text-gold border-gold/40" : "bg-muted text-muted-foreground border-border";
const impactLabel = (i: string) => (i === "High" ? "Alto" : i === "Medium" ? "Médio" : i === "Low" ? "Baixo" : i === "Holiday" ? "Feriado" : i);

export function AgendaList({ events, onlyImportant = false }: { events: EconEvent[]; onlyImportant?: boolean }) {
  const list = onlyImportant ? events.filter((e) => e.impact === "High" || e.impact === "Medium") : events;
  if (list.length === 0) return <p className="py-3 text-sm text-muted-foreground">Nenhum evento relevante.</p>;
  return (
    <div>
      {list.map((e, i) => (
        <div key={`${e.time}-${e.title}-${i}`} className="grid grid-cols-[3.5rem_3rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-2.5 last:border-0">
          <span className="font-mono text-sm">{new Date(e.time).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}</span>
          <span className="text-xs font-semibold text-muted-foreground">{e.country}</span>
          <div className="min-w-0">
            <div className="truncate text-sm">{e.title}</div>
            {(e.forecast || e.previous) && (
              <div className="font-mono text-xs text-muted-foreground">
                {e.forecast && `Proj ${e.forecast}`}{e.forecast && e.previous && " · "}{e.previous && `Ant ${e.previous}`}
              </div>
            )}
          </div>
          <span className={`shrink-0 rounded border px-2 py-0.5 text-xs ${impactClass(e.impact)}`}>{impactLabel(e.impact)}</span>
        </div>
      ))}
    </div>
  );
}
