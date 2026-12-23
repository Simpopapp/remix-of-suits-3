import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  Layers3,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Target,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MapInvitation } from "@/components/map-invitation";
import { getFamiliarity } from "@/lib/familiarity.functions";
import { effectiveReviewStates } from "@/lib/familiarity";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { SpeechButton } from "@/components/speech-button";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  categories,
  categoryMap,
  type CategoryId,
  type ItemKind,
  type VocabularyItem,
} from "@/data/types";
import { vocabulary } from "@/data/vocabulary";
import {
  buildStudyQueue,
  calculateAccuracy,
  createQuizQuestion,
  nextReviewLabel,
  shouldReinforce,
  type Grade,
  type ReviewState,
  type StudyAnswer,
} from "@/lib/learning";
import { getLearningStates, saveStudySession } from "@/lib/progress.functions";
import { cn } from "@/lib/utils";

const studySearchSchema = z.object({
  category: fallback(z.string(), "all").default("all"),
  kind: fallback(z.string(), "all").default("all"),
});

type StudyMode = "flashcards" | "quiz" | "mixed";
type Phase = "config" | "study" | "result";

export const Route = createFileRoute("/estudo")({
  validateSearch: zodValidator(studySearchSchema),
  head: () => ({
    meta: [
      { title: "Sessão de estudo — Verdict English" },
      {
        name: "description",
        content:
          "Pratique vocabulário jurídico e corporativo com cartões, questões contextuais, reforço de erros e revisão espaçada.",
      },
      { property: "og:title", content: "Sessão de estudo — Verdict English" },
      {
        property: "og:description",
        content: "Recupere, responda, reforce. Uma sessão curta com método.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudyPage,
});

const gradeLabels: { grade: Grade; label: string; shortcut: string }[] = [
  { grade: "again", label: "De novo", shortcut: "1" },
  { grade: "hard", label: "Difícil", shortcut: "2" },
  { grade: "good", label: "Bom", shortcut: "3" },
  { grade: "easy", label: "Fácil", shortcut: "4" },
];

function maskExample(item: VocabularyItem): string {
  const escaped = item.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const expression = new RegExp(escaped, "i");
  if (expression.test(item.example)) return item.example.replace(expression, "________");
  return `Qual item significa “${item.translation}”?`;
}

function StudyPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const fetchStates = useServerFn(getLearningStates);
  const saveSession = useServerFn(saveStudySession);
  const fetchMap = useServerFn(getFamiliarity);
  const mapQuery = useQuery({
    queryKey: ["familiarity", user?.id],
    queryFn: () => fetchMap(),
    enabled: Boolean(user),
  });
  const statesQuery = useQuery({
    queryKey: ["learning-states", user?.id],
    queryFn: () => fetchStates(),
    enabled: Boolean(user),
  });
  const [mode, setMode] = useState<StudyMode>("mixed");
  const [count, setCount] = useState(10);
  const [phase, setPhase] = useState<Phase>("config");
  const [queue, setQueue] = useState<VocabularyItem[]>([]);
  const [cursor, setCursor] = useState(0);
  const [plannedCount, setPlannedCount] = useState(0);
  const [answers, setAnswers] = useState<StudyAnswer[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState<StudyAnswer | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState("");
  const [startedAtMs, setStartedAtMs] = useState(0);

  const saveMutation = useMutation({
    mutationFn: saveSession,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["learning-states", user?.id] });
    },
  });

  const states = useMemo(() => {
    const mapped: Record<string, ReviewState> = {};
    for (const row of statesQuery.data ?? []) {
      mapped[row.item_id] = {
        repetitions: row.repetitions,
        easeFactor: row.ease_factor,
        intervalDays: row.interval_days,
        lapses: row.lapses,
        dueAt: row.due_at,
        lastGrade: row.last_grade as ReviewState["lastGrade"],
        lastReviewedAt: row.last_reviewed_at,
      };
    }
    return mapped;
  }, [statesQuery.data]);

  const pool = useMemo(
    () =>
      vocabulary.filter((item) => {
        const categoryMatches = search.category === "all" || item.category === search.category;
        const kindMatches = search.kind === "all" || item.kind === search.kind;
        return categoryMatches && kindMatches;
      }),
    [search.category, search.kind],
  );

  const effectiveStates = effectiveReviewStates(states, mapQuery.data ?? []);
  const classifiedIds = new Set((mapQuery.data ?? []).map((record) => record.item_id));
  const eligible = buildStudyQueue(pool, effectiveStates, count, new Date(), classifiedIds);
  const isPreparing = authLoading || Boolean(user && (statesQuery.isPending || mapQuery.isPending));
  const hasLoadError = Boolean(user && (statesQuery.isError || mapQuery.isError));

  const current = queue[cursor];
  const complete = phase !== "config" && cursor >= queue.length;
  const isReinforcement = cursor >= plannedCount;
  const exerciseMode: Exclude<StudyMode, "mixed"> =
    mode === "mixed" ? (cursor % 2 === 0 ? "flashcards" : "quiz") : mode;
  const initialAnswers = answers.filter((answer) => !answer.isReinforcement);
  const wrongItems = [
    ...new Set(initialAnswers.filter((answer) => !answer.correct).map((answer) => answer.itemId)),
  ]
    .map((itemId) => vocabulary.find((item) => item.id === itemId))
    .filter((item): item is VocabularyItem => Boolean(item));
  const accuracy = calculateAccuracy(answers);
  const elapsedSeconds = startedAtMs
    ? Math.max(1, Math.round((Date.now() - startedAtMs) / 1000))
    : 0;

  function startSession(items?: VocabularyItem[]) {
    const selected =
      items ?? buildStudyQueue(pool, effectiveStates, count, new Date(), classifiedIds);
    if (selected.length === 0) return;
    const now = new Date();
    setQueue(selected);
    setPlannedCount(selected.length);
    setCursor(0);
    setAnswers([]);
    setRevealed(false);
    setCurrentAnswer(null);
    setSelectedOption(null);
    setStartedAt(now.toISOString());
    setStartedAtMs(now.getTime());
    setPhase("study");
    saveMutation.reset();
  }

  const registerAnswer = useCallback(
    (grade: Grade, correct: boolean) => {
      if (!current || currentAnswer) return;
      const answer: StudyAnswer = { itemId: current.id, grade, correct, isReinforcement };
      setAnswers((previous) => [...previous, answer]);
      setCurrentAnswer(answer);
      if (shouldReinforce(answer)) setQueue((previous) => [...previous, current]);
    },
    [current, currentAnswer, isReinforcement],
  );

  const advance = useCallback(() => {
    setCursor((value) => value + 1);
    setRevealed(false);
    setCurrentAnswer(null);
    setSelectedOption(null);
  }, []);

  const gradeFlashcard = useCallback(
    (grade: Grade) => {
      registerAnswer(grade, grade !== "again");
      advance();
    },
    [registerAnswer, advance],
  );

  function selectQuizOption(optionId: string) {
    if (!current || currentAnswer) return;
    const correct = optionId === current.id;
    setSelectedOption(optionId);
    registerAnswer(correct ? "good" : "again", correct);
  }

  function changeFilter(value: string) {
    void navigate({ search: (previous) => ({ ...previous, category: value }) });
  }

  useEffect(() => {
    if (phase !== "study" || !current || !revealed || exerciseMode !== "flashcards") return;
    function handleShortcut(event: KeyboardEvent) {
      const grade = gradeLabels[Number(event.key) - 1]?.grade;
      if (!grade) return;
      event.preventDefault();
      gradeFlashcard(grade);
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [phase, current, revealed, exerciseMode, cursor, currentAnswer, gradeFlashcard]);

  if (complete) {
    return (
      <AppShell>
        <section className="container-shell py-12 md:py-20">
          <div className="mx-auto max-w-5xl">
            <div className="text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-accent">
                <Check className="size-6 text-accent-foreground" />
              </span>
              <span className="eyebrow mt-6 block text-muted-foreground">
                Sessão encerrada · arquivo atualizado na tela
              </span>
              <h1 className="mt-4 font-display text-6xl md:text-7xl">Argumento concluído.</h1>
              <p className="mx-auto mt-4 max-w-xl leading-7 text-muted-foreground">
                Você recuperou {plannedCount} {plannedCount === 1 ? "item" : "itens"}. O que errou
                voltou para reforço sem inflar sua precisão inicial.
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {[
                { icon: Target, label: "Precisão inicial", value: `${accuracy}%` },
                {
                  icon: RefreshCw,
                  label: "Reforços",
                  value: answers.filter((answer) => answer.isReinforcement).length,
                },
                {
                  icon: Clock3,
                  label: "Tempo",
                  value: `${Math.max(1, Math.round(elapsedSeconds / 60))} min`,
                },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border bg-card p-6 text-center">
                  <stat.icon className="mx-auto size-5 text-chart-4" />
                  <p className="mt-4 font-display text-5xl">{stat.value}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.8fr]">
              <article className="rounded-2xl border bg-card p-6 md:p-8">
                <h2 className="font-display text-3xl">Itens para observar</h2>
                {wrongItems.length ? (
                  <div className="mt-5 divide-y">
                    {wrongItems.map((item) => (
                      <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-4">
                        <div className="min-w-0">
                          <p lang="en-US" className="truncate font-medium">
                            {item.term}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">{item.translation}</p>
                        </div>
                        <SpeechButton text={item.term} label="Ouvir" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl bg-success/10 p-5 text-success">
                    <p className="font-semibold">Nenhum erro na rodada inicial.</p>
                    <p className="mt-1 text-sm">
                      Continue honesto nas avaliações para o intervalo refletir sua memória real.
                    </p>
                  </div>
                )}
              </article>
              <article className="rounded-2xl bg-primary p-6 text-primary-foreground md:p-8">
                <span className="eyebrow text-accent">Continuidade</span>
                <h2 className="mt-3 font-display text-3xl">Guarde este capítulo.</h2>
                {user ? (
                  <>
                    <p className="mt-4 text-sm leading-6 text-primary-foreground/65">
                      Salve as respostas para atualizar seus intervalos, seu painel e a fila da
                      próxima sessão.
                    </p>
                    {saveMutation.isSuccess ? (
                      <div
                        role="status"
                        className="mt-6 rounded-xl bg-accent/15 p-4 text-sm text-accent"
                      >
                        <CheckCircle2 className="mb-2 size-5" />
                        Progresso salvo na sua conta.
                      </div>
                    ) : (
                      <Button
                        type="button"
                        onClick={() =>
                          saveMutation.mutate({
                            data: { startedAt, durationSeconds: elapsedSeconds, mode, answers },
                          })
                        }
                        disabled={saveMutation.isPending}
                        className="mt-6 w-full rounded-full bg-accent font-bold text-accent-foreground hover:bg-accent/90"
                      >
                        {saveMutation.isPending ? <LoaderCircle className="animate-spin" /> : null}
                        {saveMutation.isPending ? "Salvando…" : "Salvar no meu histórico"}
                      </Button>
                    )}
                    {saveMutation.isError ? (
                      <p role="alert" className="mt-3 text-sm text-[#fecaca]">
                        Não foi possível salvar. Suas respostas continuam nesta tela; tente
                        novamente.
                      </p>
                    ) : null}
                  </>
                ) : (
                  <>
                    <p className="mt-4 text-sm leading-6 text-primary-foreground/65">
                      Esta sessão foi concluída sem conta. Entre para guardar as próximas respostas
                      e receber revisões devidas.
                    </p>
                    <Button
                      asChild
                      className="mt-6 w-full rounded-full bg-accent font-bold text-accent-foreground hover:bg-accent/90"
                    >
                      <Link to="/entrar">
                        Entrar para salvar <ArrowRight />
                      </Link>
                    </Button>
                  </>
                )}
              </article>
            </div>

            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              {wrongItems.length ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => startSession(wrongItems)}
                  className="rounded-full"
                >
                  <RotateCcw />
                  Revisar apenas os erros
                </Button>
              ) : null}
              <Button
                type="button"
                size="lg"
                onClick={() => {
                  setPhase("config");
                  saveMutation.reset();
                }}
                className="rounded-full"
              >
                Nova sessão <ArrowRight />
              </Button>
              <Button asChild variant="ghost" size="lg">
                <Link to="/biblioteca">Voltar à biblioteca</Link>
              </Button>
            </div>
          </div>
        </section>
      </AppShell>
    );
  }

  if (phase === "study" && current) {
    const progress = Math.round((cursor / queue.length) * 100);
    const quiz = exerciseMode === "quiz" ? createQuizQuestion(current, vocabulary) : null;
    return (
      <AppShell>
        <section className="container-shell py-8 md:py-12">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-center justify-between gap-4">
              <Button type="button" variant="ghost" size="sm" onClick={() => setPhase("config")}>
                <ArrowLeft />
                Sair da sessão
              </Button>
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {isReinforcement ? "Reforço final" : `Item ${cursor + 1} de ${plannedCount}`}
              </span>
            </div>
            <div className="mt-5 flex items-center gap-4">
              <Progress
                value={progress}
                className="h-1.5 flex-1 bg-secondary [&>div]:bg-chart-4"
                aria-label={`${progress}% da sessão concluída`}
              />
              <span className="w-10 text-right text-xs font-semibold text-muted-foreground">
                {progress}%
              </span>
            </div>

            <div aria-live="polite" className="sr-only">
              {isReinforcement ? "Reforço" : "Novo item"}: {current.term}
            </div>
            <article className="mt-8 overflow-hidden rounded-[24px] border bg-card shadow-[0_25px_80px_-55px_oklch(0.2_0.04_253)]">
              <div className="flex items-center justify-between border-b px-6 py-4 md:px-9">
                <span className="eyebrow text-muted-foreground">
                  {categoryMap[current.category].code} · {categoryMap[current.category].shortName}
                </span>
                <div className="flex gap-2">
                  <span className="rounded-full bg-secondary px-3 py-1 text-[10px] font-bold uppercase tracking-wider">
                    {current.level}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider",
                      current.register === "ofensivo"
                        ? "bg-destructive/10 text-destructive"
                        : "bg-secondary text-muted-foreground",
                    )}
                  >
                    {current.register}
                  </span>
                </div>
              </div>

              {exerciseMode === "flashcards" ? (
                <div className="p-6 md:p-10">
                  <div className="py-8 text-center md:py-12">
                    <span className="eyebrow text-muted-foreground">Recupere o significado</span>
                    <h1
                      lang="en-US"
                      className="mx-auto mt-5 max-w-3xl font-display text-[clamp(3rem,7vw,5.8rem)] leading-[0.95] text-balance"
                    >
                      {current.term}
                    </h1>
                    <SpeechButton text={current.term} label="Ouvir pronúncia" className="mt-5" />
                  </div>
                  {!revealed ? (
                    <div className="text-center">
                      <Button
                        type="button"
                        size="lg"
                        onClick={() => setRevealed(true)}
                        className="h-13 rounded-full px-8"
                      >
                        <Eye />
                        Revelar resposta
                      </Button>
                      <p className="mt-4 text-xs text-muted-foreground">
                        Tente dizer o significado antes de revelar.
                      </p>
                    </div>
                  ) : (
                    <div className="border-t pt-7">
                      <p className="text-center font-display text-3xl">{current.translation}</p>
                      <div className="mt-6 rounded-2xl bg-secondary/70 p-5 md:p-6">
                        <p lang="en-US" className="font-medium leading-7">
                          {current.example}
                        </p>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {current.examplePt}
                        </p>
                        <SpeechButton
                          text={current.example}
                          label="Ouvir exemplo"
                          className="mt-2 -ml-3"
                        />
                      </div>
                      <p className="mt-5 text-sm leading-6 text-muted-foreground">
                        <strong className="text-foreground">Como usar. </strong>
                        {current.usage}
                      </p>
                      <div className="mt-7">
                        <p className="mb-3 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Quão bem você lembrou?
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {gradeLabels.map((item) => (
                            <Button
                              key={item.grade}
                              type="button"
                              variant={item.grade === "again" ? "outline" : "secondary"}
                              onClick={() => gradeFlashcard(item.grade)}
                              className={cn(
                                "h-14 flex-col gap-0.5",
                                item.grade === "good" &&
                                  "bg-accent text-accent-foreground hover:bg-accent/90",
                              )}
                            >
                              <span>{item.label}</span>
                              <span className="text-[10px] opacity-60">tecla {item.shortcut}</span>
                            </Button>
                          ))}
                        </div>
                        <p className="mt-4 text-center text-xs text-muted-foreground">
                          {nextReviewLabel("good")}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : quiz ? (
                <div className="p-6 md:p-10">
                  <span className="eyebrow text-muted-foreground">Escolha em contexto</span>
                  <h1 lang="en-US" className="mt-5 font-display text-3xl leading-tight md:text-4xl">
                    {maskExample(current)}
                  </h1>
                  <div className="mt-7 grid gap-3">
                    {quiz.options.map((option, index) => {
                      const isCorrect = option.id === current.id;
                      const isSelected = option.id === selectedOption;
                      return (
                        <Button
                          key={option.id}
                          type="button"
                          variant="outline"
                          disabled={Boolean(currentAnswer)}
                          onClick={() => selectQuizOption(option.id)}
                          className={cn(
                            "h-auto min-h-16 w-full justify-start whitespace-normal rounded-xl px-5 py-4 text-left",
                            currentAnswer &&
                              isCorrect &&
                              "border-success bg-success/10 text-success hover:bg-success/10",
                            currentAnswer &&
                              isSelected &&
                              !isCorrect &&
                              "border-destructive bg-destructive/10 text-destructive hover:bg-destructive/10",
                          )}
                        >
                          <span className="mr-2 grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold">
                            {String.fromCharCode(65 + index)}
                          </span>
                          <span lang="en-US" className="min-w-0 font-medium">
                            {option.term}
                          </span>
                          {currentAnswer && isCorrect ? <CheckCircle2 className="ml-auto" /> : null}
                          {currentAnswer && isSelected && !isCorrect ? (
                            <XCircle className="ml-auto" />
                          ) : null}
                        </Button>
                      );
                    })}
                  </div>
                  {currentAnswer ? (
                    <div className="mt-6 border-t pt-6" role="status">
                      <div className="flex items-start gap-3">
                        {currentAnswer.correct ? (
                          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                        ) : (
                          <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
                        )}
                        <div>
                          <p className="font-semibold">
                            {currentAnswer.correct
                              ? "Boa recuperação."
                              : "A resposta correta está destacada."}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            <span lang="en-US" className="font-medium text-foreground">
                              {current.term}
                            </span>{" "}
                            · {current.translation}
                          </p>
                        </div>
                      </div>
                      <p className="mt-4 rounded-xl bg-secondary p-4 text-sm leading-6 text-muted-foreground">
                        {current.usage}
                      </p>
                      <div className="mt-5 flex items-center justify-between gap-3">
                        <SpeechButton text={current.term} label="Ouvir resposta" />
                        <Button type="button" onClick={advance} className="rounded-full">
                          {cursor + 1 >= queue.length ? "Ver resultado" : "Próximo item"}
                          <ArrowRight />
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </article>
            <p className="mt-5 text-center text-xs text-muted-foreground">
              {isReinforcement
                ? "Este é um reforço do erro anterior. Ele não altera o denominador da precisão inicial."
                : exerciseMode === "quiz"
                  ? "Uma escolha por questão. O feedback aparece antes de avançar."
                  : "Avalie com honestidade: o intervalo depende da sua resposta."}
            </p>
          </div>
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="border-b bg-primary text-primary-foreground">
        <div className="container-shell py-14 md:py-20">
          <span className="eyebrow text-accent">Sala de prática · recuperação ativa</span>
          <h1 className="mt-5 font-display text-6xl leading-none md:text-8xl">
            Sua próxima sessão.
          </h1>
          <p className="mt-5 max-w-2xl leading-7 text-primary-foreground/65">
            Escolha o formato. O Verdict monta a fila, reforça os erros e mostra o que aconteceu ao
            final.
          </p>
        </div>
      </section>
      <section className="container-shell py-12 md:py-16">
        <div className="mx-auto max-w-5xl">
          <MapInvitation />
          {pool.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-card p-12 text-center">
              <h2 className="font-display text-4xl">Nenhum item nesta seleção.</h2>
              <Button
                type="button"
                className="mt-6"
                onClick={() => void navigate({ search: { category: "all", kind: "all" } })}
              >
                Limpar seleção
              </Button>
            </div>
          ) : (
            <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
              <div className="rounded-[24px] border bg-card p-6 md:p-9">
                <div className="flex items-center gap-3">
                  <Layers3 className="size-5 text-chart-4" />
                  <h2 className="font-display text-3xl">Como você quer praticar?</h2>
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      value: "mixed" as const,
                      icon: Shuffle,
                      title: "Misto",
                      text: "Cartões e questões alternados.",
                    },
                    {
                      value: "flashcards" as const,
                      icon: Brain,
                      title: "Cartões",
                      text: "Recupere e avalie a memória.",
                    },
                    {
                      value: "quiz" as const,
                      icon: Target,
                      title: "Questões",
                      text: "Escolha a forma em contexto.",
                    },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setMode(option.value)}
                      aria-pressed={mode === option.value}
                      className={cn(
                        "rounded-xl border p-5 text-left transition-all focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                        mode === option.value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-background hover:border-primary/40",
                      )}
                    >
                      <option.icon
                        className={cn(
                          "size-5",
                          mode === option.value ? "text-accent" : "text-chart-4",
                        )}
                      />
                      <span className="mt-5 block font-semibold">{option.title}</span>
                      <span
                        className={cn(
                          "mt-1 block text-xs leading-5",
                          mode === option.value
                            ? "text-primary-foreground/60"
                            : "text-muted-foreground",
                        )}
                      >
                        {option.text}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-8 border-t pt-7">
                  <label className="text-sm font-semibold">Quantidade de itens</label>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {[5, 10, 20].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setCount(size)}
                        aria-pressed={count === size}
                        className={cn(
                          "rounded-lg border py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                          count === size ? "border-primary bg-secondary" : "text-muted-foreground",
                        )}
                      >
                        {size} itens
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-8 border-t pt-7">
                  <label htmlFor="study-category" className="text-sm font-semibold">
                    Categoria da sessão
                  </label>
                  <select
                    id="study-category"
                    value={search.category}
                    onChange={(event) => changeFilter(event.target.value)}
                    className="mt-3 h-11 w-full rounded-md border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <option value="all">Todas as categorias</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  type="button"
                  size="lg"
                  onClick={() => startSession()}
                  disabled={isPreparing || hasLoadError || eligible.length === 0}
                  className="mt-8 h-14 w-full rounded-full text-base font-bold"
                >
                  {isPreparing ? <LoaderCircle className="animate-spin" /> : null}
                  {isPreparing ? "Carregando revisões…" : "Iniciar sessão"}
                  <ArrowRight />
                </Button>
                {hasLoadError && (
                  <div role="alert" className="mt-4 text-sm text-destructive">
                    Não foi possível carregar suas revisões e seu mapa.{" "}
                    <Button
                      variant="ghost"
                      onClick={() => {
                        void statesQuery.refetch();
                        void mapQuery.refetch();
                      }}
                    >
                      Tentar novamente
                    </Button>
                  </div>
                )}
                {!isPreparing && !hasLoadError && eligible.length === 0 && (
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    Seu mapa não indica itens para praticar agora nesta seleção. Você pode ajustar
                    classificações no mapa ou escolher outra categoria.
                  </p>
                )}
                {!isPreparing &&
                  !hasLoadError &&
                  eligible.length > 0 &&
                  eligible.length < count && (
                    <p className="mt-4 text-sm text-muted-foreground">
                      A sessão terá {eligible.length} itens. Os conhecidos ainda não devidos ficam
                      fora da prática imediata.
                    </p>
                  )}
              </div>
              <aside className="space-y-5">
                <div className="rounded-2xl bg-primary p-6 text-primary-foreground">
                  <span className="eyebrow text-accent">Dossiê da sessão</span>
                  <p className="mt-5 font-display text-5xl">{pool.length}</p>
                  <p className="text-sm text-primary-foreground/60">itens disponíveis</p>
                  <div className="mt-6 border-t border-primary-foreground/15 pt-5 text-sm">
                    <p className="text-primary-foreground/50">Categoria</p>
                    <p className="mt-1 font-medium">
                      {search.category === "all"
                        ? "Currículo completo"
                        : (categoryMap[search.category as CategoryId]?.shortName ??
                          "Currículo completo")}
                    </p>
                    <p className="mt-4 text-primary-foreground/50">Tipo</p>
                    <p className="mt-1 font-medium">
                      {search.kind === "all"
                        ? "Palavras, termos e expressões"
                        : search.kind === "word"
                          ? "Palavras"
                          : search.kind === "term"
                            ? "Termos"
                            : "Expressões"}
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border bg-card p-6">
                  <h3 className="font-semibold">O que acontece na prática</h3>
                  <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
                    {[
                      "Itens devidos entram primeiro quando você está conectado.",
                      "Um erro volta uma vez ao final para reforço.",
                      "A precisão considera só a primeira tentativa.",
                      "Você decide quando salvar o resultado.",
                    ].map((text) => (
                      <li key={text} className="flex gap-2">
                        <Check className="mt-1 size-4 shrink-0 text-chart-4" />
                        {text}
                      </li>
                    ))}
                  </ul>
                </div>
                {!user ? (
                  <p className="px-2 text-center text-xs leading-5 text-muted-foreground">
                    Sem conta, a sessão funciona normalmente, mas o histórico não fica salvo.{" "}
                    <Link
                      to="/entrar"
                      className="font-semibold text-foreground underline underline-offset-4"
                    >
                      Entrar
                    </Link>
                  </p>
                ) : null}
              </aside>
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}
