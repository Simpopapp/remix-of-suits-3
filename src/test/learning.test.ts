import { describe, expect, it } from "vitest";
import { vocabulary } from "@/data/vocabulary";
import {
  buildStudyQueue,
  calculateAccuracy,
  calculateReview,
  calculateStreak,
  createQuizQuestion,
  initialReviewState,
  shouldReinforce,
} from "@/lib/learning";

const now = new Date("2026-12-23T12:00:00.000Z");

describe("currículo", () => {
  it("contém os 200 termos e 100 expressões do anexo sem IDs duplicados", () => {
    expect(vocabulary).toHaveLength(300);
    expect(vocabulary.filter((item) => item.kind === "word")).toHaveLength(200);
    expect(vocabulary.filter((item) => item.kind !== "word")).toHaveLength(100);
    expect(new Set(vocabulary.map((item) => item.id)).size).toBe(300);
    expect(vocabulary.every((item) => item.translation && item.example && item.usage)).toBe(true);
  });
});

describe("repetição espaçada", () => {
  it("marca 'de novo' como lapso, zera repetições e revisa em um dia", () => {
    const previous = { ...initialReviewState, repetitions: 4, intervalDays: 12, lapses: 1 };
    const result = calculateReview(previous, "again", now);
    expect(result.repetitions).toBe(0);
    expect(result.lapses).toBe(2);
    expect(result.intervalDays).toBe(1);
    expect(result.dueAt).toBe("2026-12-24T12:00:00.000Z");
  });

  it("mantém 'difícil' com intervalo menor que 'bom' no mesmo estado", () => {
    const previous = { ...initialReviewState, repetitions: 3, intervalDays: 10 };
    expect(calculateReview(previous, "hard", now).intervalDays).toBeLessThan(
      calculateReview(previous, "good", now).intervalDays,
    );
  });

  it("dá a 'fácil' intervalo maior que 'bom' no mesmo estado", () => {
    const previous = { ...initialReviewState, repetitions: 3, intervalDays: 10 };
    expect(calculateReview(previous, "easy", now).intervalDays).toBeGreaterThan(
      calculateReview(previous, "good", now).intervalDays,
    );
  });

  it("limita o fator de facilidade e o intervalo máximo", () => {
    const previous = { ...initialReviewState, easeFactor: 2.8, intervalDays: 365, repetitions: 10 };
    const result = calculateReview(previous, "easy", now);
    expect(result.easeFactor).toBe(2.8);
    expect(result.intervalDays).toBe(365);
  });
});

describe("fila e precisão", () => {
  it("prioriza itens devidos antes de itens novos e evita duplicatas", () => {
    const states = {
      [vocabulary[5]!.id]: { ...initialReviewState, dueAt: "2026-12-22T12:00:00.000Z" },
      [vocabulary[8]!.id]: { ...initialReviewState, dueAt: "2026-12-30T12:00:00.000Z" },
    };
    const queue = buildStudyQueue(vocabulary.slice(0, 12), states, 5, now);
    expect(queue[0]?.id).toBe(vocabulary[5]?.id);
    expect(queue).toHaveLength(5);
    expect(new Set(queue.map((item) => item.id)).size).toBe(5);
  });

  it("calcula precisão somente nas primeiras tentativas", () => {
    expect(
      calculateAccuracy([
        { itemId: "w-001", grade: "good", correct: true, isReinforcement: false },
        { itemId: "w-002", grade: "again", correct: false, isReinforcement: false },
        { itemId: "w-002", grade: "good", correct: true, isReinforcement: true },
      ]),
    ).toBe(50);
    expect(calculateAccuracy([])).toBe(0);
  });

  it("reforça apenas o erro da rodada principal, uma vez", () => {
    expect(
      shouldReinforce({ itemId: "w-001", grade: "again", correct: false, isReinforcement: false }),
    ).toBe(true);
    expect(
      shouldReinforce({ itemId: "w-001", grade: "again", correct: false, isReinforcement: true }),
    ).toBe(false);
    expect(
      shouldReinforce({ itemId: "w-001", grade: "good", correct: true, isReinforcement: false }),
    ).toBe(false);
  });

  it("cria quatro alternativas únicas e uma correta", () => {
    const question = createQuizQuestion(vocabulary[108]!, vocabulary);
    expect(question.options).toHaveLength(4);
    expect(new Set(question.options.map((item) => item.id)).size).toBe(4);
    expect(question.options.filter((item) => item.id === question.item.id)).toHaveLength(1);
  });

  it("conta dias únicos na sequência e permite retomar no dia anterior", () => {
    expect(
      calculateStreak(["2026-12-21", "2026-12-22", "2026-12-22", "2026-12-23"], "2026-12-23"),
    ).toBe(3);
    expect(calculateStreak(["2026-12-21", "2026-12-22"], "2026-12-23")).toBe(2);
    expect(calculateStreak(["2026-12-20"], "2026-12-23")).toBe(0);
  });
});
