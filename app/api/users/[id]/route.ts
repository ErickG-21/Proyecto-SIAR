import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { authorize } from "../../../../lib/auth/authorization";
import { hashPassword } from "../../../../lib/auth/password";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext) {
  const access = await authorize(request, ["ADMIN"]);
  if (access.response) return access.response;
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
    if (typeof body.password !== "string" || body.password.length < 10 || body.password.length > 128) return NextResponse.json({ message: "La contraseña debe tener entre 10 y 128 caracteres." }, { status: 400 });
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

  const existing = await prisma.user.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ message: "Usuario no encontrado." }, { status: 404 });
  if (params.id === access.user.id && data.role !== undefined && data.role !== "ADMIN") {
    return NextResponse.json({ message: "No puedes cambiar tu propio rol de administrador." }, { status: 400 });
  }
  const removesActiveAdmin = existing.role === "ADMIN" && existing.active &&
    (data.role !== undefined && data.role !== "ADMIN" || data.active === false);
  if (params.id === access.user.id && data.active === false) {
    return NextResponse.json({ message: "No puedes desactivar tu propia cuenta." }, { status: 400 });
  }
  if (removesActiveAdmin) {
    const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", active: true } });
    if (activeAdmins <= 1) {
      return NextResponse.json({ message: "Debe permanecer al menos un administrador activo." }, { status: 400 });
    }
  }

  const invalidateAccess = data.password !== undefined || data.email !== undefined || data.active === false;
  try {
    const user = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.user.update({
        where: { id: params.id },
        data: {
          name: data.name,
          email: data.email,
          role: data.role,
          active: data.active,
          ...(data.password ? { passwordHash: await hashPassword(data.password) } : {}),
          ...(invalidateAccess ? { authVersion: { increment: 1 } } : {})
        },
        select: { id: true, name: true, email: true, role: true, active: true, createdAt: true }
      });
      if (invalidateAccess) {
        await transaction.passwordResetToken.deleteMany({ where: { userId: params.id } });
      }
      return updated;
    });
    return NextResponse.json(user);
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ message: "Ya existe un usuario con ese correo." }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const access = await authorize(_request, ["ADMIN"]);
  if (access.response) return access.response;
  if (params.id === access.user.id) {
    return NextResponse.json({ message: "No puedes eliminar tu propia cuenta." }, { status: 400 });
  }
  const target = await prisma.user.findUnique({ where: { id: params.id }, select: { role: true, active: true } });
  if (!target) {
    return NextResponse.json({ message: "Usuario no encontrado." }, { status: 404 });
  }
  if (target.role === "ADMIN" && target.active) {
    const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", active: true } });
    if (activeAdmins <= 1) {
      return NextResponse.json({ message: "Debe permanecer al menos un administrador activo." }, { status: 400 });
    }
  }
  try {
    await prisma.user.delete({ where: { id: params.id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error) {
      if (error.code === "P2003") {
        return NextResponse.json(
          { message: "Este usuario tiene pedidos o registros asociados. Desactívalo para conservar el historial." },
          { status: 409 }
        );
      }
      if (error.code === "P2025") {
        return NextResponse.json({ message: "Usuario no encontrado." }, { status: 404 });
      }
    }
    throw error;
  }
}
