import { NextResponse } from "next/server";
import { readSessionFromCookie } from "@/lib/server/session";

export async function GET() {
  const session = await readSessionFromCookie();
  if (!session) {
    return NextResponse.json({ ok: false, session: null }, { status: 401 });
  }

  return NextResponse.json({ ok: true, session });
}
