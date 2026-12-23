import { localRequest } from "./local-api";
import type { FamiliarityRecord } from "./familiarity";
import type { Grade, StudyAnswer } from "./learning";

export interface LearningStateRow {
  item_id: string;
  repetitions: number;
  ease_factor: number;
  interval_days: number;
  lapses: number;
  due_at: string;
  last_grade: Grade | null;
  last_reviewed_at: string | null;
}
export interface SessionRow {
  id: string;
  started_at: string;
  completed_at: string;
  mode: "flashcards" | "quiz" | "mixed";
  planned_count: number;
  initial_correct: number;
  reinforcement_count: number;
  duration_seconds: number;
}
export interface ProgressData {
  familiarity: FamiliarityRecord[];
  states: LearningStateRow[];
  sessions: SessionRow[];
  events: { item_id: string; correct: boolean; is_reinforcement: boolean; created_at: string }[];
}
export const getLearningStates = () => localRequest<LearningStateRow[]>("/states");
export const getProgress = () => localRequest<ProgressData>("/progress");
export const saveStudySession = ({
  data,
}: {
  data: {
    startedAt: string;
    durationSeconds: number;
    mode: "flashcards" | "quiz" | "mixed";
    answers: StudyAnswer[];
  };
}) => localRequest<{ sessionId: string; savedAnswers: number }>("/study", data);
