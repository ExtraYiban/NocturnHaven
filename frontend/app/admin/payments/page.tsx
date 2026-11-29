import type { Metadata } from "next";
import { Suspense } from "react";

import { PaymentsPanel } from "@/components/admin/payments-panel";
import { LoadingState } from "@/components/ui/states";

export const metadata: Metadata = {
  title: "Verifikasi pembayaran",
  description: "Periksa bukti dan verifikasi pembayaran tamu.",
};

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<LoadingState label="Memuat antrean pembayaran" />}>
      <PaymentsPanel />
    </Suspense>
  );
}
