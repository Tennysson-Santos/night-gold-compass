import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listCalls } from "@/lib/nightcall.functions";
import { AppHeader } from "@/components/AppHeader";

const listQuery = queryOptions({ queryKey: ["night-call", "list"], queryFn: () => listCalls() });

export const Route = createFileRoute("/historico")({
  head: () => ({
    meta: [
      { title: "Histórico — Night Call" },
      { name: "description", content: "Relatórios noturnos anteriores do ouro GC." },
      { property: "og:title", content: "Histórico — Night Call" },
      { property: "og:description", content: "Relatórios noturnos anteriores do ouro GC." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(listQuery),
  component: Historico,
  errorComponent: ({ error }) => <div className="p-8 text-center">{error instanceof Error ? error.message : "Erro"}</div>,
  notFoundComponent: () => <div className="p-8 text-center">Não encontrado</div>,
});

function Historico() {
  const { data } = useSuspenseQuery(listQuery);
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="mb-6 font-display text-3xl font-bold">Histórico</h1>
        {data.length === 0 && <p className="text-muted-foreground">Nenhum relatório ainda.</p>}
        <div className="panel divide-y divide-border p-0">
          {data.map((c) => (
            <Link key={c.callDate} to="/call/$date" params={{ date: c.callDate }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 hover:bg-muted/40 sm:grid-cols-[minmax(0,1fr)_7rem_7rem]">
              <span className="font-mono">{new Date(c.callDate + "T12:00:00").toLocaleDateString("pt-BR")}</span>
              <span className={`text-sm font-semibold ${c.regime === "RISK ON" ? "text-up" : c.regime === "RISK OFF" ? "text-down" : "text-muted-foreground"}`}>{c.regime}</span>
              <span className={`text-sm font-semibold ${c.direction === "COMPRA" ? "text-up" : c.direction === "VENDA" ? "text-down" : "text-muted-foreground"}`}>{c.direction} · {c.confidence}</span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
