import { UNAVAILABLE_MESSAGE } from "./messages";

export type ApiData<T> = T & { error?: string; code?: string; fields?: Record<string, string> };
export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: ApiData<T>;
  /** True when the server (or the network) couldn't answer: callers can switch to a WhatsApp / phone fallback. */
  offline: boolean;
}

/**
 * fetch + JSON that never throws. A dropped connection, an empty 500 or an HTML error page all come back as
 * `{ ok: false, offline: true, data: { error } }`, so forms show a real message instead of "Unexpected end of JSON input".
 */
export async function fetchJson<T = Record<string, unknown>>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", ...init });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    return { ok: false, status: 0, offline: true, data: { error: "We couldn't reach the server. Check your connection and try again." } as ApiData<T> };
  }
  let data: ApiData<T>;
  try {
    const text = await res.text();
    data = (text ? JSON.parse(text) : {}) as ApiData<T>;
  } catch {
    data = (res.ok ? {} : { error: UNAVAILABLE_MESSAGE, code: "unavailable" }) as ApiData<T>;
  }
  if (!res.ok && !data.error) data.error = res.status >= 500 ? UNAVAILABLE_MESSAGE : "Something went wrong. Please try again.";
  return { ok: res.ok, status: res.status, data, offline: res.status >= 500 || data.code === "unavailable" };
}
