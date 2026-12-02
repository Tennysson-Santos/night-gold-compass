import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getAgenda } from "@/lib/nightcall.functions";
import { addDays } from "@/lib/nightcall";
import { AppHeader } from "@/components/AppHeader";
import { AgendaList } from "@/components/AgendaList";

const agendaQuery = queryOptions({ queryKey: ["agenda"], queryFn: () => getAgenda(), staleTime: 10 * 60 * 1000 });

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda econômica — Night Call" },
      { name: "description", content: "Eventos econômicos de hoje e amanhã que movem o ouro." },
      { property: "og:title", content: "Agenda econômica — Night Call" },
      { property: "og:description", content: "Eventos econômicos de hoje e amanhã que movem o ouro." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(agendaQuery),
  component: Agenda,
  errorComponent: ({ error }) => <div className="p-8 text-center">{error instanceof Error ? error.message : "Erro"}</div>,
  notFoundComponent: () => <div className="p-8 text-center">Não encontrado</div>,
});

const dayTitle = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });

function Agenda() {
  const { data } = useSuspenseQuery(agendaQuery);
  const [all, setAll] = useState(false);
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 grid grid-cols-1 gap-3 sm:flex sm:items-end sm:justify-between">
          <div>
            <div className="label">Agenda econômica</div>
            <h1 className="font-display text-3xl font-bold">Hoje e amanhã</h1>
            <p className="mt-1 text-sm text-muted-foreground">Horários de Brasília · EUA, China, Japão, Austrália, Europa e Reino Unido. O Night Call usa os eventos de alto e médio impacto.</p>
          </div>
          <button onClick={() => setAll((v) => !v)} className="rounded-md border border-border px-4 py-2 text-sm hover:bg-muted">
            {all ? "Só alto e médio impacto" : "Mostrar todos os eventos"}
          </button>
        </div>
        {data.error && <p className="mb-4 rounded-md border border-down/40 bg-down/10 p-3 text-sm text-down">{data.error}</p>}
        <div className="grid gap-4 md:grid-cols-2">
          <section className="panel">
            <div className="label mb-2">Hoje · {dayTitle(data.today)}</div>
            <AgendaList events={data.agenda.today} onlyImportant={!all} />
          </section>
          <section className="panel">
            <div className="label mb-2">Amanhã · {dayTitle(addDays(data.today, 1))}</div>
            <AgendaList events={data.agenda.tomorrow} onlyImportant={!all} />
          </section>
        </div>
      </main>
    </div>
  );
}
