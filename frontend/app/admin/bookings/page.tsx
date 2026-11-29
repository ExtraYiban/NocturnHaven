import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminBookingsPanel } from "@/components/admin/bookings-panel";
import { LoadingState } from "@/components/ui/states";

export const metadata: Metadata = {
  title: "Kelola reservasi",
  description: "Kelola reservasi, check-in, dan check-out tamu.",
};

export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<LoadingState label="Memuat reservasi" />}>
      <AdminBookingsPanel />
    </Suspense>
  );
}
