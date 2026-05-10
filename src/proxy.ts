import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import crypto from "crypto";

export function proxy(request: NextRequest) {
  const uid = request.cookies.get("coach_uid")?.value;
  if (uid) return NextResponse.next();

  const response = NextResponse.next();
  response.cookies.set("coach_uid", crypto.randomUUID(), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365 * 2,
  });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|opengraph-image).*)"],
};
