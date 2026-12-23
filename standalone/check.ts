import { setTimeout } from "node:timers/promises";

// Finite post-delivery check: ten attempts within a five-minute window.
const origin = process.env["VERDICT_CHECK_URL"] ?? "http://127.0.0.1:4310";
const interval = Number(process.env["VERDICT_CHECK_INTERVAL_MS"] ?? 30000);
if (!Number.isFinite(interval) || interval < 0 || interval > 30000) {
  throw new Error("Intervalo de verificação inválido.");
}
let failures = 0;
for (let attempt = 1; attempt <= 10; attempt++) {
  try {
    const response = await fetch(new URL("/api/local/health", origin), {
      signal: AbortSignal.timeout(10000),
    });
    const result = (await response.json()) as { ok?: boolean };
    if (!response.ok || result.ok !== true) throw new Error("Serviço indisponível.");
    console.log(`Verificação ${attempt}/10: OK`);
  } catch {
    failures++;
    console.error(`Verificação ${attempt}/10: serviço indisponível.`);
  }
  if (attempt < 10) await setTimeout(interval);
}
process.exitCode = failures ? 1 : 0;
