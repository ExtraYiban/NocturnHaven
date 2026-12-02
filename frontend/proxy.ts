import { NextResponse, type NextRequest } from "next/server";

interface SessionPayload {
  role?: string;
  exp?: number;
}

function getBackendOrigin(): string {
  return (
    process.env.API_INTERNAL_ORIGIN ??
    process.env.BACKEND_ORIGIN ??
    "http://localhost:8000"
  ).replace(/\/+$/, "");
}

function decodeSession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
    return JSON.parse(decoded) as SessionPayload;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/api/health") {
    return NextResponse.next();
  }

  // Rewrite /api/* secara dinamis saat runtime agar satu image Docker
  // dapat diarahkan ke BACKEND_ORIGIN mana pun tanpa rebuild.
  if (pathname.startsWith("/api/")) {
    const target = new URL(`${pathname}${search}`, getBackendOrigin());
    return NextResponse.rewrite(target);
  }

  const rawToken = request.cookies.get("hotel_session")?.value;
  const session = decodeSession(rawToken);
  // Cookie kedaluwarsa tidak boleh dianggap sebagai sesi aktif, kalau tidak
  // /login dan /register akan terus dialihkan ke /admin meski sesi sudah berakhir.
  const isExpired = Boolean(
    session && typeof session.exp === "number" && session.exp <= Math.floor(Date.now() / 1000),
  );
  const token = rawToken && !isExpired ? rawToken : undefined;
  const role = session?.role ?? null;
  const destination = `${pathname}${search}`;

  const respond = (response: NextResponse) => {
    if (rawToken && isExpired) response.cookies.delete("hotel_session");
    return response;
  };

  if (pathname.startsWith("/admin")) {
    if (!token) {
      return respond(
        NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(destination)}`, request.url)),
      );
    }
    if (role && role !== "ADMIN") {
      return respond(NextResponse.redirect(new URL("/rooms", request.url)));
    }
  }

  if (
    (pathname.startsWith("/booking") ||
      pathname.startsWith("/bookings") ||
      pathname.startsWith("/my-bookings")) &&
    !token
  ) {
    return respond(
      NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(destination)}`, request.url)),
    );
  }

  if ((pathname === "/login" || pathname === "/register") && role === "ADMIN" && token) {
    return respond(NextResponse.redirect(new URL("/admin", request.url)));
  }

  return respond(NextResponse.next());
}

export const config = {
  matcher: [
    "/api/v1/:path*",
    "/admin/:path*",
    "/booking/:path*",
    "/bookings/:path*",
    "/my-bookings/:path*",
    "/login",
    "/register",
  ],
};
