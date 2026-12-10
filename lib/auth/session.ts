import { createHmac, timingSafeEqual } from "node:crypto";
import type { UserRole } from "@prisma/client";

export const SESSION_COOKIE = "siar_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export type SessionClaims = SessionUser & { authVersion: number; expiresAt: number };

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("SESSION_SECRET debe tener al menos 32 bytes.");
  }
  return secret;
}

function signature(payload: string): string {
  return createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

export function createSessionToken(user: SessionUser, authVersion: number): string {
  const payload: SessionClaims = {
    ...user,
    authVersion,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encodedPayload}.${signature(encodedPayload)}`;
}

export function readSessionToken(token: string | undefined): SessionClaims | null {
  if (!token) return null;
  const [encodedPayload, providedSignature, extra] = token.split(".");
  if (!encodedPayload || !providedSignature || extra) return null;

  const expectedSignature = Buffer.from(signature(encodedPayload));
  const actualSignature = Buffer.from(providedSignature);
  if (
    expectedSignature.length !== actualSignature.length ||
    !timingSafeEqual(expectedSignature, actualSignature)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as SessionClaims;
    if (
      typeof payload.id !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.email !== "string" ||
      !["ADMIN", "WAITER", "CASHIER", "COOK"].includes(payload.role) ||
      typeof payload.authVersion !== "number" ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      id: payload.id,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      authVersion: payload.authVersion,
      expiresAt: payload.expiresAt
    };
  } catch {
    return null;
  }
}

export function readSessionFromRequest(request: Request): SessionClaims | null {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));

  return readSessionToken(cookie?.slice(SESSION_COOKIE.length + 1));
}
