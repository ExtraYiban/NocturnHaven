"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { formatDate, formatIDR, statusLabel } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";

export function ConfirmationStep({ bookingId }: { bookingId: string | null }) {
  const booking = useQuery({
    queryKey: ["booking", bookingId],
    queryFn: () => api.booking(bookingId as string),
    enabled: Boolean(bookingId),
  });

  if (!bookingId) {
    return (
      <div className="border border-dashed border-line bg-white p-8" role="status">
        <p className="font-serif text-xl text-charcoal">Reservasi belum dibuat</p>
        <p className="mt-2 text-sm text-ink-muted">Mulai dari pemilihan tanggal untuk membuat reservasi baru.</p>
        <Button asChild className="mt-6">
          <Link href="/booking">Rencanakan menginap</Link>
        </Button>
      </div>
    );
  }
  if (booking.isPending) return <LoadingState label="Memuat reservasi" />;
  if (booking.isError) {
    return <ErrorState message={errorMessage(booking.error)} onRetry={() => void booking.refetch()} />;
  }
  if (!booking.data) {
    return <ErrorState message="Reservasi tidak ditemukan." />;
  }

  const data = booking.data;
  return (
    <section className="border border-line bg-white p-6 sm:p-8">
      <p role="status" aria-live="polite" className="text-sm text-success">
        Reservasi #{data.id} berhasil dibuat. Status saat ini: {data.status_label}.
      </p>
      <h2 className="mt-4 font-serif text-2xl font-normal text-charcoal">Detail reservasi Anda</h2>
      <dl className="mt-7 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Kamar</dt>
          <dd className="mt-1 text-base text-charcoal">Kamar {data.room.room_number}</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Tipe kamar</dt>
          <dd className="mt-1 text-base text-charcoal">{roomTypeName(data.room.room_type_name)}</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-in</dt>
          <dd className="mt-1 text-base tabular-nums text-charcoal">{formatDate(data.check_in_date)}</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-out</dt>
          <dd className="mt-1 text-base tabular-nums text-charcoal">{formatDate(data.check_out_date)}</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Total</dt>
          <dd className="mt-1 font-serif text-xl tabular-nums text-charcoal">{formatIDR(data.total_amount)}</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Pembayaran</dt>
          <dd className="mt-1 text-base text-charcoal">
            {data.payment ? statusLabel(data.payment.status) : "Belum tersedia"}
          </dd>
        </div>
      </dl>
      <Button asChild size="lg" className="mt-8">
        <Link href={`/bookings/${data.id}#pembayaran`}>Lihat instruksi pembayaran</Link>
      </Button>
    </section>
  );
}
