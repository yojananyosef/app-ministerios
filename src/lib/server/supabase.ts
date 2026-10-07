import { createClient } from "@supabase/supabase-js";

const DEFAULT_TIMEOUT_MS = 8_000;
const DEFAULT_RETRIES = 2;

type RetryOptions = {
  retries?: number;
  timeoutMs?: number;
};

function isRetryable(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  // DNS/TCP/TLS hiccups are exactly what happens while Supabase resumes a paused project.
  return /fetch failed|ENOTFOUND|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|socket hang up|network/i.test(
    message
  );
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Wraps fetch with a per-attempt timeout plus retries. Supabase free projects can stay
 * unreachable for several seconds while they wake up, which previously blew past the
 * serverless timeout and made the keep-alive look like it had never run.
 */
export function createRetryFetch({ retries = DEFAULT_RETRIES, timeoutMs = DEFAULT_TIMEOUT_MS }: RetryOptions = {}) {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(input, { ...init, signal: controller.signal });
        if (response.status >= 500 && attempt < retries) {
          lastError = new Error(`Supabase respondió ${response.status}`);
          await sleep(500 * (attempt + 1));
          continue;
        }
        return response;
      } catch (error) {
        lastError = error;
        if (attempt < retries && isRetryable(error)) {
          await sleep(500 * (attempt + 1));
          continue;
        }
        throw error;
      } finally {
        clearTimeout(timer);
      }
    }

    throw lastError instanceof Error ? lastError : new Error(String(lastError));
  };
}

export function getSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: createRetryFetch(),
    },
  });
}
