import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Database } from "bun:sqlite";
import { createApi, openDatabase } from "./api";

const origin = "http://localhost:4310";
let directory: string;
let db: Database;
let api: ReturnType<typeof createApi>;
let cookie: string;

async function call(
  path: string,
  data?: unknown,
  auth = cookie,
  requestOrigin: string | null = origin,
) {
  const headers: Record<string, string> = {};
  if (auth) headers["cookie"] = auth;
  if (data !== undefined) {
    headers["content-type"] = "application/json";
    if (requestOrigin !== null) headers["origin"] = requestOrigin;
  }
  return api(
    new Request(`${origin}/api/local${path}`, {
      method: data === undefined ? "GET" : "POST",
      headers,
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    }),
  );
}
async function signup(email = "first@example.test") {
  const response = await call("/auth/signup", { email, password: "a-safe-test-password" }, "");
  expect(response.status).toBe(200);
  return response.headers.get("set-cookie")!.split(";")[0]!;
}
const study = () => ({
  startedAt: new Date().toISOString(),
  durationSeconds: 30,
  mode: "flashcards",
  answers: [{ itemId: "w-001", grade: "good", correct: true, isReinforcement: false }],
});

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), "verdict-test-"));
  db = openDatabase(directory);
  api = createApi(db);
  cookie = await signup();
});
afterEach(() => {
  db.close();
  rmSync(directory, { recursive: true, force: true });
});

describe("independent accounts and persistence", () => {
  test("private endpoints reject anonymous callers", async () => {
    for (const path of ["/states", "/progress", "/familiarity"])
      expect((await call(path, undefined, "")).status).toBe(401);
    expect((await call("/study", study(), "")).status).toBe(401);
  });
  test("password and session token are hashed, cookie is HttpOnly", async () => {
    const stored = db
      .query<{ password_hash: string }, []>("SELECT password_hash FROM users")
      .get()!;
    expect(stored.password_hash).not.toBe("a-safe-test-password");
    expect(await Bun.password.verify("a-safe-test-password", stored.password_hash)).toBe(true);
    const token = db
      .query<{ token_hash: string }, []>("SELECT token_hash FROM auth_sessions")
      .get()!.token_hash;
    expect(cookie).not.toContain(token);
    const response = await call("/auth/signin", {
      email: "first@example.test",
      password: "a-safe-test-password",
    });
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    const user = await (await call("/auth/user")).json();
    expect(Object.keys(user.user).sort()).toEqual(["email", "id"]);
  });
  test("invalid password does not grant access", async () => {
    const response = await call(
      "/auth/signin",
      { email: "first@example.test", password: "wrong-long-password" },
      "",
    );
    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
  test("duplicate accounts and weak passwords are rejected", async () => {
    expect(
      (
        await call("/auth/signup", {
          email: " FIRST@example.test ",
          password: "a-safe-test-password",
        })
      ).status,
    ).toBe(409);
    expect(
      (await call("/auth/signup", { email: "other@example.test", password: "short" })).status,
    ).toBe(400);
    expect(
      db.query<{ count: number }, []>("SELECT count(*) AS count FROM users").get()!.count,
    ).toBe(1);
  });
  test("signout revokes token on the server", async () => {
    expect((await call("/auth/signout", {})).status).toBe(200);
    expect((await call("/states")).status).toBe(401);
  });
  test("expired and forged sessions are rejected", async () => {
    db.query("UPDATE auth_sessions SET expires_at=0").run();
    expect((await call("/states")).status).toBe(401);
    expect((await call("/states", undefined, `verdict_session=${"a".repeat(64)}`)).status).toBe(
      401,
    );
  });
  test("cross-origin and missing-origin writes cannot execute", async () => {
    expect(
      (
        await call(
          "/familiarity",
          { itemId: "w-001", familiarity: "known" },
          cookie,
          "https://outside.example",
        )
      ).status,
    ).toBe(403);
    expect(
      (await call("/familiarity", { itemId: "w-001", familiarity: "known" }, cookie, null)).status,
    ).toBe(403);
    expect(await (await call("/familiarity")).json()).toEqual([]);
  });
  test("map is private, can be restored and does not inflate study metrics", async () => {
    const classifiedAt = "2025-01-01T00:00:00.000Z";
    expect(
      (await call("/familiarity", { itemId: "w-001", familiarity: "known", classifiedAt })).status,
    ).toBe(200);
    const other = await signup("second@example.test");
    expect(await (await call("/familiarity", undefined, other)).json()).toEqual([]);
    await call("/familiarity", { itemId: "w-001", familiarity: null }, other);
    const row = (await (await call("/familiarity")).json())[0];
    expect(row).toEqual({ item_id: "w-001", familiarity: "known", classified_at: classifiedAt });
    const progress = await (await call("/progress")).json();
    expect(progress.sessions).toEqual([]);
    expect(progress.events).toEqual([]);
    expect(progress.states).toEqual([]);
    await call("/familiarity", { itemId: "w-001", familiarity: null });
    expect(await (await call("/familiarity")).json()).toEqual([]);
  });
  test("invalid map values and future dates cannot persist", async () => {
    for (const input of [
      { itemId: "w-999", familiarity: "known" },
      { itemId: "w-001", familiarity: "master" },
      { itemId: "w-001", familiarity: "known", classifiedAt: "2999-01-01T00:00:00.000Z" },
    ])
      expect((await call("/familiarity", input)).status).toBe(400);
    expect(await (await call("/familiarity")).json()).toEqual([]);
  });
  test("sessions and states are private and reinforcement is separate", async () => {
    const input = study();
    input.answers.push({ itemId: "w-001", grade: "easy", correct: true, isReinforcement: true });
    expect((await call("/study", { ...input, user_id: "forged-owner" })).status).toBe(200);
    const progress = await (await call("/progress")).json();
    expect(progress.sessions[0]).toMatchObject({
      planned_count: 1,
      initial_correct: 1,
      reinforcement_count: 1,
    });
    expect(progress.events).toHaveLength(2);
    expect(progress.states[0]).toMatchObject({
      item_id: "w-001",
      repetitions: 2,
      interval_days: 4,
    });
    const other = await signup("second@example.test");
    const hidden = await (await call("/progress", undefined, other)).json();
    expect(hidden.states).toEqual([]);
    expect(hidden.events).toEqual([]);
    expect(hidden.sessions).toEqual([]);
  });
  test("invalid session writes nothing", async () => {
    expect((await call("/study", { ...study(), answers: [] })).status).toBe(400);
    expect(
      (
        await call("/study", {
          ...study(),
          answers: [{ itemId: "w-999", grade: "good", correct: true, isReinforcement: false }],
        })
      ).status,
    ).toBe(400);
    expect((await (await call("/progress")).json()).sessions).toEqual([]);
  });
  test("transaction rolls back every write on a state failure", async () => {
    db.exec(
      "CREATE TRIGGER fail_state BEFORE INSERT ON learning_states BEGIN SELECT RAISE(ABORT,'test failure'); END;",
    );
    expect((await call("/study", study())).status).toBe(500);
    const progress = await (await call("/progress")).json();
    expect(progress.sessions).toEqual([]);
    expect(progress.events).toEqual([]);
    expect(progress.states).toEqual([]);
  });
  test("account, map and history survive reopening the file", async () => {
    await call("/familiarity", { itemId: "w-002", familiarity: "familiar" });
    await call("/study", study());
    db.close();
    db = openDatabase(directory);
    api = createApi(db);
    const progress = await (await call("/progress")).json();
    expect(progress.familiarity[0].item_id).toBe("w-002");
    expect(progress.sessions).toHaveLength(1);
    expect(progress.states).toHaveLength(1);
  });
  test("malformed JSON, large requests and private caching are handled", async () => {
    const response = await api(
      new Request(`${origin}/api/local/familiarity`, {
        method: "POST",
        headers: { origin, cookie, "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
    expect(
      (await call("/familiarity", { itemId: "x".repeat(70_000), familiarity: "known" })).status,
    ).toBe(413);
    expect((await call("/progress")).headers.get("cache-control")).toBe("no-store");
    expect((await call("/missing")).status).toBe(404);
  });
});
