import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ message: "Datos de reserva inválidos." }, { status: 400 });
  const data: Record<string, unknown> = {};
  if ("customerName" in body && typeof body.customerName === "string") data.customerName = body.customerName.trim();
  if ("phone" in body && typeof body.phone === "string") data.phone = body.phone.trim();
  if ("tableNumber" in body && typeof body.tableNumber === "number") data.tableNumber = body.tableNumber;
  if ("partySize" in body && typeof body.partySize === "number") data.partySize = body.partySize;
  if ("reservationDate" in body && typeof body.reservationDate === "string") data.reservationDate = new Date(body.reservationDate);
  if ("status" in body && typeof body.status === "string") data.status = body.status;
  if ("notes" in body && typeof body.notes === "string") data.notes = body.notes.trim();
  if (!Object.keys(data).length) return NextResponse.json({ message: "No hay cambios para guardar." }, { status: 400 });
  const reservation = await prisma.reservation.update({ where: { id: params.id }, data });
  return NextResponse.json(reservation);
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  await prisma.reservation.update({ where: { id: params.id }, data: { status: "CANCELLED" } });
  return new NextResponse(null, { status: 204 });
}
