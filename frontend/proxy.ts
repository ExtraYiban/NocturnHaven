import { NextResponse, type NextRequest } from "next/server";

function roleFromToken(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
    return (JSON.parse(decoded) as { role?: string }).role ?? null;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get("hotel_session")?.value;
  const role = roleFromToken(token);
  const destination = `${pathname}${search}`;

  if (pathname.startsWith("/admin")) {
    if (!token) {
      return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(destination)}`, request.url));
    }
    if (role && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/rooms", request.url));
    }
  }

  if ((pathname.startsWith("/booking") || pathname.startsWith("/bookings")) && !token) {
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(destination)}`, request.url));
  }

  if ((pathname === "/login" || pathname === "/register") && role === "ADMIN") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/booking/:path*", "/bookings/:path*", "/login", "/register"],
};
