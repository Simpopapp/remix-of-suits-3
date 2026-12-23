import type { VocabularyItem } from "@/data/types";
import { initialReviewState, type ReviewState } from "./learning";

export const familiarityLevels = ["unknown", "familiar", "known"] as const;
export type Familiarity = (typeof familiarityLevels)[number];
export interface FamiliarityRecord {
  item_id: string;
  familiarity: Familiarity;
  classified_at: string;
}
export const familiarityLabels: Record<Familiarity, string> = {
  unknown: "Não sei",
  familiar: "Mais ou menos",
  known: "Já sei",
};
export const familiarityDays: Record<Familiarity, number> = {
  unknown: 0,
  familiar: 3,
  known: 30,
};

/** Self-reports initialize scheduling, never overwrite actual review evidence. */
export function effectiveReviewStates(
  states: Record<string, ReviewState>,
  records: FamiliarityRecord[],
): Record<string, ReviewState> {
  const result = { ...states };
  for (const record of records) {
    if (result[record.item_id]) continue;
    const due = new Date(record.classified_at);
    due.setUTCDate(due.getUTCDate() + familiarityDays[record.familiarity]);
    result[record.item_id] = { ...initialReviewState, dueAt: due.toISOString() };
  }
  return result;
}

export function classificationQueue(
  items: VocabularyItem[],
  records: FamiliarityRecord[],
  reviewAll: boolean,
  deferred: string[] = [],
): VocabularyItem[] {
  const classified = new Set(records.map((record) => record.item_id));
  const skipped = new Set(deferred);
  // The curriculum order is stable; sourceOrder restarts for expressions.
  return items.filter((item) => !skipped.has(item.id) && (reviewAll || !classified.has(item.id)));
}

export function swipeChoice(x: number, y: number): Familiarity | null {
  if (Math.abs(x) >= 85 && Math.abs(x) > Math.abs(y) * 1.2) return x > 0 ? "known" : "unknown";
  if (y <= -85 && Math.abs(y) > Math.abs(x) * 1.2) return "familiar";
  return null;
}
