import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { authorize } from "../../../lib/auth/authorization";
import { hashPassword } from "../../../lib/auth/password";

export async function GET(request: Request) {
  const access = await authorize(request, ["ADMIN"]);
  if (access.response) return access.response;
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true }
  });

  return NextResponse.json(users);
}

export async function POST(request: Request) {
  const access = await authorize(request, ["ADMIN"]);
  if (access.response) return access.response;
  const body: unknown = await request.json().catch(() => null);

  if (
    !body ||
    typeof body !== "object" ||
    !("name" in body) ||
    !("email" in body) ||
    !("password" in body) ||
    !("role" in body) ||
    typeof body.name !== "string" ||
    typeof body.email !== "string" ||
    typeof body.password !== "string" ||
    (body.role !== "ADMIN" && body.role !== "WAITER" && body.role !== "CASHIER" && body.role !== "COOK")
  ) {
    return NextResponse.json({ message: "Completa todos los campos correctamente." }, { status: 400 });
  }

  if (body.name.trim().length < 2 || body.password.length < 10 || body.password.length > 128) {
    return NextResponse.json(
      { message: "El nombre debe tener al menos 2 caracteres y la contraseña entre 10 y 128." },
      { status: 400 }
    );
  }

  try {
    const user = await prisma.user.create({
      data: {
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        passwordHash: await hashPassword(body.password),
        role: body.role
      },
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true }
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ message: "Ya existe un usuario con ese correo." }, { status: 409 });
    }
    throw error;
  }
}
