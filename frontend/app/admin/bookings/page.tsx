import type { Metadata } from "next";

import { AdminBookingsPanel } from "@/components/admin/bookings-panel";

export const metadata: Metadata = {
  title: "Kelola reservasi",
  description: "Kelola reservasi, check-in, dan check-out tamu.",
};

export default function AdminBookingsPage() {
  return <AdminBookingsPanel />;
}
