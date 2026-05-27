import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/server/supabase";

const uploadUrlSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  formType: z.enum(["stand_inscription", "new_ministry", "project_postulation"]),
});

function sanitizeFileName(name: string): string {
  return name
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .replace(/[^a-zA-Z0-9.-]+/g, "_"); // replace special chars with underscores
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ ok: false, message: "Cuerpo de solicitud vacío o inválido." }, { status: 400 });
    }

    const parse = uploadUrlSchema.safeParse(body);
    if (!parse.success) {
      return NextResponse.json({ ok: false, message: "Payload inválido para la carga." }, { status: 400 });
    }

    const { name, type, formType } = parse.data;

    const supabase = getSupabaseAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "Supabase no está configurado para almacenar archivos." },
        { status: 501 }
      );
    }

    const bucketName = "public_form_files";

    // Silently attempt to create the bucket in case it doesn't exist yet
    try {
      await supabase.storage.createBucket(bucketName, {
        public: true,
        fileSizeLimit: 10 * 1024 * 1024, // Limit to 10MB per file
      });
    } catch {
      // Ignore errors if the bucket already exists or cannot be created here
    }

    const cleanFileName = sanitizeFileName(name);
    const uniqueId = Math.random().toString(36).substring(2, 10);
    const timestamp = Date.now();
    const filePath = `${formType}/${timestamp}_${uniqueId}_${cleanFileName}`;

    // Create a signed upload URL that allows PUT requests directly from the client browser
    // This signed URL is authorized by the service role key, bypassing RLS constraints
    const { data, error } = await supabase.storage
      .from(bucketName)
      .createSignedUploadUrl(filePath);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { ok: false, message: `Error al generar la URL de carga: ${error?.message || "URL no devuelta"}` },
        { status: 500 }
      );
    }

    // Get the final public URL for this file
    const { data: publicData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    const publicUrl = publicData?.publicUrl || `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucketName}/${filePath}`;

    return NextResponse.json({
      ok: true,
      uploadUrl: data.signedUrl,
      publicUrl,
      filePath,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Error inesperado al generar URL de subida.",
      },
      { status: 500 }
    );
  }
}
