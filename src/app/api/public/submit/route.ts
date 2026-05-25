import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/server/supabase";
import { logAuditEvent } from "@/lib/server/audit";

const fileSchema = z.object({
  name: z.string(),
  size: z.number(),
  type: z.string(),
  content: z.string(), // Base64 representation
});

const submitSchema = z.object({
  formType: z.enum(["stand_inscription", "new_ministry", "project_postulation"]),
  data: z.record(z.string(), z.any()),
  files: z.array(fileSchema).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { ok: false, message: "Cuerpo de solicitud vacío o inválido." },
        { status: 400 }
      );
    }

    const parse = submitSchema.safeParse(body);
    if (!parse.success) {
      return NextResponse.json(
        { ok: false, message: "Payload inválido.", issues: parse.error.issues },
        { status: 400 }
      );
    }

    const { formType, data, files = [] } = parse.data;

    // Additional backend validations per form type
    if (formType === "stand_inscription") {
      if (!data.ministry || !data.manager_name || !data.phone || !data.email || !data.workshop_attendance) {
        return NextResponse.json(
          { ok: false, message: "Faltan campos obligatorios para la inscripción de stand." },
          { status: 400 }
        );
      }
      if (files.length === 0) {
        return NextResponse.json(
          { ok: false, message: "Es obligatorio subir el comprobante de pago." },
          { status: 400 }
        );
      }
    } else if (formType === "new_ministry") {
      if (
        !data.ministry_name ||
        !data.leader_name ||
        !data.email ||
        !data.region ||
        !data.comuna ||
        !data.phone ||
        !data.concept_definition ||
        !data.ministry_description
      ) {
        return NextResponse.json(
          { ok: false, message: "Faltan campos obligatorios para el registro de nuevo ministerio." },
          { status: 400 }
        );
      }
    } else if (formType === "project_postulation") {
      if (
        !data.ministry_name ||
        !data.leader_name ||
        !data.phone ||
        !data.project_description ||
        !data.project_objectives ||
        !data.mission_contribution ||
        data.agreement !== true
      ) {
        return NextResponse.json(
          { ok: false, message: "Faltan campos obligatorios para la postulación de proyecto." },
          { status: 400 }
        );
      }
      // Calendar and cost sheet are mandatory
      const hasCalendar = files.some((f) => f.name.includes("calendario") || f.type.startsWith("image/") || f.type === "application/pdf" || files.length >= 2);
      if (files.length < 2) {
        return NextResponse.json(
          { ok: false, message: "Debes cargar tanto el calendario como la ficha de costos." },
          { status: 400 }
        );
      }
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      // Mock persistence if Supabase isn't configured (useful for development)
      return NextResponse.json({
        ok: true,
        persisted: false,
        message: "Simulación exitosa. Supabase no está configurado localmente.",
        data: { formType, data, filesCount: files.length },
      });
    }

    const { error } = await supabase.from("public_submissions").insert({
      form_type: formType,
      data: data,
      files: files.map(f => ({
        name: f.name,
        size: f.size,
        type: f.type,
        // Save metadata and a sliced/safe content or keep the full base64
        // Note: For storage reasons, base64 is saved directly in JSONB
        content: f.content
      })),
    });

    if (error) {
      return NextResponse.json(
        { ok: false, message: `Error al guardar en base de datos: ${error.message}` },
        { status: 500 }
      );
    }

    // Log the submission event anonymously or as 'public_user'
    await logAuditEvent({
      actorName: data.manager_name || data.leader_name || "Usuario Público",
      actorRole: "member",
      ministryId: undefined,
      action: `public_form_submitted_${formType}`,
      details: {
        submitted_by: data.email || "Anonimo",
        files_attached: files.length
      },
    }).catch(() => null); // Silently proceed if audit logging fails

    return NextResponse.json({
      ok: true,
      persisted: true,
      message: "Formulario enviado y guardado exitosamente.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? `Error inesperado al procesar formulario: ${error.message}`
            : "Error inesperado al procesar formulario.",
      },
      { status: 500 }
    );
  }
}
