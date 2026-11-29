import { cookies } from "next/headers";
import { unstable_cache } from "next/cache";

import type { RoomType, User } from "./types";

const INTERNAL_ORIGIN =
  process.env.API_INTERNAL_ORIGIN ?? process.env.BACKEND_ORIGIN ?? "http://localhost:8000";
const BASE = `${INTERNAL_ORIGIN}/api/v1`;

export async function serverFetch<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  const jar = await cookies();
  const token = jar.get("hotel_session")?.value;
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Cookie: `hotel_session=${token}` } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) return null;
  return (await response.json()) as T;
}

export async function currentUser(): Promise<User | null> {
  return serverFetch<User>("/auth/me");
}

async function loadRoomTypes(): Promise<RoomType[]> {
  const response = await fetch(`${BASE}/room-types`, { next: { revalidate: 300 } });
  if (!response.ok) return [];
  return (await response.json()) as RoomType[];
}

/** NFR-PERF-01: tipe kamar publik di-cache 5 menit; di-invalidate setelah CRUD Admin. */
export const cachedRoomTypes = unstable_cache(loadRoomTypes, ["hotel-room-types"], {
  revalidate: 300,
  tags: ["room-types"],
});
