import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flame,
  LogOut,
  Target,
  TrendingUp,
} from "lucide-react";
import { MapInvitation } from "@/components/map-invitation";
import { effectiveReviewStates } from "@/lib/familiarity";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { categories, categoryMap } from "@/data/types";
import { getItem } from "@/data/vocabulary";
import { calculateStreak, masteryLabel, type ReviewState } from "@/lib/learning";
import { getProgress } from "@/lib/progress.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/painel")({
  loader: () => getProgress(),
  pendingMs: 300,
  pendingComponent: () => (
    <div className="container-shell py-24 text-center text-muted-foreground">
      Abrindo seu arquivo de progresso…
    </div>
  ),
  errorComponent: () => (
    <div className="container-shell py-24 text-center">
      <h1 className="font-display text-4xl">Não foi possível abrir seu painel.</h1>
      <p className="mt-3 text-muted-foreground">Recarregue a página para tentar novamente.</p>
    </div>
  ),
  notFoundComponent: () => <div className="container-shell py-24">Página não encontrada.</div>,
  head: () => ({
    meta: [
      { title: "Meu progresso — Verdict English" },
      {
        name: "description",
        content: "Acompanhe revisões devidas, consistência, precisão e domínio do vocabulário.",
      },
      { property: "og:title", content: "Meu progresso — Verdict English" },
      { property: "og:description", content: "Seu histórico real de aprendizagem em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});

function dayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localDayKey(iso: string): string {
  return dayKey(new Date(iso));
}

function DashboardPage() {
  const data = Route.useLoaderData();
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const now = new Date();
  const today = dayKey(now);

  const initialEvents = data.events.filter((event) => !event.is_reinforcement);
  const accuracy = initialEvents.length
    ? Math.round(
        (initialEvents.filter((event) => event.correct).length / initialEvents.length) * 100,
      )
    : 0;
  const sessionDays = data.sessions.map((session) => localDayKey(session.completed_at));
  const streak = calculateStreak(sessionDays, today);
  const todayItems = data.sessions
    .filter((session) => localDayKey(session.completed_at) === today)
    .reduce((total, session) => total + session.planned_count, 0);
  const dailyProgress = Math.min(100, Math.round((todayItems / 10) * 100));
  const activity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() - (6 - index));
    const key = dayKey(date);
    const count = data.sessions
      .filter((session) => localDayKey(session.completed_at) === key)
      .reduce((total, session) => total + session.planned_count, 0);
    return {
      key,
      label: new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(date).replace(".", ""),
      count,
    };
  });
  const maxActivity = Math.max(1, ...activity.map((day) => day.count));
  const reviewStates: Record<string, ReviewState> = Object.fromEntries(
    data.states.map((state) => [
      state.item_id,
      {
        repetitions: state.repetitions,
        easeFactor: state.ease_factor,
        intervalDays: state.interval_days,
        lapses: state.lapses,
        dueAt: state.due_at,
        lastGrade: state.last_grade as ReviewState["lastGrade"],
        lastReviewedAt: state.last_reviewed_at,
      },
    ]),
  );
  const scheduledStates = effectiveReviewStates(reviewStates, data.familiarity);
  const due = Object.entries(scheduledStates).filter(
    ([, state]) => new Date(state.dueAt).getTime() <= now.getTime(),
  );
  const mastery = data.states.reduce(
    (acc, state) => {
      const label = masteryLabel(reviewStates[state.item_id]);
      acc[label] = (acc[label] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await router.invalidate();
    await navigate({ to: "/entrar", replace: true });
  }

  return (
    <AppShell>
      <section className="border-b bg-primary text-primary-foreground">
        <div className="container-shell flex flex-col gap-8 py-12 md:flex-row md:items-end md:justify-between md:py-16">
          <div>
            <span className="eyebrow text-accent">Arquivo pessoal · progresso real</span>
            <h1 className="mt-4 font-display text-6xl leading-none md:text-7xl">
              Seu próximo movimento.
            </h1>
            <p className="mt-4 text-primary-foreground/65">
              {data.states.length === 0 && data.familiarity.length === 0
                ? "Sua primeira sessão abre este arquivo. Dez itens são um ótimo começo."
                : `${due.length} ${due.length === 1 ? "item está" : "itens estão"} prontos para revisão.`}
            </p>
            {user?.email ? (
              <p className="mt-2 text-xs text-primary-foreground/45">
                Conta conectada: {user.email}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => void signOut()}
              className="text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <LogOut />
              Sair
            </Button>
            <Button
              asChild
              size="lg"
              className="h-12 rounded-full bg-accent px-6 font-bold text-accent-foreground hover:bg-accent/90"
            >
              <Link to="/estudo" search={{ category: "all", kind: "all" }}>
                Estudar agora <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="container-shell py-10 md:py-14">
        <MapInvitation />
        <p className="mb-6 text-sm text-muted-foreground">
          Mapa: {data.familiarity.length}/300 classificados ·{" "}
          {data.familiarity.filter((item) => item.familiarity === "known").length} já conhecidos por
          autoavaliação. Estes números não contam como estudo ou domínio comprovado.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              icon: Clock3,
              label: "Devidos hoje",
              value: due.length,
              detail: due.length ? "prioridade na próxima sessão" : "nenhuma revisão pendente",
            },
            {
              icon: Flame,
              label: "Sequência",
              value: `${streak} ${streak === 1 ? "dia" : "dias"}`,
              detail: "dias consecutivos com estudo",
            },
            {
              icon: Target,
              label: "Precisão",
              value: `${accuracy}%`,
              detail: `${initialEvents.length} primeiras respostas`,
            },
            {
              icon: BookOpenCheck,
              label: "Itens vistos",
              value: `${data.states.length}/300`,
              detail: `${data.sessions.length} ${data.sessions.length === 1 ? "sessão concluída" : "sessões concluídas"}`,
            },
          ].map((stat) => (
            <article key={stat.label} className="rounded-2xl border bg-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {stat.label}
                </span>
                <stat.icon className="size-4 text-chart-4" />
              </div>
              <p className="mt-5 font-display text-5xl">{stat.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.detail}</p>
            </article>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <article className="rounded-2xl border bg-card p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="eyebrow text-muted-foreground">Últimos 7 dias</span>
                <h2 className="mt-2 font-display text-3xl">Consistência em pauta</h2>
              </div>
              <CalendarDays className="size-5 text-muted-foreground" />
            </div>
            <div
              className="mt-10 grid h-52 grid-cols-7 items-end gap-3"
              aria-label="Itens estudados nos últimos sete dias"
            >
              {activity.map((day) => (
                <div key={day.key} className="flex h-full flex-col justify-end gap-3 text-center">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {day.count || "—"}
                  </span>
                  <div className="relative flex h-32 items-end overflow-hidden rounded-t-md bg-secondary">
                    <div
                      className="w-full rounded-t-md bg-chart-1 transition-all"
                      style={{
                        height: `${Math.max(day.count ? 8 : 0, (day.count / maxActivity) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs uppercase text-muted-foreground">{day.label}</span>
                </div>
              ))}
            </div>
            {data.sessions.length === 0 ? (
              <p className="mt-6 border-t pt-5 text-sm text-muted-foreground">
                O gráfico ganha vida quando você conclui sua primeira sessão com a conta conectada.
              </p>
            ) : null}
          </article>

          <article className="rounded-2xl bg-primary p-6 text-primary-foreground md:p-8">
            <span className="eyebrow text-accent">Meta diária</span>
            <h2 className="mt-2 font-display text-3xl">Dez itens por dia.</h2>
            <div className="mt-8 flex items-end justify-between">
              <span className="font-display text-6xl text-accent">
                {todayItems}
                <span className="text-2xl text-primary-foreground/50">/10</span>
              </span>
              <span className="text-sm text-primary-foreground/65">{dailyProgress}%</span>
            </div>
            <Progress
              value={dailyProgress}
              className="mt-4 bg-primary-foreground/15 [&>div]:bg-accent"
              aria-label={`${dailyProgress}% da meta diária`}
            />
            <p className="mt-5 text-sm leading-6 text-primary-foreground/60">
              Uma meta fixa e possível. Sessões concluídas hoje somam ao progresso; reforços não
              inflam a contagem.
            </p>
            <Button
              asChild
              variant="outline"
              className="mt-7 w-full rounded-full border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <Link to="/estudo" search={{ category: "all", kind: "all" }}>
                {todayItems >= 10 ? "Praticar um pouco mais" : "Avançar na meta"}
                <ArrowRight />
              </Link>
            </Button>
          </article>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <article className="rounded-2xl border bg-card p-6 md:p-8">
            <div className="flex items-center gap-3">
              <TrendingUp className="size-5 text-chart-4" />
              <h2 className="font-display text-3xl">Mapa de domínio</h2>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Estimativa baseada em intervalo e falhas, não em certificação externa.
            </p>
            <div className="mt-7 space-y-4">
              {["Aprendendo", "Familiar", "Dominado"].map((label) => {
                const count = mastery[label] ?? 0;
                const percent = data.states.length ? (count / data.states.length) * 100 : 0;
                return (
                  <div key={label}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span>{label}</span>
                      <strong>{count}</strong>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-chart-2"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="flex justify-between border-t pt-4 text-sm">
                <span className="text-muted-foreground">Ainda não iniciados</span>
                <strong>{300 - data.states.length}</strong>
              </div>
            </div>
          </article>

          <article className="rounded-2xl border bg-card p-6 md:p-8">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="size-5 text-chart-4" />
              <h2 className="font-display text-3xl">Próximas revisões</h2>
            </div>
            <div className="mt-5 divide-y">
              {Object.keys(scheduledStates).length === 0 ? (
                <div className="py-8 text-center">
                  <p className="font-medium">Nenhuma revisão ainda.</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Conclua uma sessão para o algoritmo montar sua fila.
                  </p>
                </div>
              ) : null}
              {Object.entries(scheduledStates)
                .sort((a, b) => a[1].dueAt.localeCompare(b[1].dueAt))
                .slice(0, 5)
                .map(([itemId, state]) => {
                  const item = getItem(itemId);
                  if (!item) return null;
                  const isDue = new Date(state.dueAt).getTime() <= now.getTime();
                  return (
                    <div
                      key={itemId}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4"
                    >
                      <div className="min-w-0">
                        <p lang="en-US" className="truncate font-medium">
                          {item.term}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {categoryMap[item.category].shortName} ·{" "}
                          {reviewStates[item.id]
                            ? masteryLabel(reviewStates[item.id])
                            : "Autoavaliação"}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${isDue ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"}`}
                      >
                        {isDue
                          ? "Agora"
                          : new Intl.DateTimeFormat("pt-BR", {
                              day: "2-digit",
                              month: "short",
                            }).format(new Date(state.dueAt))}
                      </span>
                    </div>
                  );
                })}
            </div>
          </article>
        </div>

        <div className="mt-6 rounded-2xl border bg-secondary/50 p-6 md:p-8">
          <span className="eyebrow text-muted-foreground">Cobertura do currículo</span>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((category) => {
              const count = data.states.filter(
                (state) => getItem(state.item_id)?.category === category.id,
              ).length;
              return (
                <Link
                  key={category.id}
                  to="/biblioteca"
                  search={{
                    q: "",
                    category: category.id,
                    kind: "all",
                    level: "all",
                    register: "all",
                    sort: "source",
                  }}
                  className="rounded-xl bg-card p-4 transition-colors hover:bg-accent/25"
                >
                  <span className="text-xs font-bold text-muted-foreground">{category.code}</span>
                  <p className="mt-2 font-medium">{category.shortName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{count} vistos</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
