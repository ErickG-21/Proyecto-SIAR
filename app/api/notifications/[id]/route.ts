import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { authorize } from "../../../../lib/auth/authorization";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const access = await authorize(request);
  if (access.response) return access.response;
  const notification = await prisma.notification.findFirst({
    where: { id: params.id, userId: access.user.id }
  });
  if (!notification) return NextResponse.json({ message: "Notificación no encontrada." }, { status: 404 });

  const updated = await prisma.notification.update({
    where: { id: notification.id },
    data: { readAt: notification.readAt ?? new Date() }
  });
  return NextResponse.json(updated);
}
