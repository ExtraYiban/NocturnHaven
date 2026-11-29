import type { Metadata } from "next";

import { BookingFlowShell } from "@/components/booking/booking-flow-shell";
import { ReviewStep } from "@/components/booking/review-step";
import { parseBookingFlow } from "@/lib/booking-flow";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pilih kamar",
  description: "Pilih nomor kamar yang tersedia untuk tanggal menginap Anda.",
};

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const values = parseBookingFlow(await searchParams);

  return (
    <BookingFlowShell
      values={values}
      current="review"
      title="Pilih kamar yang tersedia"
      description="Daftar ini berasal dari ketersediaan nyata untuk tanggal dan jumlah tamu Anda, bukan pilihan contoh."
    >
      <ReviewStep values={values} />
    </BookingFlowShell>
  );
}
