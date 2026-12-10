import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { authorize } from "../../../../lib/auth/authorization";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const access = await authorize(request, ["ADMIN"]);
  if (access.response) return access.response;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ message: "Datos de producto inválidos." }, { status: 400 });

  const data: Record<string, unknown> = {};
  if ("name" in body) {
    if (typeof body.name !== "string" || body.name.trim().length < 2) return NextResponse.json({ message: "El nombre debe tener al menos 2 caracteres." }, { status: 400 });
    data.name = body.name.trim();
  }
  if ("description" in body) data.description = typeof body.description === "string" ? body.description.trim() : null;
  if ("price" in body) {
    if (typeof body.price !== "number" || body.price <= 0) return NextResponse.json({ message: "El precio debe ser mayor a cero." }, { status: 400 });
    data.price = body.price;
  }
  if ("category" in body) {
    if (!["FOOD", "DRINK", "DESSERT"].includes(String(body.category))) return NextResponse.json({ message: "Categoría inválida." }, { status: 400 });
    data.category = body.category;
  }
  if ("available" in body) {
    if (typeof body.available !== "boolean") return NextResponse.json({ message: "Disponibilidad inválida." }, { status: 400 });
    data.available = body.available;
  }
  if (Object.keys(data).length === 0) return NextResponse.json({ message: "No hay cambios para guardar." }, { status: 400 });

  const product = await prisma.product.update({ where: { id: params.id }, data });
  return NextResponse.json(product);
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const access = await authorize(request, ["ADMIN"]);
  if (access.response) return access.response;
  await prisma.product.delete({ where: { id: params.id } });
  return new NextResponse(null, { status: 204 });
}
