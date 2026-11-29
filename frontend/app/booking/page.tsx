import type { Metadata } from "next";

import { BookingFlowShell } from "@/components/booking/booking-flow-shell";
import { SearchForm } from "@/components/search-form";
import { parseBookingFlow } from "@/lib/booking-flow";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rencanakan menginap",
  description: "Mulai reservasi dengan memilih tanggal dan jumlah tamu.",
};

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const values = parseBookingFlow(await searchParams);

  return (
    <BookingFlowShell
      values={values}
      current="dates"
      title="Rencanakan menginap Anda"
      description="Tentukan tanggal dan jumlah tamu lebih dulu. Pilihan ini kami bawa sampai langkah pembayaran."
    >
      <div className="max-w-[760px]">
        <SearchForm
          key={`${values.checkIn}:${values.checkOut}:${values.guests}`}
          destination="/booking/guest-details"
          submitLabel="Lanjutkan"
          heading="Tanggal dan jumlah tamu"
          initialValues={{
            check_in: values.checkIn,
            check_out: values.checkOut,
            guests: values.guests,
          }}
        />
      </div>
    </BookingFlowShell>
  );
}
