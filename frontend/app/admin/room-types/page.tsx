import type { Metadata } from "next";

import { RoomTypesPanel } from "@/components/admin/room-types-panel";

export const metadata: Metadata = {
  title: "Kelola tipe kamar",
  description: "Atur kapasitas dan harga tipe kamar hotel.",
};

export default function AdminRoomTypesPage() {
  return <RoomTypesPanel />;
}
