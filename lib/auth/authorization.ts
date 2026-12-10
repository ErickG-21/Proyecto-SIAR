import { NextResponse } from "next/server";
import type { UserRole } from "@prisma/client";
import { prisma } from "../prisma";
import { readSessionFromRequest, type SessionUser } from "./session";

export type AuthorizationResult =
  | { user: SessionUser; response: null }
  | { user: null; response: NextResponse };

export async function authorize(
  request: Request,
  allowedRoles?: readonly UserRole[]
): Promise<AuthorizationResult> {
  const sessionUser = readSessionFromRequest(request);
  if (!sessionUser) {
    return {
      user: null,
      response: NextResponse.json({ message: "Debes iniciar sesión." }, { status: 401 })
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { id: true, name: true, email: true, role: true, active: true, authVersion: true }
  });
  if (!user?.active || user.authVersion !== sessionUser.authVersion) {
    return {
      user: null,
      response: NextResponse.json({ message: "La sesión ya no es válida." }, { status: 401 })
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      response: NextResponse.json({ message: "No tienes permiso para esta acción." }, { status: 403 })
    };
  }

  const currentUser: SessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
  return { user: currentUser, response: null };
}
