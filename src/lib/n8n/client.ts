export interface N8nCallResult<T> {
  ok: boolean;
  mode: "live" | "fallback";
  data?: T;
  error?: string;
}

export function isN8nUrlConfigured(url: string | undefined): url is string {
  return Boolean(
    url &&
      url.startsWith("http") &&
      !url.includes("your-n8n-instance")
  );
}

export async function callN8nWebhook<T>(
  url: string | undefined,
  payload: unknown,
  timeoutMs = 15000
): Promise<N8nCallResult<T>> {
  if (!isN8nUrlConfigured(url)) {
    return { ok: false, mode: "fallback", error: "n8n webhook URL not configured" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-portal-secret": process.env.N8N_SHARED_SECRET ?? "",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        ok: false,
        mode: "fallback",
        error: `n8n responded with HTTP ${res.status}`,
      };
    }

    const data = (await res.json()) as T;
    return { ok: true, mode: "live", data };
  } catch (err) {
    return {
      ok: false,
      mode: "fallback",
      error: err instanceof Error ? err.message : "n8n request failed",
    };
  } finally {
    clearTimeout(timer);
  }
}
