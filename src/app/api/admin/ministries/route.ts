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

const updateMinistrySchema = z.object({
  id: z.string().min(1),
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
      .select("id, name, username, shared_password, leader_pin, leader_detailed_enabled")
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
        sharedPassword: data.shared_password,
        leaderPin: data.leader_pin,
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

export async function PUT(request: Request) {
  try {
    const session = await readSessionFromCookie();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ ok: false, message: "Cuerpo de solicitud vacío o inválido." }, { status: 400 });
    }

    const parse = updateMinistrySchema.safeParse(body);
    if (!parse.success) {
      return NextResponse.json({
        ok: false,
        message: parse.error.issues[0]?.message || "Datos del ministerio inválidos.",
      }, { status: 400 });
    }

    const { id, name, username, sharedPassword, leaderPin } = parse.data;
    const cleanUsername = username.trim().toLowerCase();

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "Supabase no está configurado para la modificación de usuarios." },
        { status: 501 }
      );
    }

    // Check for duplicate username or name on OTHER ministries
    const { data: existing } = await supabase
      .from("ministries")
      .select("id, name, username")
      .neq("id", id)
      .or(`username.eq.${cleanUsername},name.eq.${name.trim()}`)
      .maybeSingle();

    if (existing) {
      const field = existing.username.toLowerCase() === cleanUsername ? "nombre de usuario" : "nombre de ministerio";
      return NextResponse.json(
        { ok: false, message: `Ya existe otro ministerio registrado con ese ${field}.` },
        { status: 400 }
      );
    }

    // Update ministry details (retaining leader_detailed_enabled)
    const { data, error } = await supabase
      .from("ministries")
      .update({
        name: name.trim(),
        username: cleanUsername,
        shared_password: sharedPassword.trim(),
        leader_pin: leaderPin.trim(),
      })
      .eq("id", id)
      .select("id, name, username, shared_password, leader_pin, leader_detailed_enabled")
      .single();

    if (error) {
      return NextResponse.json({ ok: false, message: `Error al actualizar en base de datos: ${error.message}` }, { status: 500 });
    }

    await logAuditEvent({
      actorName: session.displayName,
      actorRole: session.role,
      ministryId: id,
      action: "ministry_user_updated",
      details: {
        ministryName: data.name,
        username: data.username,
      },
    });

    return NextResponse.json({
      ok: true,
      message: "Ministerio modificado exitosamente.",
      ministry: {
        id: data.id,
        name: data.name,
        username: data.username,
        sharedPassword: data.shared_password,
        leaderPin: data.leader_pin,
        leaderDetailedEnabled: data.leader_detailed_enabled,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Error inesperado al modificar el ministerio.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await readSessionFromCookie();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ ok: false, message: "No autorizado." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ ok: false, message: "Falta el identificador del ministerio." }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "Supabase no está configurado para la eliminación de usuarios." },
        { status: 501 }
      );
    }

    // Get ministry name before deleting for audit logging
    const { data: ministry } = await supabase
      .from("ministries")
      .select("name")
      .eq("id", id)
      .maybeSingle();

    const ministryName = ministry?.name || id;

    // Delete ministry (will cascade delete survey_submissions and app_users due to foreign key)
    const { error } = await supabase
      .from("ministries")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ ok: false, message: `Error al eliminar de la base de datos: ${error.message}` }, { status: 500 });
    }

    await logAuditEvent({
      actorName: session.displayName,
      actorRole: session.role,
      ministryId: id,
      action: "ministry_user_deleted",
      details: {
        ministryName,
      },
    });

    return NextResponse.json({
      ok: true,
      message: "Ministerio eliminado exitosamente.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Error inesperado al eliminar el ministerio.",
      },
      { status: 500 }
    );
  }
}
