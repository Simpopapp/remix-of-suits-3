import { homedir } from "node:os";
import { resolve, sep, extname } from "node:path";
import { createApi, openDatabase } from "./api";
import { privateDataDirectory } from "./paths";

const directory = process.env["VERDICT_DATA_DIR"] ?? resolve(homedir(), ".verdict-english");
const webRoot = resolve(import.meta.dir, "../dist/standalone");
const privateRoot = privateDataDirectory(directory, webRoot);
const db = openDatabase(privateRoot);
const api = createApi(db);
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};
const server = Bun.serve({
  hostname: process.env["HOST"] ?? "127.0.0.1",
  port: Number(process.env["PORT"] ?? 4310),
  maxRequestBodySize: 64 * 1024,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return api(request);
    if (!["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 405 });
    let path: string;
    try {
      path = decodeURIComponent(url.pathname);
    } catch {
      return new Response(null, { status: 400 });
    }
    if (path.split("/").some((part) => part.startsWith(".")) || path.includes("\\"))
      return new Response(null, { status: 404 });
    if (/\.(?:sqlite|sqlite3|db)(?:-(?:wal|shm|journal))?$/i.test(path)) {
      return new Response(null, { status: 404 });
    }
    const target = resolve(webRoot, `.${path}`);
    if (target !== webRoot && !target.startsWith(webRoot + sep))
      return new Response(null, { status: 404 });
    let file = Bun.file(target);
    if (target === webRoot || !(await file.exists())) {
      if (extname(path)) return new Response(null, { status: 404 });
      file = Bun.file(resolve(webRoot, "index.html"));
    }
    if (!(await file.exists()))
      return new Response("Execute bun run build:standalone antes de abrir o aplicativo.", {
        status: 503,
      });
    return new Response(request.method === "HEAD" ? null : file, {
      headers: {
        "Content-Type": types[extname(file.name ?? "")] ?? file.type,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "same-origin",
        "Cache-Control": path.startsWith("/assets/")
          ? "public, max-age=31536000, immutable"
          : "no-cache",
      },
    });
  },
});
console.log(`Verdict English próprio: http://${server.hostname}:${server.port}`);
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => {
    server.stop(true);
    db.close();
    process.exit(0);
  });
