import type { Metadata } from "next";

import { ReportDashboard } from "@/components/admin/report-dashboard";

export const metadata: Metadata = {
  title: "Ringkasan operasional",
  description: "Laporan dasar reservasi, pembayaran, dan kondisi kamar.",
};

export default function AdminPage() {
  return <ReportDashboard />;
}
