import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "Datos de usuario inválidos." }, { status: 400 });
  }

  const data: { name?: string; email?: string; password?: string; role?: "ADMIN" | "WAITER" | "CASHIER" | "COOK"; active?: boolean } = {};
  if ("name" in body) {
    if (typeof body.name !== "string" || body.name.trim().length < 2) return NextResponse.json({ message: "El nombre debe tener al menos 2 caracteres." }, { status: 400 });
    data.name = body.name.trim();
  }
  if ("email" in body) {
    if (typeof body.email !== "string" || !body.email.includes("@")) return NextResponse.json({ message: "Correo electrónico inválido." }, { status: 400 });
    data.email = body.email.trim().toLowerCase();
  }
  if ("password" in body) {
    if (typeof body.password !== "string" || body.password.length < 6) return NextResponse.json({ message: "La contraseña debe tener al menos 6 caracteres." }, { status: 400 });
    data.password = body.password;
  }
  if ("role" in body) {
    if (!["ADMIN", "WAITER", "CASHIER", "COOK"].includes(String(body.role))) return NextResponse.json({ message: "Rol inválido." }, { status: 400 });
    data.role = body.role as typeof data.role;
  }
  if ("active" in body) {
    if (typeof body.active !== "boolean") return NextResponse.json({ message: "Estado de usuario inválido." }, { status: 400 });
    data.active = body.active;
  }

  if (Object.keys(data).length === 0) return NextResponse.json({ message: "No hay cambios para guardar." }, { status: 400 });

  const user = await prisma.user.update({
    where: { id: params.id },
    data: {
      name: data.name,
      email: data.email,
      role: data.role,
      active: data.active,
      ...(data.password ? { passwordHash: data.password } : {})
    },
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true }
  });

  return NextResponse.json(user);
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  await prisma.user.delete({ where: { id: params.id } });
  return new NextResponse(null, { status: 204 });
}
