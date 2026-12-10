import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const invoices = await prisma.invoice.findMany({
    include: { order: { include: { items: { include: { product: { select: { name: true } } } } } } },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(invoices);
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" ||
      !("orderId" in body) || typeof body.orderId !== "string" ||
      !("paymentMethod" in body) || typeof body.paymentMethod !== "string" ||
      !("paidAmount" in body) || typeof body.paidAmount !== "number") {
    return NextResponse.json({ message: "Completa los datos de facturación." }, { status: 400 });
  }
  const discount = "discount" in body && typeof body.discount === "number" && body.discount >= 0 ? body.discount : 0;
  const order = await prisma.order.findUnique({ where: { id: body.orderId }, include: { invoices: true } });
  if (!order) return NextResponse.json({ message: "Pedido no encontrado." }, { status: 404 });
  if (order.invoices.length) return NextResponse.json({ message: "Este pedido ya fue facturado." }, { status: 409 });
  const subtotal = Number(order.total);
  const tax = subtotal * 0.19;
  const total = subtotal + tax - discount;
  if (discount > subtotal + tax) return NextResponse.json({ message: "El descuento no puede superar el total." }, { status: 400 });
  if (body.paidAmount < total) return NextResponse.json({ message: "El monto recibido es menor al total." }, { status: 400 });

  const invoice = await prisma.invoice.create({
    data: {
      orderId: order.id,
      subtotal,
      tax,
      discount,
      total,
      paymentMethod: body.paymentMethod,
      paidAmount: body.paidAmount,
      changeAmount: body.paidAmount - total
    },
    include: { order: { include: { items: { include: { product: true } } } } }
  });
  await prisma.order.update({ where: { id: order.id }, data: { status: "INVOICED" } });
  return NextResponse.json(invoice, { status: 201 });
}
