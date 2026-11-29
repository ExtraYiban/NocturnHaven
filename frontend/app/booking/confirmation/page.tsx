import type { Metadata } from "next";

import { BookingFlowShell } from "@/components/booking/booking-flow-shell";
import { ConfirmationStep } from "@/components/booking/confirmation-step";
import { parseBookingFlow } from "@/lib/booking-flow";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reservasi dibuat",
  description: "Lihat detail reservasi yang baru dibuat dan lanjut ke pembayaran.",
};

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const values = parseBookingFlow(params);
  const rawId = Array.isArray(params.booking_id) ? params.booking_id[0] : params.booking_id;
  const bookingId = rawId && /^\d+$/.test(rawId) ? rawId : null;

  return (
    <BookingFlowShell
      values={values}
      current="confirmation"
      title="Reservasi dibuat"
      description="Berikut adalah data reservasi yang tersimpan di sistem. Pembayaran belum diverifikasi sampai Anda mengirim bukti."
    >
      <ConfirmationStep bookingId={bookingId} />
    </BookingFlowShell>
  );
}
