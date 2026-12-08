export type N8nWorkflowSlug =
  | "match-library"
  | "match-story"
  | "moment-revise"
  | "media-desk-chat"
  | "playbook-ingest"
  | "guardrail-test";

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

function getOverrideEnvForSlug(slug: N8nWorkflowSlug): string | undefined {
  switch (slug) {
    case "match-library":
      return process.env.N8N_MATCH_LIBRARY_URL;
    case "match-story":
      return process.env.N8N_MATCH_STORY_URL;
    case "moment-revise":
      return process.env.N8N_MOMENT_REVISE_URL;
    case "media-desk-chat":
      return process.env.N8N_MEDIA_DESK_CHAT_URL;
    case "playbook-ingest":
      return process.env.N8N_PLAYBOOK_INGEST_URL;
    case "guardrail-test":
      return process.env.N8N_GUARDRAIL_TEST_URL;
  }
}

export function resolveN8nWebhookUrl(slug: N8nWorkflowSlug): string | undefined {
  // Primary unified env var configured in Vercel
  const intakeUrl = process.env.N8N_INTAKE_WEBHOOK_URL;
  if (isN8nUrlConfigured(intakeUrl)) {
    const trimmed = intakeUrl.trim().replace(/\/+$/, "");
    // If the user set a base webhook prefix (e.g. https://neuroautomations.tech/webhook/),
    // append the workflow slug automatically.
    if (/\/webhook(?:-test)?$/i.test(trimmed)) {
      return `${trimmed}/${slug}`;
    }
    try {
      const parsed = new URL(trimmed);
      if (!parsed.pathname || parsed.pathname === "/") {
        return `${trimmed}/webhook/${slug}`;
      }
    } catch {
      // fall through
    }
    return trimmed;
  }

  // Optional per-workflow override
  const override = getOverrideEnvForSlug(slug);
  if (isN8nUrlConfigured(override)) {
    return override.trim();
  }

  // Optional base-URL fallback
  const rawBase = process.env.N8N_WEBHOOK_BASE_URL || process.env.N8N_BASE_URL;
  if (!isN8nUrlConfigured(rawBase)) {
    return undefined;
  }

  const base = rawBase.trim().replace(/\/+$/, "");
  if (/\/webhook(?:-test)?$/i.test(base)) {
    return `${base}/${slug}`;
  }
  if (/\/webhook(?:-test)?\/[^/]+$/i.test(base)) {
    return `${base.replace(/\/[^/]+$/, "")}/${slug}`;
  }
  return `${base}/webhook/${slug}`;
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
      let detail = "";
      try {
        const raw = await res.text();
        detail = raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
      } catch {
        // ignore body read error
      }
      return {
        ok: false,
        mode: "fallback",
        error: detail
          ? `n8n responded with HTTP ${res.status}: ${detail}`
          : `n8n responded with HTTP ${res.status}`,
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
