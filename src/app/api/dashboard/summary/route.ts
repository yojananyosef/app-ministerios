import { NextResponse } from "next/server";
import { MINISTRIES } from "@/lib/survey-data";
import { readSessionFromCookie } from "@/lib/server/session";
import { getSupabaseAdminClient } from "@/lib/server/supabase";

export async function GET() {
  const session = await readSessionFromCookie();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Sesion no valida." }, { status: 401 });
  }

  if (session.role !== "admin" && session.role !== "leader") {
    return NextResponse.json({ ok: false, message: "Sin permisos." }, { status: 403 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        message: "Supabase no configurado para dashboard.",
      },
      { status: 501 },
    );
  }

  let query = supabase
    .from("survey_submissions")
    .select(
      "id,created_at,ministry_id,ministry_name,participant,role,demographics,dimension_scores,total_score,total_max",
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (session.role === "leader") {
    query = query.eq("ministry_id", session.ministryId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  }

  const rows = (data ?? []).map((item) => ({
    id: item.id,
    createdAt: item.created_at,
    ministryId: item.ministry_id,
    ministryName: item.ministry_name,
    participant: item.participant,
    role: item.role,
    demographics: (item.demographics ?? {}) as Record<string, string>,
    totalScore: item.total_score,
    totalMax: item.total_max,
    dimensionScores: (item.dimension_scores ?? {}) as Record<string, number>,
  }));

  const totalResponses = rows.length;
  const avgGlobal = totalResponses
    ? Math.round(rows.reduce((sum, item) => sum + item.totalScore, 0) / totalResponses)
    : 0;
  const activeMinistries = new Set(rows.map((row) => row.ministryId)).size;

  let detailedViewEnabled = true;
  if (session.role === "leader") {
    const { data: ministryData } = await supabase
      .from("ministries")
      .select("leader_detailed_enabled")
      .eq("id", session.ministryId)
      .maybeSingle();

    if (typeof ministryData?.leader_detailed_enabled === "boolean") {
      detailedViewEnabled = ministryData.leader_detailed_enabled;
    } else {
      detailedViewEnabled =
        MINISTRIES.find((item) => item.id === session.ministryId)?.leaderDetailedEnabled ?? false;
    }
  }

  const dimensionTotals = rows.reduce(
    (acc, row) => {
      acc.ministerio += row.dimensionScores.ministerio ?? 0;
      acc.mision += row.dimensionScores.mision ?? 0;
      acc.gestion += row.dimensionScores.gestion ?? 0;
      acc.espiritualidad += row.dimensionScores.espiritualidad ?? 0;
      return acc;
    },
    { ministerio: 0, mision: 0, gestion: 0, espiritualidad: 0 },
  );

  const dimensionAverages = {
    ministerio: totalResponses ? Math.round(dimensionTotals.ministerio / totalResponses) : 0,
    mision: totalResponses ? Math.round(dimensionTotals.mision / totalResponses) : 0,
    gestion: totalResponses ? Math.round(dimensionTotals.gestion / totalResponses) : 0,
    espiritualidad: totalResponses ? Math.round(dimensionTotals.espiritualidad / totalResponses) : 0,
  };

  return NextResponse.json({
    ok: true,
    permissions: {
      detailedView: session.role === "admin" ? true : detailedViewEnabled,
    },
    summary: {
      totalResponses,
      avgGlobal,
      activeMinistries,
      dimensionAverages,
    },
    rows: session.role === "leader" && !detailedViewEnabled ? [] : rows,
  });
}
