import { createFileRoute, Link } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { ArrowRight, BookOpen, Search, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { VocabularyCard } from "@/components/vocabulary-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  categories,
  categoryMap,
  type CategoryId,
  type ItemKind,
  type Level,
  type Register,
} from "@/data/types";
import { searchVocabulary, vocabulary } from "@/data/vocabulary";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  category: fallback(z.string(), "all").default("all"),
  kind: fallback(z.string(), "all").default("all"),
  level: fallback(z.string(), "all").default("all"),
  register: fallback(z.string(), "all").default("all"),
  sort: fallback(z.string(), "source").default("source"),
});

export const Route = createFileRoute("/biblioteca")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Biblioteca de vocabulário — Verdict English" },
      {
        name: "description",
        content:
          "Pesquise 300 palavras, termos jurídicos e expressões corporativas com tradução, exemplos, pronúncia e orientação de uso.",
      },
      { property: "og:title", content: "Biblioteca de vocabulário — Verdict English" },
      {
        property: "og:description",
        content: "Explore o currículo completo por categoria, nível, tipo e registro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LibraryPage,
});

const kinds: { value: ItemKind; label: string }[] = [
  { value: "word", label: "Palavras" },
  { value: "expression", label: "Expressões" },
  { value: "term", label: "Termos" },
];
const levels: Level[] = ["A2", "B1", "B2", "C1"];
const registers: Register[] = ["neutro", "formal", "informal", "ofensivo"];

function LibraryPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [visibleCount, setVisibleCount] = useState(24);

  const filtered = useMemo(() => {
    let result = searchVocabulary(vocabulary, search.q);
    if (categoryMap[search.category as CategoryId])
      result = result.filter((item) => item.category === search.category);
    if (kinds.some((kind) => kind.value === search.kind))
      result = result.filter((item) => item.kind === search.kind);
    if (levels.includes(search.level as Level))
      result = result.filter((item) => item.level === search.level);
    if (registers.includes(search.register as Register))
      result = result.filter((item) => item.register === search.register);
    return [...result].sort((a, b) =>
      search.sort === "alpha"
        ? a.term.localeCompare(b.term, "en")
        : a.kind === b.kind
          ? a.sourceOrder - b.sourceOrder
          : a.kind === "word"
            ? -1
            : 1,
    );
  }, [search]);

  const hasFilters =
    Boolean(search.q) ||
    search.category !== "all" ||
    search.kind !== "all" ||
    search.level !== "all" ||
    search.register !== "all" ||
    search.sort !== "source";

  function update(key: "q" | "category" | "kind" | "level" | "register" | "sort", value: string) {
    setVisibleCount(24);
    void navigate({ search: (previous) => ({ ...previous, [key]: value }), replace: key === "q" });
  }

  function clearFilters() {
    setVisibleCount(24);
    void navigate({
      search: {
        q: "",
        category: "all",
        kind: "all",
        level: "all",
        register: "all",
        sort: "source",
      },
    });
  }

  const studySearch = {
    category: categoryMap[search.category as CategoryId] ? search.category : "all",
    kind: kinds.some((kind) => kind.value === search.kind) ? search.kind : "all",
  };

  return (
    <AppShell>
      <section className="border-b bg-primary text-primary-foreground">
        <div className="container-shell grid gap-8 py-14 md:grid-cols-[1fr_auto] md:items-end md:py-20">
          <div>
            <span className="eyebrow text-accent">Arquivo completo · 300 entradas</span>
            <h1 className="mt-5 font-display text-6xl leading-none md:text-8xl">A biblioteca.</h1>
            <p className="mt-5 max-w-2xl leading-7 text-primary-foreground/65">
              Pesquise uma palavra, encontre o sentido real e ouça o item em contexto. Cada entrada
              é uma peça do seu repertório.
            </p>
          </div>
          <Button
            asChild
            size="lg"
            className="h-13 w-fit rounded-full bg-accent px-6 font-bold text-accent-foreground hover:bg-accent/90"
          >
            <Link to="/estudo" search={studySearch}>
              Estudar esta seleção <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>

      <section className="container-shell py-10 md:py-14">
        <div className="rounded-2xl border bg-card p-4 shadow-[0_16px_60px_-45px_oklch(0.2_0.04_253)] md:p-5">
          <div className="grid gap-3 lg:grid-cols-[minmax(240px,1.5fr)_repeat(4,minmax(130px,0.7fr))]">
            <div className="relative">
              <label htmlFor="library-search" className="sr-only">
                Buscar em inglês ou português
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="library-search"
                value={search.q}
                onChange={(event) => update("q", event.target.value)}
                placeholder="Buscar: leverage, acordo, blefe…"
                className="h-11 bg-background pl-10"
              />
            </div>
            <Select value={search.category} onValueChange={(value) => update("category", value)}>
              <SelectTrigger aria-label="Filtrar por categoria" className="h-11 bg-background">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.shortName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={search.kind} onValueChange={(value) => update("kind", value)}>
              <SelectTrigger aria-label="Filtrar por tipo" className="h-11 bg-background">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                {kinds.map((kind) => (
                  <SelectItem key={kind.value} value={kind.value}>
                    {kind.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={search.level} onValueChange={(value) => update("level", value)}>
              <SelectTrigger aria-label="Filtrar por nível" className="h-11 bg-background">
                <SelectValue placeholder="Nível" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os níveis</SelectItem>
                {levels.map((level) => (
                  <SelectItem key={level} value={level}>
                    {level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={search.register} onValueChange={(value) => update("register", value)}>
              <SelectTrigger aria-label="Filtrar por registro" className="h-11 bg-background">
                <SelectValue placeholder="Registro" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os registros</SelectItem>
                {registers.map((register) => (
                  <SelectItem key={register} value={register}>
                    {register}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <SlidersHorizontal className="size-4" />
              <span>
                <strong className="text-foreground">{filtered.length}</strong>{" "}
                {filtered.length === 1 ? "item encontrado" : "itens encontrados"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor="library-sort" className="text-xs font-medium text-muted-foreground">
                Ordenar
              </label>
              <select
                id="library-sort"
                value={search.sort}
                onChange={(event) => update("sort", event.target.value)}
                className="rounded-md border bg-background px-2 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <option value="source">Ordem do dossiê</option>
                <option value="alpha">A–Z</option>
              </select>
              {hasFilters ? (
                <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                  <X />
                  Limpar
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {filtered.length > 0 ? (
          <>
            <div className="mt-8 grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.slice(0, visibleCount).map((item) => (
                <VocabularyCard key={item.id} item={item} />
              ))}
            </div>
            {visibleCount < filtered.length ? (
              <div className="mt-10 text-center">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setVisibleCount((count) => count + 24)}
                  className="rounded-full px-7"
                >
                  Mostrar mais 24 <ArrowRight />
                </Button>
                <p className="mt-3 text-xs text-muted-foreground">
                  Exibindo {Math.min(visibleCount, filtered.length)} de {filtered.length}
                </p>
              </div>
            ) : null}
          </>
        ) : (
          <div className="my-16 rounded-2xl border border-dashed bg-card px-6 py-20 text-center">
            <BookOpen className="mx-auto size-8 text-muted-foreground" />
            <h2 className="mt-5 font-display text-4xl">Nenhuma pista encontrada.</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              Tente uma palavra mais curta ou remova alguns filtros para reabrir o dossiê.
            </p>
            <Button type="button" onClick={clearFilters} className="mt-6 rounded-full">
              Limpar todos os filtros
            </Button>
          </div>
        )}
      </section>
    </AppShell>
  );
}
