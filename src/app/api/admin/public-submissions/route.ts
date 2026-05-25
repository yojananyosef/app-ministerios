import { NextResponse } from "next/server";
import { readSessionFromCookie } from "@/lib/server/session";
import { getSupabaseAdminClient } from "@/lib/server/supabase";
import { logAuditEvent } from "@/lib/server/audit";

export async function GET() {
  const session = await readSessionFromCookie();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 403 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      submissions: [],
      source: "fallback",
      message: "Supabase no está configurado. Retornando lista vacía."
    });
  }

  const { data, error } = await supabase
    .from("public_submissions")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    submissions: data ?? [],
    source: "supabase"
  });
}

export async function DELETE(request: Request) {
  const session = await readSessionFromCookie();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 403 });
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ ok: false, message: "ID faltante." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, message: "Supabase no configurado." }, { status: 501 });
  }

  const { error } = await supabase
    .from("public_submissions")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorName: session.displayName,
    actorRole: session.role,
    ministryId: undefined,
    action: "public_submission_deleted",
    details: { deleted_id: id }
  }).catch(() => null);

  return NextResponse.json({ ok: true });
}
