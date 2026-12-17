// One place for calling our API from the browser, with clear messages for every failure
// a judge might hit: offline, slow network, rate limit, server error, a non-JSON answer.

export class ApiError extends Error {}

export async function postJSON<T>(url: string, body: unknown, timeoutMs = 45_000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw new ApiError("This is taking too long. Please check your connection and try again.");
    throw new ApiError(
      typeof navigator !== "undefined" && navigator.onLine === false
        ? "You seem to be offline. Connect to the internet and try again. Your text is still here."
        : "Couldn’t reach BriefReady. Please try again in a moment. Your text is still here.",
    );
  } finally {
    clearTimeout(timer);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON (e.g. a hosting error page) */
  }
  if (!res.ok) {
    const msg = (data as { error?: string } | null)?.error;
    if (res.status === 429) throw new ApiError(msg || "Too many requests. Please wait a few minutes and try again.");
    if (res.status >= 500) throw new ApiError("Something went wrong on our side. Please try again. Your text is still here.");
    throw new ApiError(msg || "That didn’t work. Please check the text and try again.");
  }
  if (!data || typeof data !== "object") throw new ApiError("Got an unexpected answer. Please try again.");
  return data as T;
}
