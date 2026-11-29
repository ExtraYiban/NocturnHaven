"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { bookingFlowHref, type BookingFlowValues } from "@/lib/booking-flow";
import { formatDate, formatIDR, fromISODate } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";

export function PaymentStep({ values }: { values: BookingFlowValues }) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const availableRooms = useQuery({
    queryKey: ["availability", values.checkIn, values.checkOut, values.guests],
    queryFn: () => api.availability(values.checkIn, values.checkOut, values.guests),
  });
  const mutation = useMutation({
    mutationFn: () =>
      api.createBooking({
        room_id: values.roomId as number,
        check_in_date: values.checkIn,
        check_out_date: values.checkOut,
        guest_count: values.guests,
      }),
    onSuccess: (booking) => {
      const query = new URLSearchParams({
        booking_id: String(booking.id),
        check_in: values.checkIn,
        check_out: values.checkOut,
        guests: String(values.guests),
      });
      if (values.roomId) query.set("room_id", String(values.roomId));
      router.replace(`/booking/confirmation?${query.toString()}`);
    },
    onError: (error: unknown) => setSubmitError(errorMessage(error)),
  });

  if (availableRooms.isPending) return <LoadingState label="Memeriksa kamar" />;
  if (availableRooms.isError) {
    return (
      <ErrorState
        message={errorMessage(availableRooms.error)}
        onRetry={() => void availableRooms.refetch()}
      />
    );
  }

  const room = availableRooms.data.find((item) => item.id === values.roomId);
  if (!room) {
    return (
      <div className="border border-dashed border-line bg-white p-8" role="status">
        <p className="font-serif text-xl text-charcoal">Kamar tidak tersedia lagi</p>
        <p className="mt-2 text-sm text-ink-muted">
          Pilihan berubah sejak Anda memilih kamar. Silakan pilih kamar lain untuk tanggal ini.
        </p>
        <Button asChild className="mt-6">
          <Link href={bookingFlowHref("review", values)}>Kembali pilih kamar</Link>
        </Button>
      </div>
    );
  }

  const nights = Math.max(
    1,
    Math.round(
      (fromISODate(values.checkOut).getTime() - fromISODate(values.checkIn).getTime()) / 86_400_000,
    ),
  );
  const total = nights * Number(room.price_per_night);

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="border border-line bg-white p-6 sm:col-span-7 sm:p-8">
        <h2 className="font-serif text-xl font-normal text-charcoal">Detail reservasi</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Kamar</dt>
            <dd className="mt-1 text-base text-charcoal">Kamar {room.room_number}</dd>
          </div>
          <div>
            <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Tipe</dt>
            <dd className="mt-1 text-base text-charcoal">{roomTypeName(room.room_type_name)}</dd>
          </div>
          <div>
            <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-in</dt>
            <dd className="mt-1 text-base tabular-nums text-charcoal">{formatDate(values.checkIn)}</dd>
          </div>
          <div>
            <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-out</dt>
            <dd className="mt-1 text-base tabular-nums text-charcoal">{formatDate(values.checkOut)}</dd>
          </div>
          <div>
            <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Jumlah tamu</dt>
            <dd className="mt-1 text-base tabular-nums text-charcoal">{values.guests} orang</dd>
          </div>
          <div>
            <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Malam</dt>
            <dd className="mt-1 text-base tabular-nums text-charcoal">{nights} malam</dd>
          </div>
        </dl>
        <Button asChild variant="outline" className="mt-8">
          <Link href={bookingFlowHref("review", values)}>Ubah kamar</Link>
        </Button>
      </section>

      <aside className="border border-line bg-beige/40 p-6 sm:col-span-5">
        <p className="eyebrow">Ringkasan harga</p>
        <dl className="mt-5 space-y-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">{nights} malam × tarif kamar</dt>
            <dd className="tabular-nums text-charcoal">{formatIDR(room.price_per_night)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-line pt-4">
            <dt className="font-medium text-charcoal">Total</dt>
            <dd className="font-serif text-2xl tabular-nums text-charcoal">{formatIDR(total)}</dd>
          </div>
        </dl>
        {submitError && (
          <p role="alert" className="mt-6 border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {submitError}
          </p>
        )}
        <Button
          size="lg"
          className="mt-7 w-full"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? "Membuat reservasi..." : "Buat Reservasi"}
        </Button>
        <p aria-live="polite" className="sr-live">
          {mutation.isPending ? "Sedang membuat reservasi" : ""}
        </p>
        <p className="mt-4 text-sm leading-6 text-ink-muted">
          Reservasi dibuat tanpa pembayaran. Instruksi pembayaran tersedia setelah reservasi dibuat.
        </p>
      </aside>
    </div>
  );
}
