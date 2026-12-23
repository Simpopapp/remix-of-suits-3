import { familiarityInputSchema } from "@/lib/familiarity.schema";
import { describe, expect, it } from "vitest";
import { vocabulary } from "@/data/vocabulary";
import {
  classificationQueue,
  effectiveReviewStates,
  swipeChoice,
  type FamiliarityRecord,
} from "@/lib/familiarity";
import { buildStudyQueue, initialReviewState } from "@/lib/learning";

const now = new Date("2026-12-23T12:00:00Z");
const records: FamiliarityRecord[] = [
  { item_id: "w-001", familiarity: "known", classified_at: now.toISOString() },
  { item_id: "w-002", familiarity: "familiar", classified_at: now.toISOString() },
  { item_id: "w-003", familiarity: "unknown", classified_at: now.toISOString() },
];
describe("mapa de conhecimento", () => {
  it("sabe sai da prática imediata e volta em manutenção; mais ou menos volta antes", () => {
    const states = effectiveReviewStates({}, records);
    expect(states["w-001"]?.dueAt).toBe("2027-01-22T12:00:00.000Z");
    expect(states["w-002"]?.dueAt).toBe("2026-12-26T12:00:00.000Z");
    expect(states["w-003"]?.dueAt).toBe(now.toISOString());
    const queue = buildStudyQueue(
      vocabulary,
      states,
      50,
      now,
      new Set(records.map((r) => r.item_id)),
    );
    expect(queue[0]?.id).toBe("w-003");
    expect(queue.some((item) => item.id === "w-001" || item.id === "w-002")).toBe(false);
  });
  it("não preenche uma sessão com conhecidos ainda não devidos", () => {
    const pool = vocabulary.filter((item) => item.id === "w-001" || item.id === "w-002");
    expect(
      buildStudyQueue(
        pool,
        effectiveReviewStates({}, records),
        10,
        now,
        new Set(records.map((r) => r.item_id)),
      ),
    ).toEqual([]);
  });
  it("mantém a revisão real como autoridade e não inventa desempenho", () => {
    const actual = { ...initialReviewState, repetitions: 4, intervalDays: 12, lapses: 3 };
    const effective = effectiveReviewStates({ "w-001": actual }, records);
    expect(effective["w-001"]).toBe(actual);
    expect(effective["w-002"]?.lastReviewedAt).toBeNull();
    expect(effective["w-002"]?.repetitions).toBe(0);
  });
  it("retoma no primeiro pendente, adia sem classificar e permite revisar tudo", () => {
    expect(classificationQueue(vocabulary, records, false)[0]?.id).toBe("w-004");
    expect(classificationQueue(vocabulary, records, false, ["w-004"])[0]?.id).toBe("w-005");
    expect(classificationQueue(vocabulary, records, true)[0]?.id).toBe("w-001");
  });
  it("respeita direita, esquerda e cima, rejeitando movimentos curtos ou ambíguos", () => {
    expect(swipeChoice(120, 5)).toBe("known");
    expect(swipeChoice(-120, 5)).toBe("unknown");
    expect(swipeChoice(5, -120)).toBe("familiar");
    expect(swipeChoice(30, 0)).toBeNull();
    expect(swipeChoice(100, 100)).toBeNull();
    expect(swipeChoice(0, 120)).toBeNull();
  });
  it("itens classificados voltam à fila quando devidos", () => {
    const queue = buildStudyQueue(
      vocabulary,
      effectiveReviewStates({}, records),
      5,
      new Date("2027-02-01T00:00:00Z"),
      new Set(records.map((r) => r.item_id)),
    );
    expect(queue.slice(0, 3).map((item) => item.id)).toEqual(["w-003", "w-002", "w-001"]);
  });
});

describe("validação da classificação", () => {
  it("permite desfazer preservando timestamps retornados pelo banco", () => {
    expect(
      familiarityInputSchema.parse({
        itemId: "w-001",
        familiarity: "known",
        classifiedAt: "2026-01-01T12:00:00.123456+00:00",
      }).classifiedAt,
    ).toBe("2026-01-01T12:00:00.123456+00:00");
  });
  it("recusa itens inexistentes e classificações inválidas", () => {
    expect(
      familiarityInputSchema.safeParse({ itemId: "w-999", familiarity: "known" }).success,
    ).toBe(false);
    expect(
      familiarityInputSchema.safeParse({ itemId: "w-001", familiarity: "mastered" }).success,
    ).toBe(false);
  });
});
