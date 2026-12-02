import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getCall } from "@/lib/nightcall.functions";
import { NightCallReport } from "@/components/NightCallReport";
import { AppHeader } from "@/components/AppHeader";

const callQuery = (date: string) =>
  queryOptions({
    queryKey: ["night-call", "date", date],
    queryFn: async () => {
      const c = await getCall({ data: { date } });
      if (!c) throw notFound();
      return c;
    },
  });

export const Route = createFileRoute("/call/$date")({
  loader: ({ context, params }) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(params.date)) throw notFound();
    return context.queryClient.ensureQueryData(callQuery(params.date));
  },
  head: ({ params }) => ({
    meta: [
      { title: `Night Call ${params.date}` },
      { name: "description", content: `Relatório noturno do ouro GC de ${params.date}.` },
      { property: "og:title", content: `Night Call ${params.date}` },
      { property: "og:description", content: `Relatório noturno do ouro GC de ${params.date}.` },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CallPage,
  errorComponent: ({ error }) => <div className="p-8 text-center">{error instanceof Error ? error.message : "Erro"}</div>,
  notFoundComponent: () => (
    <div className="min-h-screen"><AppHeader /><p className="p-8 text-center text-muted-foreground">Relatório não encontrado.</p></div>
  ),
});

function CallPage() {
  const { date } = Route.useParams();
  const { data } = useSuspenseQuery(callQuery(date));
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="label">Night Call</div>
        <h1 className="mb-6 font-display text-3xl font-bold">{new Date(date + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</h1>
        <NightCallReport call={data} />
      </main>
    </div>
  );
}
