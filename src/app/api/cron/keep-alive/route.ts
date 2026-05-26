import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/server/supabase";

export async function GET() {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, message: "No se pudo inicializar el cliente de Supabase." },
      { status: 500 }
    );
  }
  
  // Hacemos una consulta super ligera a la tabla 'ministries' para activar la base de datos
  const { data, error } = await supabase.from("ministries").select("id").limit(1);
  
  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }
  
  return NextResponse.json({
    ok: true,
    msg: "Base de datos pingueada exitosamente.",
    dataCount: data?.length ?? 0
  });
}
