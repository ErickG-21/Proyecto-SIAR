import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { isPasswordResetEmailConfigured, sendPasswordResetEmail } from "../../../../lib/email/password-reset";

const genericMessage = "Si el correo está registrado, recibirás un enlace para restablecer la contraseña.";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("email" in body) || typeof body.email !== "string") {
    return NextResponse.json({ message: "Ingresa un correo electrónico válido." }, { status: 400 });
  }
  if (!isPasswordResetEmailConfigured()) {
    return NextResponse.json(
      { message: "La recuperación por correo no está configurada. Contacta al administrador." },
      { status: 503 }
    );
  }

  const email = body.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, active: true }
  });
  if (!user || !user.active) return NextResponse.json({ message: genericMessage });

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await prisma.$transaction(async (transaction) => {
    await transaction.passwordResetToken.deleteMany({
      where: { userId: user.id, usedAt: null }
    });
    await transaction.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt }
    });
  });

  try {
    await sendPasswordResetEmail(user.email, token);
  } catch (error) {
    await prisma.passwordResetToken.deleteMany({ where: { tokenHash } });
    console.error("No se pudo enviar el correo de recuperación.", error);
    return NextResponse.json({ message: genericMessage });
  }

  return NextResponse.json({ message: genericMessage });
}
