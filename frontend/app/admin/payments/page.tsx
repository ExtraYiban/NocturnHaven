import type { Metadata } from "next";

import { PaymentsPanel } from "@/components/admin/payments-panel";

export const metadata: Metadata = {
  title: "Verifikasi pembayaran",
  description: "Periksa bukti dan verifikasi pembayaran tamu.",
};

export default function AdminPaymentsPage() {
  return <PaymentsPanel />;
}
