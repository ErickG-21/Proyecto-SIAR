import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { authorize } from "../../../lib/auth/authorization";
import { getTaxStrategy } from "../../../lib/patterns/tax-strategy";
import { orderStatusSubject } from "../../../lib/patterns/order-status-observers";

export const dynamic = "force-dynamic";
type InvoiceRequest = {
  orderId: string;
  paymentMethod: "EFECTIVO" | "TARJETA" | "TRANSFERENCIA";
  paidAmount: number;
  discount?: number;
};

function isInvoiceRequest(value: unknown): value is InvoiceRequest {
  if (!value || typeof value !== "object") return false;
  if (
    !("orderId" in value) ||
    typeof value.orderId !== "string" ||
    !("paymentMethod" in value) ||
    typeof value.paymentMethod !== "string" ||
    !["EFECTIVO", "TARJETA", "TRANSFERENCIA"].includes(value.paymentMethod) ||
    !("paidAmount" in value) ||
    typeof value.paidAmount !== "number" ||
    !Number.isFinite(value.paidAmount)
  ) {
    return false;
  }
  return !("discount" in value) || typeof value.discount === "number";
}

export async function GET(request: Request) {
  const access = await authorize(request, ["ADMIN", "CASHIER"]);
  if (access.response) return access.response;
  const invoices = await prisma.invoice.findMany({
    include: { order: { include: { items: { include: { product: { select: { name: true } } } } } } },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(invoices);
}

export async function POST(request: Request) {
  const access = await authorize(request, ["ADMIN", "CASHIER"]);
  if (access.response) return access.response;
  const body: unknown = await request.json().catch(() => null);
  if (!isInvoiceRequest(body)) {
    return NextResponse.json({ message: "Completa los datos de facturación." }, { status: 400 });
  }
  const discount = "discount" in body ? body.discount : 0;
  if (typeof discount !== "number" || !Number.isFinite(discount) || discount < 0) {
    return NextResponse.json({ message: "El descuento no puede ser negativo." }, { status: 400 });
  }

  const result = await prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({
      where: { id: body.orderId },
      include: { invoices: true, items: { include: { product: true } } }
    });
    if (!order) return { error: "NOT_FOUND" as const };
    if (order.invoices.length || order.status === "INVOICED") return { error: "ALREADY_INVOICED" as const };
    if (order.status !== "DELIVERED") return { error: "NOT_DELIVERED" as const };

    const subtotal = Number(order.total);
    const amounts = getTaxStrategy().calculate(subtotal, discount);
    if (discount > subtotal + amounts.tax) return { error: "DISCOUNT_TOO_LARGE" as const };
    if (body.paidAmount < amounts.total) return { error: "UNDERPAID" as const };

    const invoice = await transaction.invoice.create({
      data: {
        orderId: order.id,
        subtotal,
        tax: amounts.tax,
        discount,
        total: amounts.total,
        paymentMethod: body.paymentMethod,
        paidAmount: body.paidAmount,
        changeAmount: Math.round((body.paidAmount - amounts.total + Number.EPSILON) * 100) / 100
      },
      include: { order: { include: { items: { include: { product: true } } } } }
    });
    await transaction.order.update({ where: { id: order.id }, data: { status: "INVOICED" } });
    await orderStatusSubject.notify({
      orderId: order.id,
      orderNumber: order.number,
      previousStatus: order.status,
      newStatus: "INVOICED",
      changedById: access.user.id
    }, transaction);
    return { invoice };
  });

  if ("invoice" in result) return NextResponse.json(result.invoice, { status: 201 });
  switch (result.error) {
    case "NOT_FOUND":
      return NextResponse.json({ message: "Pedido no encontrado." }, { status: 404 });
    case "ALREADY_INVOICED":
      return NextResponse.json({ message: "Este pedido ya fue facturado." }, { status: 409 });
    case "NOT_DELIVERED":
      return NextResponse.json({ message: "Solo se pueden facturar pedidos entregados." }, { status: 409 });
    case "DISCOUNT_TOO_LARGE":
      return NextResponse.json({ message: "El descuento no puede superar el total." }, { status: 400 });
    case "UNDERPAID":
      return NextResponse.json({ message: "El monto recibido es menor al total." }, { status: 400 });
  }
}
