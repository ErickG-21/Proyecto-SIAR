import { NextResponse } from "next/server";
import type { OrderStatus, UserRole } from "@prisma/client";
import { prisma } from "../../../../lib/prisma";
import { authorize } from "../../../../lib/auth/authorization";
import { orderStatusSubject } from "../../../../lib/patterns/order-status-observers";

type RouteContext = { params: { id: string } };

const allowedTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  INVOICED: [],
  CANCELLED: []
};

export async function GET(request: Request, { params }: RouteContext) {
  const access = await authorize(request);
  if (access.response) return access.response;
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      statusHistory: {
        orderBy: { createdAt: "desc" },
        include: { changedBy: { select: { name: true, role: true } } }
      }
    }
  });
  if (!order) return NextResponse.json({ message: "Pedido no encontrado." }, { status: 404 });
  return NextResponse.json(order.statusHistory);
}

function canSetStatus(role: UserRole, status: OrderStatus): boolean {
  if (role === "ADMIN") return true;
  if (role === "COOK") return status === "PREPARING" || status === "READY";
  if (role === "WAITER") return status === "PREPARING" || status === "DELIVERED" || status === "CANCELLED";
  return false;
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const access = await authorize(request);
  if (access.response) return access.response;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "Datos de pedido inválidos." }, { status: 400 });
  }

  const hasEditableFields = ["items", "customer", "tableNumber"].some((key) => key in body);
  if (hasEditableFields && !["ADMIN", "WAITER"].includes(access.user.role)) {
    return NextResponse.json({ message: "No tienes permiso para modificar el pedido." }, { status: 403 });
  }
  const requestedStatus = "status" in body ? body.status : undefined;
  if (
    requestedStatus !== undefined &&
    (typeof requestedStatus !== "string" ||
      !["PENDING", "PREPARING", "READY", "DELIVERED", "CANCELLED"].includes(requestedStatus))
  ) {
    return NextResponse.json({ message: "Estado de pedido inválido." }, { status: 400 });
  }
  if (requestedStatus && !canSetStatus(access.user.role, requestedStatus as OrderStatus)) {
    return NextResponse.json({ message: "No tienes permiso para aplicar ese estado." }, { status: 403 });
  }

  const result = await prisma.$transaction(async (transaction) => {
    const existing = await transaction.order.findUnique({
      where: { id: params.id },
      include: { items: true }
    });
    if (!existing) return { error: "NOT_FOUND" as const };

    if (hasEditableFields && existing.status !== "PENDING") {
      return { error: "ORDER_LOCKED" as const };
    }
    if (
      requestedStatus &&
      requestedStatus !== existing.status &&
      !allowedTransitions[existing.status].includes(requestedStatus as OrderStatus)
    ) {
      return { error: "INVALID_TRANSITION" as const };
    }

    const data: {
      status?: OrderStatus;
      customer?: string | null;
      tableNumber?: number | null;
      total?: number;
    } = {};
    if ("customer" in body) {
      if (body.customer !== null && typeof body.customer !== "string") return { error: "INVALID_CUSTOMER" as const };
      data.customer = typeof body.customer === "string" ? body.customer.trim() || null : null;
    }
    if ("tableNumber" in body) {
      if (
        body.tableNumber !== null &&
        (typeof body.tableNumber !== "number" || !Number.isInteger(body.tableNumber) || body.tableNumber < 1)
      ) {
        return { error: "INVALID_TABLE" as const };
      }
      data.tableNumber = typeof body.tableNumber === "number" ? body.tableNumber : null;
    }

    let orderItems: { productId: string; quantity: number; unitPrice: number }[] | undefined;
    if ("items" in body) {
      if (!Array.isArray(body.items) || body.items.length === 0) return { error: "INVALID_ITEMS" as const };
      const requestedItems: { productId: string; quantity: number }[] = [];
      for (const item of body.items) {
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
          return { error: "INVALID_ITEMS" as const };
        }
        requestedItems.push({ productId: item.productId, quantity: item.quantity });
      }
      const products = await transaction.product.findMany({
        where: {
          id: { in: requestedItems.map((item) => item.productId) },
          available: true
        }
      });
      if (products.length !== new Set(requestedItems.map((item) => item.productId)).size) {
        return { error: "UNAVAILABLE_PRODUCT" as const };
      }
      orderItems = requestedItems.map((item) => ({
        ...item,
        unitPrice: Number(products.find((product) => product.id === item.productId)!.price)
      }));
      data.total = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    }
    if (requestedStatus) data.status = requestedStatus as OrderStatus;

    const updated = await transaction.order.update({
      where: { id: existing.id },
      data: {
        ...data,
        ...(orderItems
          ? {
              items: {
                deleteMany: {},
                create: orderItems.map((item) => ({
                  productId: item.productId,
                  quantity: item.quantity,
                  unitPrice: item.unitPrice
                }))
              }
            }
          : {})
      },
      include: { items: { include: { product: { select: { id: true, name: true } } } } }
    });

    if (requestedStatus && requestedStatus !== existing.status) {
      await orderStatusSubject.notify({
        orderId: existing.id,
        orderNumber: existing.number,
        previousStatus: existing.status,
        newStatus: requestedStatus as OrderStatus,
        changedById: access.user.id
      }, transaction);
    }
    return { order: updated };
  });

  if ("order" in result) return NextResponse.json(result.order);
  switch (result.error) {
    case "NOT_FOUND":
      return NextResponse.json({ message: "Pedido no encontrado." }, { status: 404 });
    case "ORDER_LOCKED":
      return NextResponse.json({ message: "Solo se pueden editar pedidos pendientes." }, { status: 409 });
    case "INVALID_TRANSITION":
      return NextResponse.json({ message: "Ese cambio de estado no está permitido." }, { status: 409 });
    case "INVALID_CUSTOMER":
      return NextResponse.json({ message: "El nombre del cliente no es válido." }, { status: 400 });
    case "INVALID_TABLE":
      return NextResponse.json({ message: "El número de mesa no es válido." }, { status: 400 });
    case "INVALID_ITEMS":
      return NextResponse.json({ message: "Agrega productos y cantidades válidas." }, { status: 400 });
    case "UNAVAILABLE_PRODUCT":
      return NextResponse.json({ message: "Uno o más productos no están disponibles." }, { status: 400 });
  }
}
