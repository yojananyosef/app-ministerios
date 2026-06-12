import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import type { Role } from "@/lib/types";

type SessionPayload = {
  role?: Role;
  ministryId?: string;
  ministryName?: string;
  displayName?: string;
};

const SESSION_COOKIE_NAME = "ministerios_session";

function getSecret() {
  const secret = process.env.SESSION_SECRET ?? "dev-secret-change-me";
  return new TextEncoder().encode(secret);
}

async function readSession(request: NextRequest): Promise<SessionPayload | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const verified = await jwtVerify(token, getSecret());
    return verified.payload as SessionPayload;
  } catch {
    return null;
  }
}

function deny(request: NextRequest, status: number, message: string) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ ok: false, message }, { status });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/acceso";
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest) {
  const session = await readSession(request);
  const path = request.nextUrl.pathname;

  const protectedPaths = ["/encuesta", "/resultado", "/admin", "/lider"];
  const protectedApi = [
    "/api/survey/submit",
    "/api/admin/export",
    "/api/dashboard/summary",
    "/api/admin/ministries-access",
    "/api/admin/ministries",
    "/api/admin/public-submissions",
    "/api/admin/survey-submissions",
    "/api/results/me",
  ];

  const needsAuth =
    protectedPaths.some((prefix) => path.startsWith(prefix)) ||
    protectedApi.some((prefix) => path.startsWith(prefix));

  if (!needsAuth) {
    return NextResponse.next();
  }

  if (!session?.role) {
    return deny(request, 401, "Sesion no valida.");
  }

  if (path.startsWith("/admin") && session.role !== "admin") {
    return deny(request, 403, "No autorizado para administrador.");
  }

  if (path.startsWith("/lider") && session.role !== "leader") {
    return deny(request, 403, "No autorizado para lider.");
  }

  if (path.startsWith("/api/admin/export") && session.role !== "admin" && session.role !== "leader") {
    return deny(request, 403, "Sin permisos de exportacion.");
  }

  if (
    path.startsWith("/api/dashboard/summary") &&
    session.role !== "admin" &&
    session.role !== "leader"
  ) {
    return deny(request, 403, "Sin permisos de dashboard.");
  }

  if (path.startsWith("/api/admin/ministries") && session.role !== "admin") {
    return deny(request, 403, "Sin permisos para gestionar ministerios.");
  }

  if (path.startsWith("/api/admin/public-submissions") && session.role !== "admin") {
    return deny(request, 403, "Sin permisos para ver respuestas publicas.");
  }

  if (path.startsWith("/api/admin/survey-submissions") && session.role !== "admin") {
    return deny(request, 403, "Sin permisos para gestionar respuestas de encuestas.");
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/encuesta/:path*",
    "/resultado/:path*",
    "/admin/:path*",
    "/lider/:path*",
    "/api/survey/submit",
    "/api/admin/export",
    "/api/dashboard/summary",
    "/api/admin/ministries-access",
    "/api/admin/ministries",
    "/api/admin/public-submissions",
    "/api/admin/survey-submissions",
    "/api/results/me",
  ],
};


