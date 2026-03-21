import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { Role } from "@/lib/types";

const COOKIE_NAME = "ministerios_session";
const PREAUTH_COOKIE_NAME = "ministerios_preauth";
const DEFAULT_SECRET = "dev-secret-change-me";

export type SessionPayload = {
  ministryId: string;
  ministryName: string;
  role: Role;
  displayName: string;
};

export type PreAuthPayload = {
  ministryId: string;
  ministryName: string;
  displayName: string;
};

function getSecret() {
  const secret = process.env.SESSION_SECRET ?? DEFAULT_SECRET;
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function readSessionFromCookie(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const verified = await jwtVerify(token, getSecret());
    const payload = verified.payload as SessionPayload;
    if (!payload.role || !payload.ministryId || !payload.ministryName || !payload.displayName) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function signPreAuth(payload: PreAuthPayload): Promise<string> {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(getSecret());
}

export async function readPreAuthFromCookie(): Promise<PreAuthPayload | null> {
  const store = await cookies();
  const token = store.get(PREAUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  return readPreAuthFromToken(token);
}

export async function readPreAuthFromToken(token: string): Promise<PreAuthPayload | null> {
  if (!token) return null;

  try {
    const verified = await jwtVerify(token, getSecret());
    const payload = verified.payload as PreAuthPayload;
    if (!payload.ministryId || !payload.ministryName || !payload.displayName) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
export const SESSION_PREAUTH_COOKIE_NAME = PREAUTH_COOKIE_NAME;
