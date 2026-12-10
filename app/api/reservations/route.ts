import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date");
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
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" ||
      !("customerName" in body) || typeof body.customerName !== "string" ||
      !("tableNumber" in body) || typeof body.tableNumber !== "number" ||
      !("partySize" in body) || typeof body.partySize !== "number" ||
      !("reservationDate" in body) || typeof body.reservationDate !== "string") {
    return NextResponse.json({ message: "Completa los datos de la reserva." }, { status: 400 });
  }
  const reservationDate = new Date(body.reservationDate);
  if (body.customerName.trim().length < 2 || body.tableNumber < 1 || body.partySize < 1 || Number.isNaN(reservationDate.getTime())) {
    return NextResponse.json({ message: "Los datos de la reserva no son válidos." }, { status: 400 });
  }
  const conflict = await prisma.reservation.count({
    where: { tableNumber: body.tableNumber, reservationDate, status: { not: "CANCELLED" } }
  });
  if (conflict) return NextResponse.json({ message: "La mesa ya tiene una reserva para esa fecha y hora." }, { status: 409 });

  const reservation = await prisma.reservation.create({
    data: {
      customerName: body.customerName.trim(),
      phone: "phone" in body && typeof body.phone === "string" ? body.phone.trim() : null,
      tableNumber: body.tableNumber,
      partySize: body.partySize,
      reservationDate,
      notes: "notes" in body && typeof body.notes === "string" ? body.notes.trim() : null
    }
  });
  return NextResponse.json(reservation, { status: 201 });
}
