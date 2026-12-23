import { expressions } from "./expressions";
import { words } from "./words";
import type { VocabularyItem } from "./types";

export const vocabulary: VocabularyItem[] = [...words, ...expressions];

export const vocabularyById = new Map(vocabulary.map((item) => [item.id, item]));

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}

export function searchVocabulary(items: VocabularyItem[], query: string): VocabularyItem[] {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return items;

  return items.filter((item) => {
    const aliases = item.term.split("/").join(" ");
    const haystack = normalizeText(
      [item.term, aliases, item.translation, item.example, item.usage].join(" "),
    );
    return normalizedQuery.split(/\s+/).every((word) => haystack.includes(word));
  });
}

export function getItem(itemId: string): VocabularyItem | undefined {
  return vocabularyById.get(itemId);
}
