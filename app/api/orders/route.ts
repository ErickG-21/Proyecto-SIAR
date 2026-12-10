import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { authorize } from "../../../lib/auth/authorization";

type OrderItemInput = { productId: string; quantity: number };

function parseItems(value: unknown): OrderItemInput[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const parsed: OrderItemInput[] = [];
  for (const item of value) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("productId" in item) ||
      typeof item.productId !== "string" ||
      !("quantity" in item) ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    ) {
      return null;
    }
    parsed.push({ productId: item.productId, quantity: item.quantity });
  }
  return parsed;
}

export async function GET(request: Request) {
  const access = await authorize(request);
  if (access.response) return access.response;
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      waiter: { select: { name: true } },
      items: { include: { product: { select: { id: true, name: true } } } }
    }
  });
  return NextResponse.json(orders);
}

export async function POST(request: Request) {
  const access = await authorize(request, ["ADMIN", "WAITER"]);
  if (access.response) return access.response;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("items" in body)) {
    return NextResponse.json({ message: "Agrega al menos un producto al pedido." }, { status: 400 });
  }

  const items = parseItems(body.items);
  if (!items) {
    return NextResponse.json({ message: "El detalle del pedido no es válido." }, { status: 400 });
  }
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((item) => item.productId) }, available: true }
  });
  if (products.length !== new Set(items.map((item) => item.productId)).size) {
    return NextResponse.json({ message: "Uno o más productos no están disponibles." }, { status: 400 });
  }
  if (
    "tableNumber" in body &&
    body.tableNumber !== null &&
    (typeof body.tableNumber !== "number" || !Number.isInteger(body.tableNumber) || body.tableNumber < 1)
  ) {
    return NextResponse.json({ message: "El número de mesa no es válido." }, { status: 400 });
  }
  if ("customer" in body && body.customer !== null && typeof body.customer !== "string") {
    return NextResponse.json({ message: "El nombre del cliente no es válido." }, { status: 400 });
  }

  const total = items.reduce((sum, item) => {
    const product = products.find((current) => current.id === item.productId);
    return sum + Number(product?.price ?? 0) * item.quantity;
  }, 0);
  const order = await prisma.order.create({
    data: {
      waiterId: access.user.id,
      tableNumber: "tableNumber" in body && typeof body.tableNumber === "number" ? body.tableNumber : null,
      customer: "customer" in body && typeof body.customer === "string" ? body.customer.trim() || null : null,
      total,
      items: {
        create: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: products.find((product) => product.id === item.productId)!.price
        }))
      }
    },
    include: { items: { include: { product: { select: { id: true, name: true } } } } }
  });
  return NextResponse.json(order, { status: 201 });
}
