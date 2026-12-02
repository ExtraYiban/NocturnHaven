import { cookies } from "next/headers";
import { unstable_cache } from "next/cache";

import type { RoomType, User } from "./types";

export function getInternalApiBase(): string {
  const origin =
    process.env.API_INTERNAL_ORIGIN ??
    process.env.BACKEND_ORIGIN ??
    "http://localhost:8000";
  return `${origin.replace(/\/+$/, "")}/api/v1`;
}

async function backendFetch(path: string, init: RequestInit = {}): Promise<Response | null> {
  try {
    const jar = await cookies();
    const token = jar.get("hotel_session")?.value;
    return await fetch(`${getInternalApiBase()}${path}`, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Cookie: `hotel_session=${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    // Backend belum tersedia: halaman tetap dirender dengan kondisi kosong/error.
    return null;
  }
}

export async function serverFetch<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  const response = await backendFetch(path, init);
  if (!response?.ok) return null;
  return (await response.json()) as T;
}

export async function currentUser(): Promise<User | null> {
  return serverFetch<User>("/auth/me");
}

async function loadRoomTypes(): Promise<RoomType[]> {
  const response = await fetch(`${getInternalApiBase()}/room-types`, {
    signal: AbortSignal.timeout(5_000),
    next: { revalidate: 300 },
  });
  if (!response.ok) {
    throw new Error(`Backend room-types mengembalikan status ${response.status}`);
  }
  return (await response.json()) as RoomType[];
}

const cachedRoomTypesLoader = unstable_cache(loadRoomTypes, ["hotel-room-types"], {
  revalidate: 300,
  tags: ["room-types"],
});

/** NFR-PERF-01: tipe kamar publik di-cache 5 menit; tidak menyimpan cache jika backend sedang offline. */
export async function cachedRoomTypes(): Promise<RoomType[]> {
  try {
    return await cachedRoomTypesLoader();
  } catch {
    return [];
  }
}
