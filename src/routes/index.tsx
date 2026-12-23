import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  Clock3,
  Layers3,
  RotateCcw,
  Scale,
  Volume2,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { SpeechButton } from "@/components/speech-button";
import { Button } from "@/components/ui/button";
import { categories } from "@/data/types";
import { vocabulary } from "@/data/vocabulary";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Verdict English — Inglês que você consegue usar" },
      {
        name: "description",
        content:
          "Domine 300 palavras e expressões jurídicas e corporativas com contexto, recuperação ativa e revisão espaçada.",
      },
      { property: "og:title", content: "Verdict English — Inglês que você consegue usar" },
      {
        property: "og:description",
        content:
          "Uma sessão curta. Um vocábulo por vez. Inglês jurídico e corporativo que permanece.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

const preview = vocabulary[107] ?? vocabulary[0]!;

function HomePage() {
  return (
    <AppShell>
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="absolute inset-0 opacity-[0.07] paper-grid" aria-hidden="true" />
        <div className="container-shell relative grid min-h-[700px] gap-14 py-16 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:py-20">
          <div>
            <div className="flex items-center gap-3 text-accent">
              <span className="h-px w-10 bg-accent" />
              <span className="eyebrow">Dossiê de fluência · 001</span>
            </div>
            <h1 className="mt-8 max-w-3xl font-display text-[clamp(4rem,7.5vw,7.6rem)] leading-[0.83] tracking-[-0.035em] text-balance">
              Seu inglês.
              <br />
              <span className="italic text-accent">Sua vantagem.</span>
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-8 text-primary-foreground/70">
              Aprenda as palavras e expressões do universo jurídico e corporativo com um método
              feito para você lembrar — e usar — quando importa.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-14 rounded-full bg-accent px-7 text-base font-bold text-accent-foreground hover:bg-accent/90"
              >
                <Link to="/estudo">
                  Começar uma sessão <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-14 rounded-full border-primary-foreground/25 bg-transparent px-7 text-base text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Link to="/biblioteca">Explorar os 300 itens</Link>
              </Button>
            </div>
            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 text-xs font-medium uppercase tracking-[0.12em] text-primary-foreground/50">
              <span className="flex items-center gap-2">
                <Check className="size-4 text-accent" />
                10 min por sessão
              </span>
              <span className="flex items-center gap-2">
                <Check className="size-4 text-accent" />
                Sem cartões infinitos
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[520px] lg:ml-auto">
            <div
              className="absolute -inset-4 rotate-3 rounded-[28px] border border-primary-foreground/15"
              aria-hidden="true"
            />
            <div
              className="relative rounded-[24px] bg-card p-7 text-card-foreground shadow-[0_35px_90px_-25px_oklch(0_0_0_/_55%)] sm:p-9"
              data-testid="study-preview"
            >
              <div className="flex items-center justify-between border-b pb-5">
                <span className="eyebrow text-muted-foreground">Em negociação · 108</span>
                <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                  B2
                </span>
              </div>
              <div className="py-10 text-center sm:py-12">
                <span className="eyebrow text-muted-foreground">O que significa</span>
                <p
                  lang="en-US"
                  className="mt-4 font-display text-[clamp(3.5rem,7vw,5.5rem)] leading-none"
                >
                  {preview.term}
                </p>
                <SpeechButton text={preview.term} label="Ouvir pronúncia" className="mt-4" />
              </div>
              <div className="rounded-2xl bg-secondary/75 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.13em] text-muted-foreground">
                  Em contexto
                </p>
                <p lang="en-US" className="mt-3 font-medium leading-7">
                  “{preview.example}”
                </p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{preview.examplePt}</p>
              </div>
              <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
                <span>Recupere antes de revelar</span>
                <span className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Brain className="size-4 text-chart-4" />
                  Memória ativa
                </span>
              </div>
            </div>
            <div className="absolute -bottom-7 -left-4 hidden rotate-[-5deg] rounded-xl bg-accent px-5 py-3 text-accent-foreground shadow-lg sm:block">
              <span className="text-xs font-bold uppercase tracking-[0.14em]">
                Revisão no momento certo
              </span>
            </div>
          </div>
        </div>
        <div className="relative border-t border-primary-foreground/10">
          <div className="container-shell grid grid-cols-2 divide-x divide-primary-foreground/10 py-7 md:grid-cols-4">
            {[
              ["300", "itens curados"],
              ["10", "categorias"],
              ["4", "formas de avaliar"],
              ["1", "rotina possível"],
            ].map(([value, label]) => (
              <div key={label} className="px-4 first:pl-0 md:px-8">
                <span className="font-display text-4xl text-accent">{value}</span>
                <span className="ml-2 text-xs uppercase tracking-wider text-primary-foreground/50">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-24 md:py-32">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <span className="eyebrow text-muted-foreground">Método, não decoreba</span>
            <h2 className="mt-5 font-display text-5xl leading-[0.98] md:text-6xl">
              Memória se constrói
              <br />
              <span className="italic text-chart-4">em movimento.</span>
            </h2>
            <p className="mt-6 max-w-md leading-7 text-muted-foreground">
              Você não precisa reler a mesma lista. Precisa recuperar, aplicar e revisar no
              intervalo certo.
            </p>
            <Button asChild variant="link" className="mt-6 h-auto px-0 font-bold">
              <Link to="/metodo">
                Entenda a ciência do método <ArrowDownRight />
              </Link>
            </Button>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            {[
              {
                number: "01",
                icon: BookOpen,
                title: "Veja em contexto",
                text: "Tradução natural, exemplo original e orientação de registro para cada item.",
              },
              {
                number: "02",
                icon: Brain,
                title: "Recupere ativamente",
                text: "Tente lembrar antes de revelar. O esforço certo fortalece a memória.",
              },
              {
                number: "03",
                icon: RotateCcw,
                title: "Revise no ritmo certo",
                text: "Seu desempenho define o próximo intervalo. Erros voltam para reforço.",
              },
            ].map((item) => (
              <article
                key={item.number}
                className="flex min-h-[300px] flex-col rounded-2xl border bg-card p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-3xl text-muted-foreground/50">
                    {item.number}
                  </span>
                  <item.icon className="size-5 text-chart-4" />
                </div>
                <div className="mt-auto pt-16">
                  <h3 className="font-display text-3xl">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y bg-secondary/55">
        <div className="container-shell py-24">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="eyebrow text-muted-foreground">Seu currículo</span>
              <h2 className="mt-4 font-display text-5xl md:text-6xl">Um dossiê completo.</h2>
            </div>
            <Button asChild variant="outline" className="w-fit rounded-full bg-transparent">
              <Link to="/biblioteca">
                Abrir biblioteca <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((category) => (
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
                className="group min-h-48 bg-card p-5 transition-colors hover:bg-accent/25 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>{category.code}</span>
                  <ArrowDownRight className="size-4 transition-transform group-hover:translate-x-1 group-hover:translate-y-1" />
                </div>
                <h3 className="mt-10 font-display text-2xl leading-7">{category.shortName}</h3>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  {category.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell grid gap-12 py-24 md:py-32 lg:grid-cols-2 lg:items-center">
        <div className="relative overflow-hidden rounded-[24px] bg-primary p-8 text-primary-foreground sm:p-12">
          <Scale
            className="absolute -right-10 -top-10 size-56 text-primary-foreground/5"
            strokeWidth={1}
          />
          <span className="eyebrow text-accent">Nota de uso</span>
          <h2 className="mt-5 font-display text-5xl leading-none">
            Falar bem também é saber <span className="italic text-accent">quando não dizer.</span>
          </h2>
          <p className="mt-6 max-w-lg leading-7 text-primary-foreground/65">
            Palavrões e frases de confronto fazem parte da compreensão real da série. Aqui, cada
            item traz registro e orientação pragmática para você não cruzar a linha sem querer.
          </p>
        </div>
        <div className="lg:pl-8">
          <div className="space-y-7">
            {[
              {
                icon: Layers3,
                title: "200 palavras + 100 expressões",
                text: "Do vocabulário essencial de escritório a termos processuais avançados.",
              },
              {
                icon: Volume2,
                title: "Escuta em inglês americano",
                text: "Ouça itens e exemplos com a voz disponível no seu dispositivo.",
              },
              {
                icon: Clock3,
                title: "Progresso que trabalha por você",
                text: "Entre na sua conta para salvar sessões e receber itens devidos primeiro.",
              },
            ].map((item) => (
              <div key={item.title} className="grid grid-cols-[auto_1fr] gap-5">
                <span className="grid size-11 place-items-center rounded-xl bg-secondary">
                  <item.icon className="size-5" />
                </span>
                <div>
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
          <Button asChild size="lg" className="mt-10 h-13 rounded-full px-7">
            <Link to="/estudo">
              Fazer minha primeira revisão <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </AppShell>
  );
}
