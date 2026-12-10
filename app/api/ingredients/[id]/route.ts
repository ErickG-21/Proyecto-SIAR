import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { authorize } from "../../../../lib/auth/authorization";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext) {
  const access = await authorize(request, ["ADMIN", "COOK"]);
  if (access.response) return access.response;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "Datos de ingrediente inválidos." }, { status: 400 });
  }

  const data: { name?: string; currentStock?: number; minimumStock?: number; unit?: string } = {};
  if ("name" in body) {
    if (typeof body.name !== "string" || body.name.trim().length < 2) {
      return NextResponse.json({ message: "El nombre debe tener al menos 2 caracteres." }, { status: 400 });
    }
    data.name = body.name.trim();
  }
  for (const field of ["currentStock", "minimumStock"] as const) {
    if (field in body) {
      const value = field === "currentStock" && "currentStock" in body
        ? body.currentStock
        : "minimumStock" in body ? body.minimumStock : undefined;
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
        return NextResponse.json({ message: "Las cantidades no pueden ser negativas." }, { status: 400 });
      }
      data[field] = value;
    }
  }
  if ("unit" in body) {
    if (typeof body.unit !== "string" || body.unit.trim().length < 1) {
      return NextResponse.json({ message: "La unidad no puede estar vacía." }, { status: 400 });
    }
    data.unit = body.unit.trim();
  }
  if (!Object.keys(data).length) {
    return NextResponse.json({ message: "No hay cambios para guardar." }, { status: 400 });
  }

  const ingredient = await prisma.ingredient.update({ where: { id: params.id }, data });
  return NextResponse.json(ingredient);
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const access = await authorize(request, ["ADMIN"]);
  if (access.response) return access.response;
  await prisma.ingredient.delete({ where: { id: params.id } });
  return new NextResponse(null, { status: 204 });
}
