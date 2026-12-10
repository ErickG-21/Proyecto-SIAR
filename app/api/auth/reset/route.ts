import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { hashPassword } from "../../../../lib/auth/password";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    !("token" in body) ||
    typeof body.token !== "string" ||
    !("password" in body) ||
    typeof body.password !== "string"
  ) {
    return NextResponse.json({ message: "El enlace o la contraseña no son válidos." }, { status: 400 });
  }
  if (body.password.length < 10 || body.password.length > 128) {
    return NextResponse.json({ message: "La contraseña debe tener entre 10 y 128 caracteres." }, { status: 400 });
  }

  const newPassword = body.password;
  const tokenHash = createHash("sha256").update(body.token).digest("hex");
  const now = new Date();
  const result = await prisma.$transaction(async (transaction) => {
    const resetToken = await transaction.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
      select: { id: true, userId: true }
    });
    if (!resetToken) return false;

    await transaction.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash: await hashPassword(newPassword), authVersion: { increment: 1 } }
    });
    await transaction.passwordResetToken.updateMany({
      where: { userId: resetToken.userId, usedAt: null },
      data: { usedAt: now }
    });
    return true;
  });

  if (!result) {
    return NextResponse.json({ message: "El enlace venció o ya fue utilizado." }, { status: 400 });
  }
  return NextResponse.json({ message: "Contraseña actualizada. Ya puedes iniciar sesión." });
}
