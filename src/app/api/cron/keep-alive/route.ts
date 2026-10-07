import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/server/supabase";

// Never serve this from cache: a cached 200 would never touch Postgres,
// which is the entire point of the endpoint.
export const dynamic = "force-dynamic";
export const revalidate = 0;

// Give the function enough room for retries + a slow wake-up.
export const maxDuration = 30;

const ATTEMPTS = 3;
const ATTEMPT_TIMEOUT_MS = 8_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type AttemptResult = { ok: boolean; status?: number; detail?: string; attempt?: number };

/**
 * Awaits the PostgREST root. This is the cheapest possible request that still
 * counts as activity for Supabase, and unlike a table query it keeps working
 * even while the public schema is empty or the schema cache is cold.
 */
async function pingOnce(): Promise<AttemptResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return { ok: false, detail: "Faltan NEXT_PUBLIC_SUPABASE_URL o la API key." };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);

  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/`, {
      method: "GET",
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: controller.signal,
      cache: "no-store",
    });

    if (response.ok) return { ok: true, status: response.status };
    return { ok: false, status: response.status, detail: `HTTP ${response.status}` };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, detail: message };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: Request) {
  if (process.env.CRON_SECRET && request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 401 });
  }

  const startedAt = Date.now();
  const attempts: AttemptResult[] = [];

  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    const result = await pingOnce();
    attempts.push({ ...result, attempt });
    if (result.ok) break;
    if (attempt < ATTEMPTS) await sleep(1_000 * attempt);
  }

  const succeeded = attempts.some((attempt) => attempt.ok);
  const durationMs = Date.now() - startedAt;

  // Secondary, non-fatal diagnostic: confirm the schema actually has the app tables.
  let schemaReady = false;
  if (succeeded) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase.from("ministries").select("id").limit(1);
      schemaReady = !error;
      if (error) {
        console.error("[keep-alive] consulta de diagnóstico falló:", error.message);
      }
    }
  }

  if (!succeeded) {
    console.error("[keep-alive] no se pudo contactar Supabase:", JSON.stringify(attempts));
  }

  return NextResponse.json(
    {
      ok: succeeded,
      schemaReady,
      durationMs,
      attempts,
      message: succeeded
        ? "Base de datos activa."
        : "No se pudo contactar con Supabase; puede estar pausada.",
    },
    {
      // Always 200 so external monitors distinguish "endpoint down" from "DB paused".
      status: 200,
      headers: { "cache-control": "no-store" },
    }
  );
}