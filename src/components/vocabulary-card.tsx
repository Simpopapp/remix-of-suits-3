import { useState } from "react";
import { ChevronDown, Quote } from "lucide-react";
import type { VocabularyItem } from "@/data/types";
import { categoryMap, kindLabels, levelLabels } from "@/data/types";
import { SpeechButton } from "./speech-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const registerStyles: Record<VocabularyItem["register"], string> = {
  neutro: "bg-secondary text-secondary-foreground",
  formal: "bg-primary/5 text-primary",
  informal: "bg-chart-3/10 text-chart-3",
  ofensivo: "bg-destructive/10 text-destructive",
};

export function VocabularyCard({ item }: { item: VocabularyItem }) {
  const [expanded, setExpanded] = useState(false);
  const category = categoryMap[item.category];
  const detailsId = `details-${item.id}`;

  return (
    <article className="group flex flex-col rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_18px_50px_-30px_oklch(0.2_0.04_253_/_45%)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          <span>
            {category.code} · {kindLabels[item.kind]}
          </span>
          <span className={cn("rounded-full px-2 py-1", registerStyles[item.register])}>
            {item.register}
          </span>
        </div>
        <span className="shrink-0 text-xs font-semibold text-muted-foreground">{item.level}</span>
      </div>
      <h3 lang="en-US" className="mt-5 font-display text-[32px] leading-[1.03] text-foreground">
        {item.term}
      </h3>
      <p className="mt-3 min-h-12 text-[15px] font-medium leading-6 text-muted-foreground">
        {item.translation}
      </p>
      <div className="mt-5 flex items-center justify-between border-t pt-3">
        <SpeechButton text={item.term} label="Ouvir" className="-ml-3" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={detailsId}
          className="gap-1.5"
        >
          {expanded ? "Ocultar" : "Em contexto"}
          <ChevronDown className={cn("transition-transform", expanded && "rotate-180")} />
        </Button>
      </div>
      {expanded ? (
        <div id={detailsId} className="mt-3 border-t pt-5">
          <div className="rounded-xl bg-secondary/70 p-4">
            <Quote className="size-4 text-muted-foreground" aria-hidden="true" />
            <p lang="en-US" className="mt-3 font-medium leading-6">
              {item.example}
            </p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.examplePt}</p>
            <SpeechButton text={item.example} label="Ouvir exemplo" className="mt-2 -ml-3" />
          </div>
          <div className="mt-4 text-sm leading-6">
            <span className="font-semibold">Como usar. </span>
            <span className="text-muted-foreground">{item.usage}</span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {levelLabels[item.level]} · {category.name}
          </p>
        </div>
      ) : null}
    </article>
  );
}
