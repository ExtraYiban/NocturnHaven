import type { Metadata } from "next";

import { RoomsPanel } from "@/components/admin/rooms-panel";

export const metadata: Metadata = {
  title: "Kelola kamar",
  description: "Kelola unit kamar dan status operasionalnya.",
};

export default function AdminRoomsPage() {
  return <RoomsPanel />;
}
