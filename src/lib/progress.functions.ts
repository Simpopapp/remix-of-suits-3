import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { FamiliarityRecord } from "./familiarity";
import { calculateReview, initialReviewState, type ReviewState } from "./learning";

export const getLearningStates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("learning_states")
      .select(
        "item_id, repetitions, ease_factor, interval_days, lapses, due_at, last_grade, last_reviewed_at",
      )
      .order("due_at", { ascending: true })
      .limit(1000);
    if (error) throw new Error("Não foi possível carregar suas revisões.");
    return data;
  });

export const getProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [statesResult, sessionsResult, eventsResult, familiarityResult] = await Promise.all([
      context.supabase
        .from("learning_states")
        .select("*")
        .order("due_at", { ascending: true })
        .limit(1000),
      context.supabase
        .from("study_sessions")
        .select("*")
        .order("completed_at", { ascending: false })
        .limit(200),
      context.supabase
        .from("study_events")
        .select("item_id, correct, is_reinforcement, created_at")
        .order("created_at", { ascending: false })
        .limit(1000),
      context.supabase
        .from("vocabulary_familiarity")
        .select("item_id,familiarity,classified_at")
        .eq("user_id", context.userId)
        .order("item_id")
        .limit(1000),
    ]);
    if (
      familiarityResult.error ||
      statesResult.error ||
      sessionsResult.error ||
      eventsResult.error
    ) {
      throw new Error("Não foi possível carregar seu painel.");
    }
    return {
      familiarity: (familiarityResult.data ?? []) as FamiliarityRecord[],
      states: statesResult.data,
      sessions: sessionsResult.data,
      events: eventsResult.data,
    };
  });

const saveSessionSchema = z.object({
  startedAt: z.string().datetime(),
  durationSeconds: z.number().int().min(0).max(86400),
  mode: z.enum(["flashcards", "quiz", "mixed"]),
  answers: z
    .array(
      z.object({
        itemId: z.string().regex(/^[we]-\d{3}$/),
        grade: z.enum(["again", "hard", "good", "easy"]),
        correct: z.boolean(),
        isReinforcement: z.boolean(),
      }),
    )
    .min(1)
    .max(100),
});

export const saveStudySession = createServerFn({ method: "POST" })
  .inputValidator((input) => saveSessionSchema.parse(input))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const userId = context.userId;
    const initialAnswers = data.answers.filter((answer) => !answer.isReinforcement);
    const { data: session, error: sessionError } = await context.supabase
      .from("study_sessions")
      .insert({
        user_id: userId,
        started_at: data.startedAt,
        mode: data.mode,
        planned_count: initialAnswers.length,
        initial_correct: initialAnswers.filter((answer) => answer.correct).length,
        reinforcement_count: data.answers.filter((answer) => answer.isReinforcement).length,
        duration_seconds: data.durationSeconds,
      })
      .select("id")
      .single();

    if (sessionError || !session) throw new Error("Não foi possível salvar a sessão.");

    const events = data.answers.map((answer, index) => ({
      session_id: session.id,
      user_id: userId,
      item_id: answer.itemId,
      grade: answer.grade,
      correct: answer.correct,
      position: index + 1,
      is_reinforcement: answer.isReinforcement,
    }));
    const { error: eventsError } = await context.supabase.from("study_events").insert(events);
    if (eventsError) {
      await context.supabase
        .from("study_sessions")
        .delete()
        .eq("id", session.id)
        .eq("user_id", userId);
      throw new Error("Não foi possível salvar as respostas. Tente novamente.");
    }

    const itemIds = [...new Set(data.answers.map((answer) => answer.itemId))];
    const { data: existingRows, error: statesError } = await context.supabase
      .from("learning_states")
      .select(
        "item_id, repetitions, ease_factor, interval_days, lapses, due_at, last_grade, last_reviewed_at",
      )
      .in("item_id", itemIds);
    if (statesError) {
      await context.supabase
        .from("study_sessions")
        .delete()
        .eq("id", session.id)
        .eq("user_id", userId);
      throw new Error("Não foi possível atualizar as revisões. Tente novamente.");
    }

    const now = new Date();
    const states = new Map<string, ReviewState>();
    for (const row of existingRows ?? []) {
      states.set(row.item_id, {
        repetitions: row.repetitions,
        easeFactor: row.ease_factor,
        intervalDays: row.interval_days,
        lapses: row.lapses,
        dueAt: row.due_at,
        lastGrade: row.last_grade as ReviewState["lastGrade"],
        lastReviewedAt: row.last_reviewed_at,
      });
    }
    for (const answer of data.answers) {
      const previous = states.get(answer.itemId) ?? initialReviewState;
      states.set(answer.itemId, calculateReview(previous, answer.grade, now));
    }

    const rows = [...states.entries()].map(([itemId, state]) => ({
      user_id: userId,
      item_id: itemId,
      repetitions: state.repetitions,
      ease_factor: state.easeFactor,
      interval_days: state.intervalDays,
      due_at: state.dueAt,
      lapses: state.lapses,
      last_grade: state.lastGrade,
      last_reviewed_at: state.lastReviewedAt,
      updated_at: now.toISOString(),
    }));
    const { error: upsertError } = await context.supabase
      .from("learning_states")
      .upsert(rows, { onConflict: "user_id,item_id" });
    if (upsertError) {
      await context.supabase
        .from("study_sessions")
        .delete()
        .eq("id", session.id)
        .eq("user_id", userId);
      throw new Error("Não foi possível atualizar as revisões. Tente novamente.");
    }

    return { sessionId: session.id, savedAnswers: data.answers.length };
  });
