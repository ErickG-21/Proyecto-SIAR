import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  if (process.env.NODE_ENV !== "production") return NextResponse.next();
  if (request.nextUrl.pathname === "/api/health") return NextResponse.next();

  const username = process.env.DEMO_GATE_USER;
  const password = process.env.DEMO_GATE_PASSWORD;
  if (!username || !password) {
    return new NextResponse("La clave de acceso de la demo no está configurada.", { status: 503 });
  }

  const expected = `Basic ${btoa(`${username}:${password}`)}`;
  if (request.headers.get("authorization") !== expected) {
    return new NextResponse("Autenticación requerida.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="SIAR demo", charset="UTF-8"' }
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
