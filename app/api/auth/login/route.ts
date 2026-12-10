import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { verifyPassword, hashPassword } from "../../../../lib/auth/password";
import {
  createSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS
} from "../../../../lib/auth/session";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);

  if (
    !body ||
    typeof body !== "object" ||
    !("email" in body) ||
    !("password" in body) ||
    typeof body.email !== "string" ||
    typeof body.password !== "string" ||
    body.password.length > 128
  ) {
    return NextResponse.json({ message: "Solicitud inválida." }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  const passwordCheck = user
    ? await verifyPassword(body.password, user.passwordHash)
    : { valid: false, needsRehash: false };
  if (!user || !user.active || !passwordCheck.valid) {
    return NextResponse.json(
      { message: "Correo o contraseña incorrectos." },
      { status: 401 }
    );
  }

  if (passwordCheck.needsRehash) {
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(body.password) }
    });
  }

  const response = NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
  response.cookies.set(SESSION_COOKIE, createSessionToken(user, user.authVersion), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS
  });
  return response;
}
