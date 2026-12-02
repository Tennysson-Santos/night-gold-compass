import { createFileRoute, useHydrated, useRouter } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { generateCall, getLatestCall } from "@/lib/nightcall.functions";
import { NightCallReport } from "@/components/NightCallReport";
import { AppHeader } from "@/components/AppHeader";

const latestQuery = queryOptions({ queryKey: ["night-call", "latest"], queryFn: () => getLatestCall() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Night Call — Ouro GC COMEX" },
      { name: "description", content: "Relatório noturno do ouro: Risk On/Off, direção provável, níveis-chave e cenário." },
      { property: "og:title", content: "Night Call — Ouro GC COMEX" },
      { property: "og:description", content: "Relatório noturno do ouro: Risk On/Off, direção provável, níveis-chave e cenário." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(latestQuery),
  component: Index,
  errorComponent: ({ error }) => <div className="p-8 text-center">{error instanceof Error ? error.message : "Erro"}</div>,
  notFoundComponent: () => <div className="p-8 text-center">Não encontrado</div>,
});

function Index() {
  const { data } = useSuspenseQuery(latestQuery);
  const qc = useQueryClient();
  const router = useRouter();
  const gen = useServerFn(generateCall);
  const [err, setErr] = useState<string | null>(null);
  const hydrated = useHydrated();
  const m = useMutation({
    mutationFn: () => gen(),
    onSuccess: async (r) => {
      if (!r.ok) { setErr(r.error); return; }
      setErr(null);
      await qc.invalidateQueries({ queryKey: ["night-call"] });
      await router.invalidate();
    },
    onError: () => setErr("Algo deu errado ao gerar. Tente novamente."),
  });
  const isToday = data.call?.callDate === data.today;
  const label = m.isPending ? "Gerando…" : isToday ? "Atualizar" : "Gerar Night Call de hoje";

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 grid grid-cols-1 gap-4 sm:flex sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="label">Night Call</div>
            <h1 className="font-display text-3xl font-bold">
              {data.call ? new Date(data.call.callDate + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" }) : "Nenhum relatório ainda"}
            </h1>
            {data.call && !isToday && <p className="mt-1 text-sm text-muted-foreground">Este é o último relatório. Gere o de hoje.</p>}
          </div>
          <button onClick={() => m.mutate()} disabled={!hydrated || m.isPending} className="btn-gold">
            {label}
          </button>
        </div>
        {m.isPending && <p className="mb-4 text-sm text-muted-foreground">Buscando cotações e escrevendo o cenário. Isso leva até um minuto…</p>}
        {err && <p className="mb-4 rounded-md border border-down/40 bg-down/10 p-3 text-sm text-down">{err}</p>}
        {data.call ? (
          <NightCallReport call={data.call} />
        ) : (
          <div className="panel py-16 text-center">
            <div className="text-5xl text-gold">☾</div>
            <p className="mt-4 text-muted-foreground">Clique em “Gerar Night Call de hoje” para montar o primeiro relatório.</p>
          </div>
        )}
      </main>
    </div>
  );
}
