import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { logAuditEvent } from "@/lib/server/audit";
import { getSupabaseAdminClient } from "@/lib/server/supabase";
import { readSessionFromCookie } from "@/lib/server/session";

export async function GET(request: Request) {
  const session = await readSessionFromCookie();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Sesion no valida." }, { status: 401 });
  }
  if (session.role !== "admin" && session.role !== "leader") {
    return NextResponse.json({ ok: false, message: "Sin permisos de exportacion." }, { status: 403 });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "csv";

  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Supabase no configurado. Define NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.",
      },
      { status: 501 },
    );
  }

  const query = supabase
    .from("survey_submissions")
    .select("created_at,ministry_name,role,participant,dimension_scores,total_score,total_max,ministry_id")
    .order("created_at", { ascending: false });

  if (session.role === "leader") {
    query.eq("ministry_id", session.ministryId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  }

  const headers = [
    "fecha",
    "ministerio",
    "rol",
    "participante",
    "ministerio_score",
    "mision_score",
    "gestion_score",
    "espiritualidad_score",
    "total",
    "maximo",
  ];

  const matrixRows = (data ?? []).map((row) => {
    const ds = (row.dimension_scores ?? {}) as Record<string, number>;
    return [
      row.created_at,
      row.ministry_name,
      row.role,
      row.participant,
      String(ds.ministerio ?? 0),
      String(ds.mision ?? 0),
      String(ds.gestion ?? 0),
      String(ds.espiritualidad ?? 0),
      String(row.total_score ?? 0),
      String(row.total_max ?? 96),
    ];
  });

  if (format === "xlsx") {
    const sheet = XLSX.utils.aoa_to_sheet([headers, ...matrixRows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "resultados");

    const arrayBuffer = XLSX.write(workbook, {
      type: "array",
      bookType: "xlsx",
    });

    await logAuditEvent({
      actorName: session.displayName,
      actorRole: session.role,
      ministryId: session.ministryId,
      action: "export_xlsx",
      details: { rows: matrixRows.length },
    });

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": "attachment; filename=resultados_ministerios.xlsx",
      },
    });
  }

  const rows = matrixRows.map((row) =>
    row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","),
  );

  const csv = [headers.join(","), ...rows].join("\n");

  await logAuditEvent({
    actorName: session.displayName,
    actorRole: session.role,
    ministryId: session.ministryId,
    action: "export_csv",
    details: { rows: matrixRows.length },
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=resultados_ministerios.csv",
    },
  });
}
