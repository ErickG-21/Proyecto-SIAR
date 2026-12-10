import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { authorize } from "../../../../lib/auth/authorization";

const RESERVATION_WINDOW_MS = 2 * 60 * 60 * 1000;

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const access = await authorize(request, ["ADMIN", "WAITER"]);
  if (access.response) return access.response;
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "Datos de reserva inválidos." }, { status: 400 });
  }

  const existing = await prisma.reservation.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ message: "Reserva no encontrada." }, { status: 404 });

  const data: {
    customerName?: string;
    phone?: string | null;
    tableNumber?: number;
    partySize?: number;
    reservationDate?: Date;
    status?: string;
    notes?: string | null;
  } = {};
  if ("customerName" in body) {
    if (typeof body.customerName !== "string" || body.customerName.trim().length < 2) {
      return NextResponse.json({ message: "El nombre del cliente no es válido." }, { status: 400 });
    }
    data.customerName = body.customerName.trim();
  }
  if ("phone" in body) {
    if (body.phone !== null && typeof body.phone !== "string") {
      return NextResponse.json({ message: "El teléfono no es válido." }, { status: 400 });
    }
    data.phone = typeof body.phone === "string" ? body.phone.trim() || null : null;
  }
  if ("tableNumber" in body) {
    if (typeof body.tableNumber !== "number" || !Number.isInteger(body.tableNumber) || body.tableNumber < 1) {
      return NextResponse.json({ message: "El número de mesa no es válido." }, { status: 400 });
    }
    data.tableNumber = body.tableNumber;
  }
  if ("partySize" in body) {
    if (typeof body.partySize !== "number" || !Number.isInteger(body.partySize) || body.partySize < 1) {
      return NextResponse.json({ message: "La cantidad de comensales no es válida." }, { status: 400 });
    }
    data.partySize = body.partySize;
  }
  if ("reservationDate" in body) {
    if (typeof body.reservationDate !== "string") {
      return NextResponse.json({ message: "La fecha y hora no son válidas." }, { status: 400 });
    }
    const reservationDate = new Date(body.reservationDate);
    if (Number.isNaN(reservationDate.getTime()) || reservationDate.getTime() <= Date.now()) {
      return NextResponse.json({ message: "La reserva debe tener una fecha futura válida." }, { status: 400 });
    }
    data.reservationDate = reservationDate;
  }
  if ("notes" in body) {
    if (body.notes !== null && typeof body.notes !== "string") {
      return NextResponse.json({ message: "Las notas no son válidas." }, { status: 400 });
    }
    data.notes = typeof body.notes === "string" ? body.notes.trim() || null : null;
  }
  if ("status" in body) {
    if (body.status !== "CONFIRMED" && body.status !== "CANCELLED") {
      return NextResponse.json({ message: "El estado de reserva no es válido." }, { status: 400 });
    }
    data.status = body.status;
  }
  if (!Object.keys(data).length) {
    return NextResponse.json({ message: "No hay cambios para guardar." }, { status: 400 });
  }

  const tableNumber = data.tableNumber ?? existing.tableNumber;
  const reservationDate = data.reservationDate ?? existing.reservationDate;
  const willBeActive = (data.status ?? existing.status) !== "CANCELLED";
  const changesAvailability = tableNumber !== existing.tableNumber ||
    reservationDate.getTime() !== existing.reservationDate.getTime() ||
    existing.status === "CANCELLED";
  if (willBeActive && changesAvailability && reservationDate.getTime() <= Date.now()) {
    return NextResponse.json({ message: "La reserva debe tener una fecha futura." }, { status: 400 });
  }
  if (willBeActive && changesAvailability) {
    const conflict = await prisma.reservation.findFirst({
      where: {
        tableNumber,
        status: { not: "CANCELLED" },
        id: { not: params.id },
        reservationDate: {
          gt: new Date(reservationDate.getTime() - RESERVATION_WINDOW_MS),
          lt: new Date(reservationDate.getTime() + RESERVATION_WINDOW_MS)
        }
      },
      select: { id: true }
    });
    if (conflict) {
      return NextResponse.json({ message: "La mesa ya está reservada dentro de ese bloque de dos horas." }, { status: 409 });
    }
  }

  const reservation = await prisma.reservation.update({ where: { id: params.id }, data });
  return NextResponse.json(reservation);
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const access = await authorize(request, ["ADMIN", "WAITER"]);
  if (access.response) return access.response;
  const existing = await prisma.reservation.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!existing) return NextResponse.json({ message: "Reserva no encontrada." }, { status: 404 });
  await prisma.reservation.update({ where: { id: params.id }, data: { status: "CANCELLED" } });
  return new NextResponse(null, { status: 204 });
}
