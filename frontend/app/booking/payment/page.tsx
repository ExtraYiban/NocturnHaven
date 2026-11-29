import type { Metadata } from "next";

import { BookingFlowShell } from "@/components/booking/booking-flow-shell";
import { PaymentStep } from "@/components/booking/payment-step";
import { parseBookingFlow } from "@/lib/booking-flow";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Konfirmasi reservasi",
  description: "Periksa kamar dan total sebelum membuat reservasi baru.",
};

export default async function PaymentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const values = parseBookingFlow(await searchParams);

  return (
    <BookingFlowShell
      values={values}
      current="payment"
      title="Konfirmasi reservasi"
      description="Periksa kamar, tanggal, dan total sebelum reservasi dibuat. Pembayaran dilakukan setelahnya."
    >
      <PaymentStep values={values} />
    </BookingFlowShell>
  );
}
