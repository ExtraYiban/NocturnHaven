import type { Metadata } from "next";

import { ReportsPanel } from "@/components/admin/reports-panel";

export const metadata: Metadata = {
  title: "Laporan operasional",
  description: "Grafik reservasi, pendapatan, distribusi tipe kamar, dan ekspor CSV.",
};

export default function ReportsPage() {
  return <ReportsPanel />;
}
