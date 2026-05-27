import { NextResponse } from "next/server";
import { z } from "zod";
import { logAuditEvent } from "@/lib/server/audit";
import { readSessionFromCookie } from "@/lib/server/session";
import { getSupabaseAdminClient } from "@/lib/server/supabase";

const createMinistrySchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres."),
  username: z.string().min(2, "El usuario debe tener al menos 2 caracteres."),
  sharedPassword: z.string().min(4, "La contraseña debe tener al menos 4 caracteres."),
  leaderPin: z.string().min(4, "El PIN del líder debe tener al menos 4 caracteres."),
});

// Helper to generate kebab-case IDs
function generateKebabId(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .replace(/[^a-z0-9]+/g, "-") // replace non-alphanumeric with -
    .replace(/(^-|-$)+/g, ""); // remove leading/trailing hyphens
}

export async function POST(request: Request) {
  try {
    const session = await readSessionFromCookie();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ ok: false, message: "Cuerpo de solicitud vacío o inválido." }, { status: 400 });
    }

    const parse = createMinistrySchema.safeParse(body);
    if (!parse.success) {
      return NextResponse.json({
        ok: false,
        message: parse.error.issues[0]?.message || "Datos del ministerio inválidos.",
      }, { status: 400 });
    }

    const { name, username, sharedPassword, leaderPin } = parse.data;
    const cleanUsername = username.trim().toLowerCase();

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "Supabase no está configurado para la creación de usuarios." },
        { status: 501 }
      );
    }

    // Check for duplicate username or name
    const { data: existing } = await supabase
      .from("ministries")
      .select("id, name, username")
      .or(`username.eq.${cleanUsername},name.eq.${name.trim()}`)
      .maybeSingle();

    if (existing) {
      const field = existing.username.toLowerCase() === cleanUsername ? "nombre de usuario" : "nombre de ministerio";
      return NextResponse.json(
        { ok: false, message: `Ya existe un ministerio registrado con ese ${field}.` },
        { status: 400 }
      );
    }

    // Generate unique kebab-case ID
    const id = generateKebabId(name);

    // Insert new ministry
    const { data, error } = await supabase
      .from("ministries")
      .insert({
        id,
        name: name.trim(),
        username: cleanUsername,
        shared_password: sharedPassword.trim(),
        leader_pin: leaderPin.trim(),
        leader_detailed_enabled: false,
      })
      .select("id, name, username, leader_detailed_enabled")
      .single();

    if (error) {
      return NextResponse.json({ ok: false, message: `Error en base de datos: ${error.message}` }, { status: 500 });
    }

    await logAuditEvent({
      actorName: session.displayName,
      actorRole: session.role,
      ministryId: data.id,
      action: "ministry_user_created",
      details: {
        ministryName: data.name,
        username: data.username,
      },
    });

    return NextResponse.json({
      ok: true,
      message: "Ministerio creado exitosamente.",
      ministry: {
        id: data.id,
        name: data.name,
        username: data.username,
        leaderDetailedEnabled: data.leader_detailed_enabled,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Error inesperado al crear el ministerio.",
      },
      { status: 500 }
    );
  }
}
