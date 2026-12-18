/** Same-origin JSON helper for the portal's client components. `base` is "" or "/<secret-slug>". */
export async function opsApi<T = unknown>(base: string, path: string, method: string, body?: unknown): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/login") window.location.href = `${base}/login`;
  return { ok: res.ok, status: res.status, data };
}
