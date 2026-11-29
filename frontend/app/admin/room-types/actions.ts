"use server";

import { updateTag } from "next/cache";

import { currentUser } from "@/lib/api/server";

/** FR-ROOM-01/02: katalog publik langsung segar setelah perubahan Admin. */
export async function refreshRoomTypes(): Promise<void> {
  const user = await currentUser();
  if (!user || user.role !== "ADMIN") return;
  updateTag("room-types");
}
