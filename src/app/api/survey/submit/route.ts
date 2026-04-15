import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateSurveyResult } from "@/lib/scoring";
import type { SurveyAnswers } from "@/lib/types";
import { logAuditEvent } from "@/lib/server/audit";
import { getSupabaseAdminClient } from "@/lib/server/supabase";
import { readSessionFromCookie } from "@/lib/server/session";

const submitSchema = z.object({
  demographics: z.record(z.string(), z.string()),
  answers: z.record(
    z.string(),
    z.enum(["Nunca", "Raramente", "A veces", "Con frecuencia", "Siempre"]),
  ),
});

export async function POST(request: Request) {
  try {
    const session = await readSessionFromCookie();
    if (!session) {
      return NextResponse.json({ ok: false, message: "Sesion no valida." }, { status: 401 });
    }

    const parse = submitSchema.safeParse(await request.json());
    if (!parse.success) {
      return NextResponse.json(
        { ok: false, message: "Payload invalido", issues: parse.error.issues },
        { status: 400 },
      );
    }

    const payload = parse.data;
    const result = calculateSurveyResult(payload.answers as SurveyAnswers);
    const supabase = getSupabaseAdminClient();

    if (!supabase) {
      await logAuditEvent({
        actorName: session.displayName,
        actorRole: session.role,
        ministryId: session.ministryId,
        action: "survey_submission_calculated_no_persistence",
        details: { totalScore: result.totalScore },
      });
      return NextResponse.json({
        ok: true,
        persisted: false,
        result,
        message: "Supabase no configurado. Resultado calculado en API sin persistencia.",
      });
    }

    const dimensionScores = Object.fromEntries(
      result.dimensions.map((dimension) => [dimension.dimension, dimension.score]),
    );

    const { error } = await supabase.from("survey_submissions").insert({
      ministry_id: session.ministryId,
      ministry_name: session.ministryName,
      role: session.role,
      participant: session.displayName,
      demographics: payload.demographics,
      answers: payload.answers,
      dimension_scores: dimensionScores,
      total_score: result.totalScore,
      total_max: result.totalMax,
    });

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          message: `No se pudo guardar en Supabase: ${error.message}`,
          detail: error.message,
        },
        { status: 500 },
      );
    }

    await logAuditEvent({
      actorName: session.displayName,
      actorRole: session.role,
      ministryId: session.ministryId,
      action: "survey_submission_persisted",
      details: { totalScore: result.totalScore },
    });

    return NextResponse.json({ ok: true, persisted: true, result });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? `Error inesperado al procesar la encuesta: ${error.message}`
            : "Error inesperado al procesar la encuesta.",
      },
      { status: 500 },
    );
  }
}
