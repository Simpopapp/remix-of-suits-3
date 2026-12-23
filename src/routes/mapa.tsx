import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Eye,
  Layers3,
  LoaderCircle,
  Map,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SpeechButton } from "@/components/speech-button";
import { categoryMap, kindLabels } from "@/data/types";
import { vocabulary } from "@/data/vocabulary";
import {
  classificationQueue,
  familiarityLabels,
  swipeChoice,
  type Familiarity,
  type FamiliarityRecord,
} from "@/lib/familiarity";
import { getFamiliarity, saveFamiliarity } from "@/lib/familiarity.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/mapa")({
  head: () => ({
    meta: [
      { title: "Seu mapa de conhecimento — Verdict English" },
      {
        name: "description",
        content:
          "Descubra o que já sabe e concentre seu estudo onde faz diferença. Classifique, pause e retome seu vocabulário.",
      },
      { property: "og:title", content: "Seu mapa de conhecimento — Verdict English" },
      {
        property: "og:description",
        content: "Menos repetição desnecessária. Mais espaço para aprender.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: KnowledgeMap,
});

const choices = [
  { value: "unknown", label: "Não sei", detail: "Foco no estudo", key: "←", icon: X },
  { value: "familiar", label: "Mais ou menos", detail: "Revisar menos", key: "↑", icon: Layers3 },
  { value: "known", label: "Já sei", detail: "Só manutenção", key: "→", icon: Check },
] as const;
const emptyRecords: FamiliarityRecord[] = [];
interface HistoryEntry {
  itemId: string;
  previous: FamiliarityRecord | null;
}

function KnowledgeMap() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const fetchMap = useServerFn(getFamiliarity);
  const persist = useServerFn(saveFamiliarity);
  const mapQuery = useQuery({
    queryKey: ["familiarity", user?.id],
    queryFn: () => fetchMap(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });
  const mutation = useMutation({ mutationFn: persist });
  const [active, setActive] = useState(false);
  const [reviewAll, setReviewAll] = useState(false);
  const [processed, setProcessed] = useState<string[]>([]);
  const [deferred, setDeferred] = useState<string[]>([]);
  const [demo, setDemo] = useState<FamiliarityRecord[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const records = user ? (mapQuery.data ?? emptyRecords) : demo;
  const counts = { unknown: 0, familiar: 0, known: 0 };
  records.forEach((record) => {
    counts[record.familiarity] += 1;
  });
  const queue = classificationQueue(vocabulary, records, reviewAll, [...deferred, ...processed]);
  const current = queue[0];
  const currentRecord = records.find((record) => record.item_id === current?.id);
  const previewChoice = swipeChoice(drag.x, drag.y);
  const loaded = !loading && (!user || mapQuery.isSuccess);

  useEffect(() => {
    setActive(false);
    setDemo([]);
    setHistory([]);
    setProcessed([]);
    setDeferred([]);
    setMessage("");
    setError("");
    setRevealed(false);
  }, [user?.id]);

  function updateRecords(next: FamiliarityRecord[]) {
    if (user) {
      queryClient.setQueryData(["familiarity", user.id], next);
      void queryClient.invalidateQueries({ queryKey: ["learning-states", user.id] });
      void queryClient.invalidateQueries({
        queryKey: ["familiarity", user.id],
        refetchType: "none",
      });
    } else setDemo(next);
  }

  async function choose(value: Familiarity) {
    if (!current || locked.current || !loaded) return;
    locked.current = true;
    setBusy(true);
    setError("");
    setDrag({ x: 0, y: 0 });
    const item = current;
    const previous = currentRecord ?? null;
    try {
      const row = user
        ? await mutation.mutateAsync({ data: { itemId: item.id, familiarity: value } })
        : { item_id: item.id, familiarity: value, classified_at: new Date().toISOString() };
      if (!row) throw new Error("A escolha não foi salva.");
      updateRecords([...records.filter((record) => record.item_id !== item.id), row]);
      setHistory((entries) => [...entries, { itemId: item.id, previous }]);
      if (reviewAll) setProcessed((ids) => [...ids, item.id]);
      setRevealed(false);
      const total = records.length + (previous ? 0 : 1);
      setMessage(
        total > 0 && total % 25 === 0
          ? `${total} itens mapeados. Seu estudo está ficando mais preciso.`
          : `${item.term}: ${familiarityLabels[value]}. ${user ? "Salvo no seu mapa." : "Escolha de demonstração."}`,
      );
    } catch (failure) {
      setError("A escolha não foi salva. Tente novamente.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  async function undo() {
    const entry = history[history.length - 1];
    if (!entry || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const restored = user
        ? await mutation.mutateAsync({
            data: {
              itemId: entry.itemId,
              familiarity: entry.previous?.familiarity ?? null,
              ...(entry.previous ? { classifiedAt: entry.previous.classified_at } : {}),
            },
          })
        : entry.previous;
      const next = records.filter((record) => record.item_id !== entry.itemId);
      if (restored) next.push(restored);
      updateRecords(next);
      setProcessed((ids) => ids.filter((id) => id !== entry.itemId));
      setDeferred((ids) => ids.filter((id) => id !== entry.itemId));
      setHistory((entries) => entries.slice(0, -1));
      setRevealed(false);
      setMessage("Última escolha desfeita. Você pode classificar novamente.");
    } catch (failure) {
      setError("Não foi possível desfazer. Tente novamente.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function skipItem() {
    if (!current || locked.current) return;
    setDeferred((ids) => [...ids, current.id]);
    setRevealed(false);
    setMessage(`${current.term} fica para depois. Não foi classificado.`);
  }

  const keyboardChoice = useRef(choose);
  keyboardChoice.current = choose;
  const skipRef = useRef(skipItem);
  skipRef.current = skipItem;
  const handleKey = useCallback((event: KeyboardEvent) => {
    if (
      event.target instanceof HTMLElement &&
      event.target.closest("button, a, input, textarea, select")
    )
      return;
    const value =
      event.key === "ArrowLeft"
        ? "unknown"
        : event.key === "ArrowUp"
          ? "familiar"
          : event.key === "ArrowRight"
            ? "known"
            : null;
    if (value) {
      event.preventDefault();
      void keyboardChoice.current(value);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      skipRef.current();
    }
  }, []);
  useEffect(() => {
    if (!active || !current || busy) return;
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [active, current, busy, handleKey]);

  function begin(all = false) {
    setReviewAll(all);
    setDeferred([]);
    setProcessed([]);
    setHistory([]);
    setRevealed(false);
    setError("");
    setMessage("");
    setActive(true);
  }

  return (
    <AppShell>
      <section className="container-shell pb-14 pt-8 md:pb-20 md:pt-12">
        <div className="flex items-center justify-between gap-3 border-b pb-5">
          <span className="eyebrow flex items-center gap-2 text-muted-foreground">
            <Map className="size-4" /> Arquivo pessoal / Mapa
          </span>
          <Button asChild variant="ghost" size="sm">
            <Link to="/estudo">
              {active ? "Pausar e estudar" : "Pular e estudar"}
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
          <aside className={cn("min-w-0", active && "hidden lg:block")}>
            <span className="eyebrow text-muted-foreground">Menos ruído. Mais progresso.</span>
            <h1 className="mt-5 font-display text-6xl leading-[0.98] sm:text-7xl lg:text-8xl">
              Seu tempo vale
              <br />
              <span className="italic">
                o que você
                <br />
                ainda não sabe.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-muted-foreground">
              Um mapa honesto do seu inglês. Separe o que já vem fácil, o que demora a voltar e o
              que merece sua atenção.
            </p>
            <div className="mt-9 space-y-4 border-t pt-6">
              {choices.map((choice) => (
                <div key={choice.value} className="flex items-center gap-4">
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-full border",
                      choice.value === "known" && "border-accent bg-accent",
                    )}
                  >
                    <choice.icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{choice.label}</p>
                    <p className="text-xs leading-5 text-muted-foreground">
                      {choice.value === "unknown"
                        ? "Prioridade na próxima sessão."
                        : choice.value === "familiar"
                          ? "Primeira recuperação em 3 dias."
                          : "Primeira manutenção em 30 dias."}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-6 max-w-md text-xs leading-5 text-muted-foreground">
              Autoavaliação é um ponto de partida, não prova de domínio. Suas respostas reais
              continuam guiando as revisões de itens já estudados.
            </p>
            {active && (
              <Button
                variant="outline"
                className="mt-6"
                disabled={busy}
                onClick={() => setActive(false)}
              >
                Ver meu resumo <ArrowRight />
              </Button>
            )}
          </aside>
          <div className="min-w-0">
            {loading || (user && mapQuery.isPending) ? (
              <div className="grid min-h-96 place-content-center gap-3 text-center">
                <LoaderCircle className="mx-auto animate-spin" />
                <p>Abrindo seu mapa…</p>
              </div>
            ) : user && mapQuery.isError ? (
              <div className="rounded-3xl border bg-card p-8">
                <h2 className="font-display text-3xl">Seu mapa não carregou.</h2>
                <p className="mt-3 text-muted-foreground">Nenhuma classificação foi alterada.</p>
                <Button className="mt-6" onClick={() => void mapQuery.refetch()}>
                  Tentar novamente
                </Button>
              </div>
            ) : !active ? (
              <div className="rounded-3xl border bg-card p-6 shadow-sm sm:p-9">
                <div className="flex items-center justify-between">
                  <span className="eyebrow text-muted-foreground">
                    {user ? "Seu ponto de partida" : "Conheça a experiência"}
                  </span>
                  <Sparkles className="size-5 text-muted-foreground" />
                </div>
                <h2 className="mt-7 font-display text-4xl sm:text-5xl">
                  {records.length
                    ? "Seu mapa está tomando forma."
                    : "O que você já traz na bagagem?"}
                </h2>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  Pense no significado antes de revelar. Depois, deslize ou use os botões. Não há
                  resposta certa aqui — só o seu ponto de partida.
                </p>
                <div className="mt-8 flex items-end justify-between">
                  <span className="font-display text-6xl">
                    {records.length}
                    <span className="text-2xl text-muted-foreground"> / 300</span>
                  </span>
                  <span className="pb-2 text-xs text-muted-foreground">
                    {user ? "itens classificados" : "itens na demonstração"}
                  </span>
                </div>
                <Progress
                  value={records.length / 3}
                  className="mt-3 h-2"
                  aria-label="Progresso da classificação"
                />
                <div className="mt-6 grid grid-cols-3 gap-2">
                  {choices.map((choice) => (
                    <div key={choice.value} className="rounded-xl bg-secondary p-3 text-center">
                      <p className="text-xl font-semibold">{counts[choice.value]}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">{choice.label}</p>
                    </div>
                  ))}
                </div>
                {!user && (
                  <div className="mt-6 rounded-xl border p-4 text-sm leading-6">
                    <strong>Entre para guardar seu mapa.</strong>
                    <p className="text-muted-foreground">
                      A demonstração não é salva nem adapta suas sessões. Entre antes de começar seu
                      mapa pessoal.
                    </p>
                    <Button asChild className="mt-3 w-full">
                      <Link to="/entrar">
                        Entrar para salvar <ArrowRight />
                      </Link>
                    </Button>
                  </div>
                )}
                <Button
                  className="mt-7 h-13 w-full rounded-full"
                  onClick={() => begin()}
                  disabled={!loaded || records.length === 300}
                >
                  {user
                    ? records.length
                      ? "Continuar de onde parei"
                      : "Começar meu mapa"
                    : "Experimentar sem salvar"}
                  <ArrowRight />
                </Button>
                {records.length > 0 && (
                  <Button variant="ghost" className="mt-2 w-full" onClick={() => begin(true)}>
                    Revisar minhas classificações <RotateCcw />
                  </Button>
                )}
                <p className="mt-5 text-center text-xs text-muted-foreground">
                  Sem pressa, sem obrigação.{" "}
                  {user
                    ? "Cada escolha é salva na sua conta."
                    : "Você pode experimentar e sair quando quiser."}
                </p>
              </div>
            ) : current ? (
              <div>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <span className="eyebrow text-muted-foreground">
                      {reviewAll
                        ? "Revisão do mapa"
                        : user
                          ? "Seu mapa de conhecimento"
                          : "Demonstração · não salva"}
                    </span>
                    <p className="mt-1 text-sm">
                      <strong>{records.length}</strong> de 300 mapeados
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => setActive(false)}
                  >
                    Resumo <Map />
                  </Button>
                </div>
                <Progress
                  value={records.length / 3}
                  className="mb-7 h-1.5"
                  aria-label="Progresso da classificação"
                />
                <div className="map-stack relative mx-2 pb-3">
                  <div
                    className="absolute inset-x-5 bottom-0 top-5 rounded-3xl border bg-secondary"
                    aria-hidden="true"
                  />
                  <div
                    className="absolute inset-x-2.5 bottom-1.5 top-2.5 rounded-3xl border bg-card"
                    aria-hidden="true"
                  />
                  <div
                    role="region"
                    aria-label="Cartão de classificação"
                    tabIndex={0}
                    data-testid="knowledge-card"
                    className="map-card relative flex min-h-[390px] flex-col rounded-3xl border bg-card p-6 shadow-lg focus-visible:ring-3 focus-visible:ring-ring sm:min-h-[430px] sm:p-8"
                    style={{
                      transform: `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 24}deg)`,
                      transition: pointer.current ? "none" : "transform 180ms ease",
                    }}
                    onPointerDown={(event) => {
                      if (
                        locked.current ||
                        event.button !== 0 ||
                        (event.target instanceof HTMLElement && event.target.closest("button, a"))
                      )
                        return;
                      pointer.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
                      event.currentTarget.setPointerCapture(event.pointerId);
                    }}
                    onPointerMove={(event) => {
                      const origin = pointer.current;
                      if (origin?.id !== event.pointerId) return;
                      setDrag({
                        x: Math.max(-160, Math.min(160, event.clientX - origin.x)),
                        y: Math.max(-160, Math.min(160, event.clientY - origin.y)),
                      });
                    }}
                    onPointerUp={(event) => {
                      const origin = pointer.current;
                      if (origin?.id !== event.pointerId) return;
                      const value = swipeChoice(event.clientX - origin.x, event.clientY - origin.y);
                      pointer.current = null;
                      setDrag({ x: 0, y: 0 });
                      if (value) void choose(value);
                    }}
                    onPointerCancel={() => {
                      pointer.current = null;
                      setDrag({ x: 0, y: 0 });
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="eyebrow text-muted-foreground">
                          {categoryMap[current.category].shortName}
                        </span>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {kindLabels[current.kind]} · {current.level}
                        </p>
                      </div>
                      <SpeechButton text={current.term} />
                    </div>
                    {previewChoice && (
                      <span
                        className={cn(
                          "absolute right-6 top-20 rounded-lg border-2 bg-card px-4 py-2 text-sm font-bold",
                          previewChoice === "known"
                            ? "border-success text-success"
                            : previewChoice === "unknown"
                              ? "border-destructive text-destructive"
                              : "border-primary text-primary",
                        )}
                      >
                        {familiarityLabels[previewChoice]}
                      </span>
                    )}
                    <div className="my-auto py-9 text-center">
                      <p className="eyebrow mb-4 text-muted-foreground">
                        Você lembra o que significa?
                      </p>
                      <h2
                        className={cn(
                          "font-display leading-tight",
                          current.term.length > 40
                            ? "text-3xl sm:text-4xl"
                            : "text-5xl sm:text-6xl",
                        )}
                      >
                        {current.term}
                      </h2>
                      {current.register === "ofensivo" && (
                        <p className="mt-3 text-xs text-destructive">
                          Linguagem ofensiva · atenção ao contexto
                        </p>
                      )}
                      {currentRecord && (
                        <p className="mt-3 text-xs text-muted-foreground">
                          No seu mapa: {familiarityLabels[currentRecord.familiarity]}
                        </p>
                      )}
                    </div>
                    {revealed ? (
                      <div className="rounded-xl bg-secondary p-4" data-testid="revealed-meaning">
                        <p className="font-semibold">{current.translation}</p>
                        <p className="mt-2 text-sm leading-6">{current.example}</p>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          {current.examplePt}
                        </p>
                        <p className="mt-3 text-xs leading-5 text-muted-foreground">
                          {current.usage}
                        </p>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        className="mx-auto rounded-full"
                        disabled={busy}
                        onClick={() => setRevealed(true)}
                      >
                        <Eye />
                        Mostrar significado
                      </Button>
                    )}
                    <p className="mt-5 text-center text-[11px] text-muted-foreground">
                      Responda pela lembrança antes de ver a tradução.
                    </p>
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
                  {choices.map((choice) => (
                    <button
                      key={choice.value}
                      type="button"
                      disabled={busy}
                      aria-label={`${choice.label} (${choice.key})`}
                      onClick={() => void choose(choice.value)}
                      className={cn(
                        "map-choice flex min-w-0 flex-col items-center rounded-2xl border px-1 py-4 transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50",
                        choice.value === "known"
                          ? "border-accent bg-accent text-accent-foreground hover:bg-accent/80"
                          : "bg-card hover:bg-secondary",
                      )}
                    >
                      <choice.icon className="mb-2 size-5" />
                      <span className="text-xs font-bold sm:text-sm">{choice.label}</span>
                      <span className="mt-1 hidden text-[11px] opacity-65 sm:block">
                        {choice.detail}
                      </span>
                      <span className="mt-2 text-xs opacity-60" aria-hidden="true">
                        {choice.key}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void undo()}
                    disabled={!history.length || busy}
                  >
                    <RotateCcw className="size-4" />
                    Desfazer
                  </Button>
                  <Button variant="ghost" size="sm" onClick={skipItem} disabled={busy}>
                    Este fica para depois <ArrowDown className="size-4" />
                  </Button>
                </div>
                <div className="min-h-12 pt-3 text-center text-xs leading-5" aria-live="polite">
                  {busy ? (
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle className="size-3 animate-spin" />
                      Salvando escolha…
                    </span>
                  ) : error ? (
                    <p role="alert" className="text-destructive">
                      {error} Use o botão novamente.
                    </p>
                  ) : (
                    <span className="text-muted-foreground">
                      {message ||
                        "← Não sei · ↑ Mais ou menos · → Já sei. Gestos ou setas do teclado."}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border bg-card p-8 text-center sm:p-10">
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-accent">
                  <CheckCircle2 className="size-7" />
                </span>
                <span className="eyebrow mt-6 block text-muted-foreground">
                  {records.length === 300 ? "Mapa completo" : "Rodada encerrada"}
                </span>
                <h2 className="mt-4 font-display text-5xl">Um estudo mais seu.</h2>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  {records.length === 300
                    ? "Você mapeou todo o currículo. Pode ajustar qualquer escolha depois."
                    : `${300 - records.length} itens ainda estão pendentes. Os adiados continuam disponíveis quando você retomar.`}
                </p>
                <div className="mt-7 grid grid-cols-3 gap-2">
                  {choices.map((choice) => (
                    <div key={choice.value}>
                      <p className="font-display text-4xl">{counts[choice.value]}</p>
                      <p className="mt-2 text-xs text-muted-foreground">{choice.label}</p>
                    </div>
                  ))}
                </div>
                <Button asChild className="mt-8 h-12 w-full rounded-full">
                  <Link to="/estudo">
                    Estudar agora <ArrowRight />
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  className="mt-2"
                  onClick={() => begin(records.length === 300)}
                >
                  {records.length === 300 ? "Revisar classificações" : "Retomar itens pendentes"}
                </Button>
                <Button
                  variant="ghost"
                  disabled={!history.length || busy}
                  onClick={() => void undo()}
                >
                  <RotateCcw />
                  Desfazer última escolha
                </Button>
                {error && (
                  <p role="alert" className="mt-3 text-sm text-destructive">
                    {error}
                  </p>
                )}
                {!user && (
                  <p className="mt-4 text-xs text-muted-foreground">
                    Demonstração não salva. Entre para criar seu mapa pessoal.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
