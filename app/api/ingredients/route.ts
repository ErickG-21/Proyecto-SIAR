import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { authorize } from "../../../lib/auth/authorization";

export async function GET(request: Request) {
  const access = await authorize(request, ["ADMIN", "CASHIER", "COOK"]);
  if (access.response) return access.response;
  const ingredients = await prisma.ingredient.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(ingredients);
}

export async function POST(request: Request) {
  const access = await authorize(request, ["ADMIN", "COOK"]);
  if (access.response) return access.response;
  const body: unknown = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    !("name" in body) ||
    typeof body.name !== "string" ||
    !("currentStock" in body) ||
    typeof body.currentStock !== "number" ||
    !("minimumStock" in body) ||
    typeof body.minimumStock !== "number" ||
    !("unit" in body) ||
    typeof body.unit !== "string"
  ) {
    return NextResponse.json({ message: "Completa los datos del ingrediente." }, { status: 400 });
  }
  if (
    body.name.trim().length < 2 ||
    !Number.isFinite(body.currentStock) ||
    !Number.isFinite(body.minimumStock) ||
    body.currentStock < 0 ||
    body.minimumStock < 0 ||
    body.unit.trim().length < 1
  ) {
    return NextResponse.json({ message: "Revisa el nombre, las cantidades y la unidad." }, { status: 400 });
  }

  try {
    const ingredient = await prisma.ingredient.create({
      data: {
        name: body.name.trim(),
        currentStock: body.currentStock,
        minimumStock: body.minimumStock,
        unit: body.unit.trim()
      }
    });
    return NextResponse.json(ingredient, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ message: "Ya existe un ingrediente con ese nombre." }, { status: 409 });
    }
    throw error;
  }
}
