import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// The editor's dev host does not consistently apply Vite's server.proxy.
// Validate browser origins here, then forward to the separately hosted API.
// The service still verifies its session and owner on every private request.
const localApiMiddleware = createMiddleware().server(async ({ request, next }) => {
  const original = new URL(request.url);
  if (!original.pathname.startsWith("/api/local/")) return next();
  const protocol =
    request.headers.get("x-forwarded-proto") === "https" ? "https:" : original.protocol;
  const origin = `${protocol}//${request.headers.get("host") ?? original.host}`;
  if (request.method !== "GET" && request.headers.get("origin") !== origin) {
    return Response.json({ error: "Origem não permitida." }, { status: 403 });
  }
  const target = new URL(
    original.pathname,
    process.env["VERDICT_API_URL"] ?? "http://127.0.0.1:4310",
  );
  const forwarded = new Request(target, request);
  forwarded.headers.set("host", target.host);
  forwarded.headers.set("x-forwarded-proto", protocol === "https:" ? "https" : "http");
  if (request.method !== "GET") forwarded.headers.set("origin", `${protocol}//${target.host}`);
  try {
    return await fetch(forwarded);
  } catch {
    return Response.json({ error: "O serviço próprio está indisponível." }, { status: 503 });
  }
});

export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware, csrfMiddleware, localApiMiddleware],
}));
