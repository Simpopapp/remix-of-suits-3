import type { VocabularyItem } from "@/data/types";

export const GRADES = ["again", "hard", "good", "easy"] as const;
export type Grade = (typeof GRADES)[number];

export interface ReviewState {
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  lapses: number;
  dueAt: string;
  lastGrade: Grade | null;
  lastReviewedAt: string | null;
}

export interface StudyAnswer {
  itemId: string;
  grade: Grade;
  correct: boolean;
  isReinforcement: boolean;
}

export interface QuizQuestion {
  item: VocabularyItem;
  options: VocabularyItem[];
}

export const initialReviewState: ReviewState = {
  repetitions: 0,
  easeFactor: 2.5,
  intervalDays: 0,
  lapses: 0,
  dueAt: new Date(0).toISOString(),
  lastGrade: null,
  lastReviewedAt: null,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function calculateReview(previous: ReviewState, grade: Grade, now: Date): ReviewState {
  let repetitions = previous.repetitions;
  let easeFactor = previous.easeFactor;
  let intervalDays = previous.intervalDays;
  let lapses = previous.lapses;

  if (grade === "again") {
    repetitions = 0;
    easeFactor -= 0.2;
    intervalDays = 1;
    lapses += 1;
  } else if (grade === "hard") {
    repetitions += 1;
    easeFactor -= 0.15;
    intervalDays = Math.max(1, Math.round(Math.max(1, previous.intervalDays) * 1.2));
  } else if (grade === "good") {
    repetitions += 1;
    if (previous.repetitions === 0) intervalDays = 1;
    else if (previous.repetitions === 1) intervalDays = 3;
    else
      intervalDays = Math.max(
        previous.intervalDays + 1,
        Math.round(previous.intervalDays * previous.easeFactor),
      );
  } else {
    repetitions += 1;
    easeFactor += 0.15;
    if (previous.repetitions === 0) intervalDays = 2;
    else if (previous.repetitions === 1) intervalDays = 4;
    else
      intervalDays = Math.max(
        previous.intervalDays + 2,
        Math.round(previous.intervalDays * previous.easeFactor * 1.3),
      );
  }

  intervalDays = clamp(intervalDays, 1, 365);
  easeFactor = clamp(easeFactor, 1.3, 2.8);
  const dueAt = new Date(now);
  dueAt.setUTCDate(dueAt.getUTCDate() + intervalDays);

  return {
    repetitions,
    easeFactor: Math.round(easeFactor * 100) / 100,
    intervalDays,
    lapses,
    dueAt: dueAt.toISOString(),
    lastGrade: grade,
    lastReviewedAt: now.toISOString(),
  };
}

export function buildStudyQueue(
  items: VocabularyItem[],
  states: Record<string, ReviewState>,
  limit: number,
  now: Date,
  classifiedIds: ReadonlySet<string> = new Set(),
): VocabularyItem[] {
  const safeLimit = clamp(Math.round(limit), 1, 50);
  const seen = new Set<string>();
  const withState = items.filter((item) => states[item.id]);
  const due = withState
    .filter((item) => {
      const dueAt = states[item.id]?.dueAt;
      return dueAt ? new Date(dueAt).getTime() <= now.getTime() : true;
    })
    .sort((a, b) => {
      const aDate = states[a.id]?.dueAt ?? "";
      const bDate = states[b.id]?.dueAt ?? "";
      return aDate.localeCompare(bDate);
    });
  const fresh = items
    .filter((item) => !states[item.id])
    .sort((a, b) => a.sourceOrder - b.sourceOrder);
  const future = withState
    .filter((item) => !due.includes(item) && !classifiedIds.has(item.id))
    .sort((a, b) => (states[a.id]?.dueAt ?? "").localeCompare(states[b.id]?.dueAt ?? ""));

  const queue: VocabularyItem[] = [];
  for (const item of [...due, ...fresh, ...future]) {
    if (queue.length >= safeLimit) break;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    queue.push(item);
  }
  return queue;
}

export function createQuizQuestion(item: VocabularyItem, pool: VocabularyItem[]): QuizQuestion {
  const alternatives = pool.filter(
    (candidate) => candidate.id !== item.id && candidate.translation !== item.translation,
  );
  const sameCategory = alternatives
    .filter((candidate) => candidate.category === item.category)
    .sort(
      (a, b) =>
        Math.abs(a.sourceOrder - item.sourceOrder) - Math.abs(b.sourceOrder - item.sourceOrder),
    );
  const others = alternatives
    .filter((candidate) => candidate.category !== item.category)
    .sort((a, b) => a.term.localeCompare(b.term));
  const distractors = [...sameCategory, ...others].slice(0, 3);
  const options = [item, ...distractors];
  const offset = item.sourceOrder % Math.max(1, options.length);
  const rotated = [...options.slice(offset), ...options.slice(0, offset)];
  return { item, options: rotated };
}

export function calculateAccuracy(answers: StudyAnswer[]): number {
  const initialAnswers = answers.filter((answer) => !answer.isReinforcement);
  if (initialAnswers.length === 0) return 0;
  const correct = initialAnswers.filter((answer) => answer.correct).length;
  return Math.round((correct / initialAnswers.length) * 100);
}

export function shouldReinforce(answer: StudyAnswer): boolean {
  return !answer.correct && !answer.isReinforcement;
}

function shiftDayKey(dayKey: string, amount: number): string {
  const date = new Date(`${dayKey}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function calculateStreak(dayKeys: string[], todayKey: string): number {
  const uniqueDays = new Set(dayKeys);
  let cursor = uniqueDays.has(todayKey) ? todayKey : shiftDayKey(todayKey, -1);
  let streak = 0;
  while (uniqueDays.has(cursor)) {
    streak += 1;
    cursor = shiftDayKey(cursor, -1);
  }
  return streak;
}

export function masteryLabel(
  state: ReviewState | undefined,
): "Novo" | "Aprendendo" | "Familiar" | "Dominado" {
  if (!state) return "Novo";
  if (state.intervalDays >= 14 && state.lapses <= 2) return "Dominado";
  if (state.intervalDays >= 4) return "Familiar";
  return "Aprendendo";
}

export function nextReviewLabel(grade: Grade): string {
  if (grade === "again") return "Volta para reforço nesta sessão; revisão em 1 dia.";
  if (grade === "hard") return "Intervalo curto para consolidar sem avançar rápido demais.";
  if (grade === "good") return "Bom: o próximo intervalo cresce de forma moderada.";
  return "Fácil: o item avança com um intervalo maior.";
}
