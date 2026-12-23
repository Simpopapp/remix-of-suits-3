import { Database } from "bun:sqlite";
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, mkdirSync } from "node:fs";
import { z } from "zod";
import { vocabularyById } from "../src/data/vocabulary";
import { calculateReview, initialReviewState, type ReviewState } from "../src/lib/learning";
import { familiarityInputSchema } from "../src/lib/familiarity.schema";

const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(10).max(128),
});
const studyInput = z.object({
  startedAt: z
    .string()
    .datetime()
    .refine((value) => Date.parse(value) <= Date.now()),
  durationSeconds: z.number().int().min(0).max(86400),
  mode: z.enum(["flashcards", "quiz", "mixed"]),
  answers: z
    .array(
      z.object({
        itemId: z.string().refine((id) => vocabularyById.has(id)),
        grade: z.enum(["again", "hard", "good", "easy"]),
        correct: z.boolean(),
        isReinforcement: z.boolean(),
      }),
    )
    .min(1)
    .max(100),
});
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const maxBody = 64 * 1024;
const sessionLifetime = 7 * 24 * 60 * 60;
type User = { id: string; email: string };
type Stored<T> = { payload: string } & T;

export function openDatabase(directory: string): Database {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  chmodSync(directory, 0o700);
  const db = new Database(`${directory}/verdict.sqlite`, { create: true });
  chmodSync(`${directory}/verdict.sqlite`, 0o600);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS auth_sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS learning_states (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(user_id, item_id)
    );
    CREATE TABLE IF NOT EXISTS study_sessions (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      completed_at TEXT NOT NULL, payload TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS study_sessions_owner ON study_sessions(user_id, completed_at);
    CREATE TABLE IF NOT EXISTS study_events (
      id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL, position INTEGER NOT NULL, payload TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS study_events_owner ON study_events(user_id, created_at);
    CREATE TABLE IF NOT EXISTS vocabulary_familiarity (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(user_id, item_id)
    );
    PRAGMA user_version = 1;
  `);
  return db;
}

function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

function cookieToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") ?? "";
  return (
    cookies
      .split(";")
      .map((value) => value.trim())
      .find((value) => value.startsWith("verdict_session="))
      ?.slice("verdict_session=".length) ?? null
  );
}

function publicOrigin(request: Request): string {
  const url = new URL(request.url);
  // Deploy behind a trusted proxy that replaces, rather than appends, this header.
  const protocol = request.headers.get("x-forwarded-proto") === "https" ? "https:" : url.protocol;
  return `${protocol}//${url.host}`;
}

function sessionCookie(request: Request, token: string, age = sessionLifetime): string {
  const secure = publicOrigin(request).startsWith("https:");
  return `verdict_session=${token}; HttpOnly; Path=/; Max-Age=${age}; SameSite=${secure ? "None" : "Lax"}${secure ? "; Secure" : ""}`;
}

async function body(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > maxBody)
    throw new Response(null, { status: 413 });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new Response(null, { status: 415 });
  const reader = request.body?.getReader();
  if (!reader) throw new Response(null, { status: 400 });
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBody) {
      await reader.cancel();
      throw new Response(null, { status: 413 });
    }
    chunks.push(value);
  }
  const joined = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(joined));
}

export function createApi(db: Database) {
  const getUser = (request: Request): User | null => {
    const token = cookieToken(request);
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
    return (
      db
        .query<User, [string, number]>(
          `SELECT u.id, u.email FROM users u
      JOIN auth_sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?`,
        )
        .get(digest(token), Date.now()) ?? null
    );
  };
  const issueSession = (request: Request, user: User) => {
    const token = randomBytes(32).toString("hex");
    db.query("DELETE FROM auth_sessions WHERE expires_at <= ?").run(Date.now());
    db.query("INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").run(
      digest(token),
      user.id,
      Date.now() + sessionLifetime * 1000,
    );
    return json({ user }, 200, { "Set-Cookie": sessionCookie(request, token) });
  };
  const readPayloads = <T>(
    table: "learning_states" | "vocabulary_familiarity",
    userId: string,
  ): T[] =>
    db
      .query<Stored<object>, [string]>(
        `SELECT payload FROM ${table} WHERE user_id=? ORDER BY item_id`,
      )
      .all(userId)
      .map((row) => JSON.parse(row.payload) as T);

  return async (request: Request): Promise<Response> => {
    const path = new URL(request.url).pathname.replace(/\/$/, "");
    try {
      if (request.method !== "GET" && request.method !== "POST")
        return json({ error: "Método não permitido." }, 405);
      if (request.method === "POST" && request.headers.get("origin") !== publicOrigin(request)) {
        return json({ error: "Origem não permitida." }, 403);
      }
      if (path === "/api/local/health" && request.method === "GET") return json({ ok: true });
      if (path === "/api/local/auth/user" && request.method === "GET")
        return json({ user: getUser(request) });
      if (
        (path === "/api/local/auth/signup" || path === "/api/local/auth/signin") &&
        request.method === "POST"
      ) {
        const input = credentials.parse(await body(request));
        if (path.endsWith("signup")) {
          const hash = await Bun.password.hash(input.password, { algorithm: "argon2id" });
          const user = { id: crypto.randomUUID(), email: input.email };
          try {
            db.query("INSERT INTO users(id,email,password_hash) VALUES(?,?,?)").run(
              user.id,
              user.email,
              hash,
            );
          } catch {
            return json({ error: "Não foi possível criar a conta com estes dados." }, 409);
          }
          return issueSession(request, user);
        }
        const user = db
          .query<User & { password_hash: string }, [string]>(
            "SELECT id,email,password_hash FROM users WHERE email=?",
          )
          .get(input.email);
        if (!user || !(await Bun.password.verify(input.password, user.password_hash))) {
          return json({ error: "E-mail ou senha não conferem." }, 401);
        }
        return issueSession(request, { id: user.id, email: user.email });
      }
      if (path === "/api/local/auth/signout" && request.method === "POST") {
        const token = cookieToken(request);
        if (token) db.query("DELETE FROM auth_sessions WHERE token_hash=?").run(digest(token));
        return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(request, "", 0) });
      }
      const known = [
        "/api/local/states",
        "/api/local/progress",
        "/api/local/familiarity",
        "/api/local/study",
      ];
      if (!known.includes(path)) return json({ error: "Endereço não encontrado." }, 404);
      const user = getUser(request);
      if (!user) return json({ error: "Entre na sua conta para continuar." }, 401);
      if (request.method === "GET" && path === "/api/local/states")
        return json(readPayloads("learning_states", user.id));
      if (request.method === "GET" && path === "/api/local/familiarity")
        return json(readPayloads("vocabulary_familiarity", user.id));
      if (request.method === "GET" && path === "/api/local/progress") {
        const sessions = db
          .query<Stored<object>, [string]>(
            "SELECT payload FROM study_sessions WHERE user_id=? ORDER BY completed_at DESC, id DESC LIMIT 200",
          )
          .all(user.id);
        const events = db
          .query<Stored<object>, [string]>(
            "SELECT payload FROM study_events WHERE user_id=? ORDER BY created_at DESC, position DESC LIMIT 1000",
          )
          .all(user.id);
        return json({
          states: readPayloads("learning_states", user.id),
          familiarity: readPayloads("vocabulary_familiarity", user.id),
          sessions: sessions.map((row) => JSON.parse(row.payload)),
          events: events.map((row) => JSON.parse(row.payload)),
        });
      }
      if (request.method === "POST" && path === "/api/local/familiarity") {
        const input = familiarityInputSchema.parse(await body(request));
        if (input.familiarity === null) {
          db.query("DELETE FROM vocabulary_familiarity WHERE user_id=? AND item_id=?").run(
            user.id,
            input.itemId,
          );
          return json(null);
        }
        const row = {
          item_id: input.itemId,
          familiarity: input.familiarity,
          classified_at: input.classifiedAt ?? new Date().toISOString(),
        };
        db.query(
          `INSERT INTO vocabulary_familiarity(user_id,item_id,payload) VALUES(?,?,?)
          ON CONFLICT(user_id,item_id) DO UPDATE SET payload=excluded.payload`,
        ).run(user.id, input.itemId, JSON.stringify(row));
        return json(row);
      }
      if (request.method === "POST" && path === "/api/local/study") {
        const input = studyInput.parse(await body(request));
        const sessionId = crypto.randomUUID();
        const now = new Date();
        const time = now.toISOString();
        db.transaction(() => {
          const initial = input.answers.filter((answer) => !answer.isReinforcement);
          const session = {
            id: sessionId,
            user_id: user.id,
            started_at: input.startedAt,
            completed_at: time,
            mode: input.mode,
            planned_count: initial.length,
            initial_correct: initial.filter((answer) => answer.correct).length,
            reinforcement_count: input.answers.length - initial.length,
            duration_seconds: input.durationSeconds,
          };
          db.query(
            "INSERT INTO study_sessions(id,user_id,completed_at,payload) VALUES(?,?,?,?)",
          ).run(sessionId, user.id, time, JSON.stringify(session));
          for (const [index, answer] of input.answers.entries()) {
            const event = {
              item_id: answer.itemId,
              correct: answer.correct,
              is_reinforcement: answer.isReinforcement,
              created_at: time,
              grade: answer.grade,
            };
            db.query(
              "INSERT INTO study_events(id,session_id,user_id,created_at,position,payload) VALUES(?,?,?,?,?,?)",
            ).run(crypto.randomUUID(), sessionId, user.id, time, index + 1, JSON.stringify(event));
            const existing = db
              .query<Stored<object>, [string, string]>(
                "SELECT payload FROM learning_states WHERE user_id=? AND item_id=?",
              )
              .get(user.id, answer.itemId);
            const row = existing ? JSON.parse(existing.payload) : null;
            const previous: ReviewState = row
              ? {
                  repetitions: row.repetitions,
                  easeFactor: row.ease_factor,
                  intervalDays: row.interval_days,
                  lapses: row.lapses,
                  dueAt: row.due_at,
                  lastGrade: row.last_grade,
                  lastReviewedAt: row.last_reviewed_at,
                }
              : initialReviewState;
            const next = calculateReview(previous, answer.grade, now);
            const state = {
              item_id: answer.itemId,
              repetitions: next.repetitions,
              ease_factor: next.easeFactor,
              interval_days: next.intervalDays,
              lapses: next.lapses,
              due_at: next.dueAt,
              last_grade: next.lastGrade,
              last_reviewed_at: next.lastReviewedAt,
            };
            db.query(
              `INSERT INTO learning_states(user_id,item_id,payload) VALUES(?,?,?)
              ON CONFLICT(user_id,item_id) DO UPDATE SET payload=excluded.payload`,
            ).run(user.id, answer.itemId, JSON.stringify(state));
          }
        })();
        return json({ sessionId, savedAnswers: input.answers.length });
      }
      return json({ error: "Método não permitido." }, 405);
    } catch (error) {
      if (error instanceof Response) return json({ error: "Pedido inválido." }, error.status);
      if (error instanceof z.ZodError || error instanceof SyntaxError)
        return json({ error: "Confira os dados enviados." }, 400);
      console.error("Falha no serviço local", error instanceof Error ? error.name : "unknown");
      return json({ error: "Não foi possível concluir. Tente novamente." }, 500);
    }
  };
}
