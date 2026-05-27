import { NextResponse } from "next/server";
import { z } from "zod";
import { MINISTRIES } from "@/lib/survey-data";
import { logAuditEvent } from "@/lib/server/audit";
import { readSessionFromCookie } from "@/lib/server/session";
import { getSupabaseAdminClient } from "@/lib/server/supabase";

const updateSchema = z.object({
  ministryId: z.string().min(1),
  leaderDetailedEnabled: z.boolean(),
});

export async function GET() {
  const session = await readSessionFromCookie();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 403 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      ministries: MINISTRIES.map((ministry) => ({
        id: ministry.id,
        name: ministry.name,
        username: ministry.username,
        leaderDetailedEnabled: ministry.leaderDetailedEnabled,
      })),
      source: "fallback",
    });
  }

  const { data, error } = await supabase
    .from("ministries")
    .select("id,name,username,shared_password,leader_pin,leader_detailed_enabled")
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    ministries: (data ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      username: item.username,
      sharedPassword: item.shared_password,
      leaderPin: item.leader_pin,
      leaderDetailedEnabled: item.leader_detailed_enabled,
    })),
    source: "supabase",
  });
}

export async function POST(request: Request) {
  const session = await readSessionFromCookie();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 403 });
  }

  const parse = updateSchema.safeParse(await request.json());
  if (!parse.success) {
    return NextResponse.json({ ok: false, message: "Payload invalido." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, message: "Supabase no configurado para actualizar permisos." },
      { status: 501 },
    );
  }

  const { error } = await supabase
    .from("ministries")
    .update({ leader_detailed_enabled: parse.data.leaderDetailedEnabled })
    .eq("id", parse.data.ministryId);

  if (error) {
    return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  }

  await logAuditEvent({
    actorName: session.displayName,
    actorRole: session.role,
    ministryId: parse.data.ministryId,
    action: "leader_detailed_permission_updated",
    details: {
      leaderDetailedEnabled: parse.data.leaderDetailedEnabled,
    },
  });

  return NextResponse.json({ ok: true });
}
