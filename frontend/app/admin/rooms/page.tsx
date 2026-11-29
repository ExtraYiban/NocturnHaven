import type { Metadata } from "next";
import { Suspense } from "react";

import { RoomsPanel } from "@/components/admin/rooms-panel";
import { LoadingState } from "@/components/ui/states";

export const metadata: Metadata = {
  title: "Kelola kamar",
  description: "Kelola unit kamar dan status operasionalnya.",
};

export default function AdminRoomsPage() {
  return (
    <Suspense fallback={<LoadingState label="Memuat kamar" />}>
      <RoomsPanel />
    </Suspense>
  );
}
