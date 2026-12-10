import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { authorize } from "../../../lib/auth/authorization";

export async function GET(request: Request) {
  const access = await authorize(request);
  if (access.response) return access.response;
  const notifications = await prisma.notification.findMany({
    where: { userId: access.user.id },
    orderBy: { createdAt: "desc" },
    take: 30
  });
  return NextResponse.json(notifications);
}
