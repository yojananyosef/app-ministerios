import { NextResponse } from "next/server";
import { MINISTRIES } from "@/lib/survey-data";
import { getSupabaseAdminClient } from "@/lib/server/supabase";

export async function GET() {
  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json({
      ok: true,
      ministries: MINISTRIES.map((item) => ({ id: item.id, name: item.name })),
      source: "fallback",
    });
  }

  const { data, error } = await supabase
    .from("ministries")
    .select("id,name")
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json(
      {
        ok: true,
        ministries: MINISTRIES.map((item) => ({ id: item.id, name: item.name })),
        source: "fallback",
      },
      { status: 200 },
    );
  }

  return NextResponse.json({
    ok: true,
    ministries: data ?? [],
    source: "supabase",
  });
}
