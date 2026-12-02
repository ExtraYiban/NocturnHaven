import { NextResponse, type NextRequest } from "next/server";

import { getInternalApiBase } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const deep = request.nextUrl.searchParams.get("deep") === "1";
  if (!deep) {
    return NextResponse.json({ status: "ok", service: "frontend" });
  }

  try {
    const response = await fetch(`${getInternalApiBase()}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) {
      return NextResponse.json(
        { status: "degraded", service: "frontend", backend: "unhealthy" },
        { status: 503 },
      );
    }
    return NextResponse.json({ status: "ok", service: "frontend", backend: "ok" });
  } catch {
    return NextResponse.json(
      { status: "degraded", service: "frontend", backend: "unreachable" },
      { status: 503 },
    );
  }
}
