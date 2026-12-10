import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("email" in body) || typeof body.email !== "string") {
    return NextResponse.json({ message: "Ingresa un correo electrónico válido." }, { status: 400 });
  }
  const email = body.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return NextResponse.json({ message: "Si el correo existe, recibirás instrucciones de recuperación." });

  const temporaryPassword = `SIAR${Math.random().toString(36).slice(-8)}`;
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: temporaryPassword } });
  return NextResponse.json({
    message: "Contraseña temporal generada.",
    temporaryPassword
  });
}
