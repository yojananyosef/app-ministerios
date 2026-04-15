import { NextResponse } from "next/server";
import { buildSurveyResultFromDimensionScores } from "@/lib/scoring";
import { logAuditEvent } from "@/lib/server/audit";
import { readSessionFromCookie } from "@/lib/server/session";
import { getSupabaseAdminClient } from "@/lib/server/supabase";

function parseDateInput(raw: string | null): string | null {
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function endOfDayIso(raw: string | null): string | null {
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(23, 59, 59, 999);
  return date.toISOString();
}

export async function GET(request: Request) {
  try {
    const session = await readSessionFromCookie();
    if (!session) {
      return NextResponse.json({ ok: false, message: "Sesion no valida." }, { status: 401 });
    }

    const url = new URL(request.url);
    const startDate = parseDateInput(url.searchParams.get("startDate"));
    const endDate = endOfDayIso(url.searchParams.get("endDate"));

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "Supabase no configurado para historial de resultados." },
        { status: 501 },
      );
    }

    let query = supabase
      .from("survey_submissions")
      .select("id,created_at,ministry_id,ministry_name,participant,role,dimension_scores,total_score,total_max")
      .eq("ministry_id", session.ministryId)
      .eq("participant", session.displayName)
      .eq("role", session.role)
      .order("created_at", { ascending: false })
      .limit(60);

    if (startDate) {
      query = query.gte("created_at", startDate);
    }

    if (endDate) {
      query = query.lte("created_at", endDate);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json(
        { ok: false, message: `No se pudo consultar historial: ${error.message}` },
        { status: 500 },
      );
    }

    const history = (data ?? []).map((row) => {
      const rawScores = (row.dimension_scores ?? {}) as Partial<
        Record<"ministerio" | "mision" | "gestion" | "espiritualidad", number>
      >;

      return {
        id: row.id,
        createdAt: row.created_at,
        ministryName: row.ministry_name,
        participant: row.participant,
        role: row.role,
        result: buildSurveyResultFromDimensionScores(rawScores),
        syncStatus: "synced" as const,
      };
    });

    await logAuditEvent({
      actorName: session.displayName,
      actorRole: session.role,
      ministryId: session.ministryId,
      action: "view_my_results_history",
      details: { count: history.length, startDate, endDate },
    });

    return NextResponse.json({
      ok: true,
      filters: {
        startDate,
        endDate,
      },
      history,
      latest: history[0] ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? `Error inesperado al obtener resultados: ${error.message}`
            : "Error inesperado al obtener resultados.",
      },
      { status: 500 },
    );
  }
}
