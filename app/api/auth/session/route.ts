import { NextResponse } from "next/server";
import { authorize } from "../../../../lib/auth/authorization";

export async function GET(request: Request) {
  const access = await authorize(request);
  if (access.response) return access.response;
  return NextResponse.json({ user: access.user });
}
