import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { authorize } from "../../../lib/auth/authorization";

const RESERVATION_WINDOW_MS = 2 * 60 * 60 * 1000;

function isValidReservationDate(value: Date): boolean {
  return !Number.isNaN(value.getTime()) && value.getTime() > Date.now();
}

async function findTableConflict(tableNumber: number, date: Date, excludeId?: string) {
  return prisma.reservation.findFirst({
    where: {
      tableNumber,
      status: { not: "CANCELLED" },
      reservationDate: {
        gt: new Date(date.getTime() - RESERVATION_WINDOW_MS),
        lt: new Date(date.getTime() + RESERVATION_WINDOW_MS)
      },
      ...(excludeId ? { id: { not: excludeId } } : {})
    },
    select: { id: true }
  });
}

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await authorize(request, ["ADMIN", "WAITER"]);
  if (access.response) return access.response;
  const date = new URL(request.url).searchParams.get("date");
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ message: "La fecha de consulta no es válida." }, { status: 400 });
  }
  const reservations = await prisma.reservation.findMany({
    where: date ? {
      reservationDate: {
        gte: new Date(`${date}T00:00:00.000Z`),
        lt: new Date(`${date}T23:59:59.999Z`)
      }
    } : undefined,
    orderBy: [{ reservationDate: "asc" }, { tableNumber: "asc" }]
  });
  return NextResponse.json(reservations);
}

export async function POST(request: Request) {
  const access = await authorize(request, ["ADMIN", "WAITER"]);
  if (access.response) return access.response;
  const body: unknown = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    !("customerName" in body) ||
    typeof body.customerName !== "string" ||
    !("tableNumber" in body) ||
    typeof body.tableNumber !== "number" ||
    !("partySize" in body) ||
    typeof body.partySize !== "number" ||
    !("reservationDate" in body) ||
    typeof body.reservationDate !== "string"
  ) {
    return NextResponse.json({ message: "Completa los datos de la reserva." }, { status: 400 });
  }
  const reservationDate = new Date(body.reservationDate);
  if (
    body.customerName.trim().length < 2 ||
    !Number.isInteger(body.tableNumber) ||
    body.tableNumber < 1 ||
    !Number.isInteger(body.partySize) ||
    body.partySize < 1 ||
    !isValidReservationDate(reservationDate)
  ) {
    return NextResponse.json({ message: "Los datos de la reserva no son válidos." }, { status: 400 });
  }
  const conflict = await findTableConflict(body.tableNumber, reservationDate);
  if (conflict) {
    return NextResponse.json({ message: "La mesa ya está reservada dentro de ese bloque de dos horas." }, { status: 409 });
  }

  const reservation = await prisma.reservation.create({
    data: {
      customerName: body.customerName.trim(),
      phone: "phone" in body && typeof body.phone === "string" ? body.phone.trim() || null : null,
      tableNumber: body.tableNumber,
      partySize: body.partySize,
      reservationDate,
      notes: "notes" in body && typeof body.notes === "string" ? body.notes.trim() || null : null
    }
  });
  return NextResponse.json(reservation, { status: 201 });
}
