import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Brain,
  CalendarClock,
  Check,
  Ear,
  MessageSquareText,
  Shuffle,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/metodo")({
  head: () => ({
    meta: [
      { title: "O método — Verdict English" },
      {
        name: "description",
        content:
          "Entenda como contexto, recuperação ativa, repetição espaçada e intercalação trabalham juntas no Verdict English.",
      },
      { property: "og:title", content: "O método — Verdict English" },
      {
        property: "og:description",
        content: "Uma rotina de estudo baseada em recuperar, aplicar e revisar no momento certo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MethodPage,
});

const principles = [
  {
    icon: Brain,
    number: "01",
    title: "Recuperação ativa",
    subtitle: "Lembrar antes de olhar.",
    text: "Reler cria familiaridade, mas nem sempre cria acesso à memória. No Verdict, você tenta recuperar o significado antes de revelar a resposta. Esse pequeno esforço é o treino.",
  },
  {
    icon: CalendarClock,
    number: "02",
    title: "Repetição espaçada",
    subtitle: "Rever antes de esquecer.",
    text: "Cada avaliação ajusta o intervalo do item. ‘De novo’ encurta a revisão; ‘bom’ e ‘fácil’ aumentam o espaço gradualmente. Você investe tempo onde a memória precisa.",
  },
  {
    icon: Shuffle,
    number: "03",
    title: "Prática intercalada",
    subtitle: "Trocar para aprender a escolher.",
    text: "Palavras, termos e situações diferentes aparecem juntos. A alternância ajuda você a distinguir usos próximos em vez de responder no piloto automático.",
  },
  {
    icon: MessageSquareText,
    number: "04",
    title: "Contexto e produção",
    subtitle: "Entender para conseguir usar.",
    text: "Exemplos originais mostram a expressão funcionando. Depois de estudar, crie uma frase sobre seu trabalho: produzir é o passo que transforma reconhecimento em repertório.",
  },
];

export function MethodPage() {
  return (
    <AppShell>
      <section className="border-b bg-primary text-primary-foreground">
        <div className="container-shell py-20 md:py-28">
          <span className="eyebrow text-accent">Notas de método · 04 princípios</span>
          <h1 className="mt-7 max-w-4xl font-display text-6xl leading-[0.9] md:text-8xl">
            Não estude mais.
            <br />
            <span className="italic text-accent">Estude melhor.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg leading-8 text-primary-foreground/65">
            O Verdict organiza cada sessão em torno de uma pergunta simples: o que ajuda você a
            recuperar esse inglês quando ninguém mostrar a resposta?
          </p>
        </div>
      </section>

      <section className="container-shell py-20 md:py-28">
        <div className="grid gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-2">
          {principles.map((principle) => (
            <article key={principle.number} className="bg-card p-7 sm:p-10">
              <div className="flex items-center justify-between">
                <span className="font-display text-4xl text-muted-foreground/40">
                  {principle.number}
                </span>
                <span className="grid size-11 place-items-center rounded-full bg-secondary">
                  <principle.icon className="size-5" />
                </span>
              </div>
              <h2 className="mt-10 font-display text-4xl">{principle.title}</h2>
              <p className="mt-2 font-medium text-chart-4">{principle.subtitle}</p>
              <p className="mt-5 leading-7 text-muted-foreground">{principle.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y bg-secondary/55">
        <div className="container-shell grid gap-14 py-20 md:py-24 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <span className="eyebrow text-muted-foreground">Como avaliar</span>
            <h2 className="mt-4 font-display text-5xl">
              Seja honesto com
              <br />a sua memória.
            </h2>
            <p className="mt-5 leading-7 text-muted-foreground">
              A melhor resposta não é a que faz você parecer avançado. É a que descreve o quanto
              você realmente se lembrou.
            </p>
          </div>
          <div className="grid gap-3">
            {[
              [
                "De novo",
                "Não lembrei ou respondi errado.",
                "O item volta uma vez nesta sessão e entra para revisão em 1 dia.",
              ],
              [
                "Difícil",
                "Lembrei com muito esforço.",
                "O intervalo cresce pouco para consolidar a memória.",
              ],
              ["Bom", "Lembrei com segurança razoável.", "O intervalo avança de forma moderada."],
              [
                "Fácil",
                "Lembrei imediatamente, sem hesitar.",
                "O item ganha um intervalo maior, sem pular etapas demais.",
              ],
            ].map(([grade, meaning, effect], index) => (
              <div
                key={grade}
                className="grid gap-3 rounded-xl border bg-card p-5 sm:grid-cols-[100px_1fr] sm:gap-5"
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {index + 1}
                  </span>
                  <strong>{grade}</strong>
                </div>
                <div>
                  <p className="text-sm font-medium">{meaning}</p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{effect}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell py-20 md:py-28">
        <div className="mx-auto max-w-4xl text-center">
          <span className="eyebrow text-muted-foreground">Rotina sugerida</span>
          <h2 className="mt-5 font-display text-5xl md:text-6xl">
            Doze minutos. Quatro movimentos.
          </h2>
          <div className="mt-12 grid gap-5 text-left sm:grid-cols-4">
            {[
              ["3 min", "Recupere", "Responda sem consultar a tradução."],
              ["4 min", "Pratique", "Resolva questões em contexto."],
              ["3 min", "Reforce", "Encontre os erros uma segunda vez."],
              ["2 min", "Produza", "Crie uma frase com um item novo."],
            ].map(([time, title, text]) => (
              <div key={title} className="border-t-2 border-primary pt-5">
                <span className="text-xs font-bold uppercase tracking-wider text-chart-4">
                  {time}
                </span>
                <h3 className="mt-3 font-display text-3xl">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-12 flex max-w-2xl items-start gap-3 rounded-xl bg-secondary p-5 text-left text-sm leading-6 text-muted-foreground">
            <Ear className="mt-0.5 size-5 shrink-0" />
            <p>
              A pronúncia sintetizada ajuda na escuta e no ritmo, mas não avalia sua fala. Repita em
              voz alta e, quando possível, compare com falantes ou materiais de referência.
            </p>
          </div>
          <Button asChild size="lg" className="mt-10 h-14 rounded-full px-8">
            <Link to="/estudo">
              Aplicar o método agora <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </AppShell>
  );
}
