import { NextResponse } from "next/server";
import { z } from "zod";
import { activateRole, loginAccount } from "@/lib/auth";
import { logAuditEvent } from "@/lib/server/audit";
import {
  readPreAuthFromCookie,
  readPreAuthFromToken,
  SESSION_COOKIE_NAME,
  SESSION_PREAUTH_COOKIE_NAME,
  signPreAuth,
  signSession,
} from "@/lib/server/session";

const accountSchema = z.object({
  step: z.literal("account"),
  username: z.string().min(1),
  password: z.string().min(1),
  displayName: z.string().min(1),
});

const roleSchema = z.object({
  step: z.literal("role"),
  role: z.enum(["leader", "member"]),
  leaderPassword: z.string().optional(),
  preAuthToken: z.string().optional(),
});

const loginSchema = z.union([accountSchema, roleSchema]);

export async function POST(request: Request) {
  const parse = loginSchema.safeParse(await request.json());
  if (!parse.success) {
    return NextResponse.json({ ok: false, message: "Credenciales invalidas." }, { status: 400 });
  }

  if (parse.data.step === "account") {
    const result = await loginAccount(parse.data);
    if (!result.ok) {
      await logAuditEvent({
        actorName: parse.data.displayName,
        actorRole: "unknown",
        action: "account_login_failed",
        details: { username: parse.data.username },
      });
      return NextResponse.json({ ok: false, message: result.message }, { status: 401 });
    }

    if (result.stage === "admin-session") {
      const token = await signSession(result.session);
      const response = NextResponse.json({
        ok: true,
        stage: "done",
        session: result.session,
      });
      response.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      response.cookies.set(SESSION_PREAUTH_COOKIE_NAME, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: new Date(0),
      });
      await logAuditEvent({
        actorName: result.session.displayName,
        actorRole: result.session.role,
        ministryId: result.session.ministryId,
        action: "admin_login_success",
      });
      return response;
    }

    const preAuthToken = await signPreAuth(result.preAuth);
    const response = NextResponse.json({
      ok: true,
      stage: "role-selection",
      ministryName: result.preAuth.ministryName,
      preAuthToken,
    });
    response.cookies.set(SESSION_PREAUTH_COOKIE_NAME, preAuthToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 15,
    });

    await logAuditEvent({
      actorName: result.preAuth.displayName,
      actorRole: "preauth",
      ministryId: result.preAuth.ministryId,
      action: "ministry_account_login_success",
      details: { ministryName: result.preAuth.ministryName },
    });

    return response;
  }

  const preAuthFromCookie = await readPreAuthFromCookie();
  const preAuthFromBody = parse.data.preAuthToken
    ? await readPreAuthFromToken(parse.data.preAuthToken)
    : null;
  const preAuth = preAuthFromCookie ?? preAuthFromBody;

  if (!preAuth) {
    return NextResponse.json(
      { ok: false, message: "Sesion de acceso expirada. Vuelve a iniciar sesion." },
      { status: 401 },
    );
  }

  const roleResult = await activateRole({
    ministryId: preAuth.ministryId,
    displayName: preAuth.displayName,
    role: parse.data.role,
    leaderPassword: parse.data.leaderPassword,
  });

  if (!roleResult.ok) {
    await logAuditEvent({
      actorName: preAuth.displayName,
      actorRole: "preauth",
      ministryId: preAuth.ministryId,
      action: "role_activation_failed",
      details: { role: parse.data.role },
    });
    return NextResponse.json({ ok: false, message: roleResult.message }, { status: 401 });
  }

  const token = await signSession(roleResult.session);
  const response = NextResponse.json({
    ok: true,
    stage: "done",
    session: roleResult.session,
  });

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  response.cookies.set(SESSION_PREAUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });

  await logAuditEvent({
    actorName: roleResult.session.displayName,
    actorRole: roleResult.session.role,
    ministryId: roleResult.session.ministryId,
    action: "role_activation_success",
  });

  return response;
}
