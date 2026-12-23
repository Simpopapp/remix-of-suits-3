/** Same-origin API served by the independent Bun service, or the dev proxy. */
export async function localRequest<T>(path: string, data?: unknown): Promise<T> {
  const response = await fetch(`/api/local${path}`, {
    method: data === undefined ? "GET" : "POST",
    credentials: "same-origin",
    cache: "no-store",
    ...(data === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }),
  });
  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(result?.error ?? "O serviço próprio está indisponível. Tente novamente.");
  }
  return response.json() as Promise<T>;
}
