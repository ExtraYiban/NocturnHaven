import type { Metadata } from "next";

import { BookingFlowShell } from "@/components/booking/booking-flow-shell";
import { GuestDetailsStep } from "@/components/booking/guest-details-step";
import { parseBookingFlow } from "@/lib/booking-flow";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Data pemesan",
  description: "Periksa identitas pemesan sebelum memilih kamar.",
};

export default async function GuestDetailsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const values = parseBookingFlow(await searchParams);

  return (
    <BookingFlowShell
      values={values}
      current="guest-details"
      title="Periksa data pemesan"
      description="Nama dan kontak diambil dari akun Anda. Kami tidak meminta data yang tidak dipakai sistem reservasi."
    >
      <GuestDetailsStep values={values} />
    </BookingFlowShell>
  );
}
