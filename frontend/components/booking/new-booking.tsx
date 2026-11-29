"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { ErrorState, LoadingState } from "@/components/ui/states";
import { useHydrated } from "@/hooks/use-hydrated";
import { api, errorMessage } from "@/lib/api/client";
import { formatDate, formatIDR, fromISODate } from "@/lib/format";
import type { BookingValues } from "@/lib/validations/forms";
import { bookingSchema } from "@/lib/validations/forms";

interface NewBookingProps {
  roomId: number;
  checkIn: string;
  checkOut: string;
  guests: number;
}

export function NewBooking({ roomId, checkIn, checkOut, guests }: NewBookingProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const rooms = useQuery({ queryKey: ["rooms"], queryFn: () => api.rooms() });
  const room = rooms.data?.find((item) => item.id === roomId);
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    mode: "onBlur",
    defaultValues: { room_id: roomId, check_in_date: checkIn, check_out_date: checkOut, guest_count: guests },
  });
  const [guestOverride, setGuestOverride] = useState<number | null>(null);
  const guestCount = Math.max(1, Math.min(guestOverride ?? guests, room?.capacity ?? 20));

  useEffect(() => {
    setValue("guest_count", guestCount);
  }, [guestCount, setValue]);

  const mutation = useMutation({
    mutationFn: (values: BookingValues) => api.createBooking(values),
    onSuccess: (booking) => {
      router.push(`/bookings/${booking.id}?payment=1`);
      router.refresh();
    },
    onError: (error: unknown) => setError("root", { message: errorMessage(error) }),
  });

  if (rooms.isPending) return <LoadingState label="Menyiapkan kamar" />;
  if (rooms.isError) {
    return <ErrorState message={errorMessage(rooms.error)} onRetry={() => void rooms.refetch()} />;
  }
  if (!room) {
    return <ErrorState message="Kamar yang dipilih tidak ditemukan. Pilih kamar lain." />;
  }

  const nights = Math.max(
    0,
    Math.round((fromISODate(checkOut).getTime() - fromISODate(checkIn).getTime()) / 86_400_000),
  );
  const total = nights * Number(room.price_per_night);

  return (
    <form
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      noValidate
      className="grid gap-8 lg:grid-cols-12"
    >
      <div className="lg:col-span-7">
        <p className="text-sm text-slate-500">Langkah terakhir</p>
        <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">Konfirmasi reservasi</h1>
        <p className="mt-5 max-w-xl text-sm leading-6 text-slate-600">
          Periksa detail kamar dan tentukan jumlah tamu sebelum membuat reservasi.
        </p>

        <section className="mt-8 rounded-xl border-t-4 border-navy-deep bg-surface p-6">
          <h2 className="font-display text-xl text-navy">Detail kamar</h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Kamar</dt>
              <dd className="mt-1 text-base font-medium text-navy">Kamar {room.room_number}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Tipe</dt>
              <dd className="mt-1 text-base text-navy">{room.room_type_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Check-in</dt>
              <dd className="mt-1 tabular-nums text-navy">{formatDate(checkIn)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Check-out</dt>
              <dd className="mt-1 tabular-nums text-navy">{formatDate(checkOut)}</dd>
            </div>
          </dl>

          <div className="mt-6 flex items-center justify-between border-t border-slate-line pt-5">
            <div>
              <p className="text-sm font-medium text-slate-700">Jumlah tamu</p>
              <p className="mt-1 text-xs text-slate-500">Maksimal {room.capacity} tamu</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(1, guestCount - 1);
                  setGuestOverride(next);
                  setValue("guest_count", next, { shouldValidate: true });
                }}
                disabled={guestCount <= 1}
                aria-label="Kurangi jumlah tamu"
                className="grid h-11 w-11 place-items-center rounded-lg border border-slate-line text-navy transition-colors hover:bg-slate-canvas disabled:opacity-40"
              >
                <Minus size={18} strokeWidth={1.5} aria-hidden />
              </button>
              <output className="w-8 text-center text-base tabular-nums text-navy">{guestCount}</output>
              <button
                type="button"
                onClick={() => {
                  const next = Math.min(room.capacity, guestCount + 1);
                  setGuestOverride(next);
                  setValue("guest_count", next, { shouldValidate: true });
                }}
                disabled={guestCount >= room.capacity}
                aria-label="Tambah jumlah tamu"
                className="grid h-11 w-11 place-items-center rounded-lg border border-slate-line text-navy transition-colors hover:bg-slate-canvas disabled:opacity-40"
              >
                <Plus size={18} strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          </div>
          {errors.guest_count && (
            <p role="alert" className="mt-2 text-xs text-danger">{errors.guest_count.message}</p>
          )}
        </section>
      </div>

      <aside className="lg:col-span-5">
        <section className="rounded-xl border border-slate-line bg-surface p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-xl text-navy">Rincian harga</h2>
          <input type="hidden" {...register("room_id", { valueAsNumber: true })} />
          <input type="hidden" {...register("check_in_date")} />
          <input type="hidden" {...register("check_out_date")} />
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600">{nights} malam × harga kamar</dt>
              <dd className="tabular-nums text-navy">{formatIDR(room.price_per_night)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-slate-line pt-4">
              <dt className="font-medium text-navy">Total</dt>
              <dd className="font-display text-2xl tabular-nums text-navy">{formatIDR(total)}</dd>
            </div>
          </dl>

          {(errors.root?.message || errors.check_in_date?.message || errors.check_out_date?.message) && (
            <p role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
              {errors.root?.message ?? errors.check_out_date?.message ?? errors.check_in_date?.message}
            </p>
          )}

          <button
            type="submit"
            disabled={!hydrated || mutation.isPending}
            className={`mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-gold px-5 text-sm font-medium text-navy transition-colors hover:bg-[#d9b35f] ${mutation.isPending ? "opacity-60" : ""}`}
          >
            {mutation.isPending ? "Membuat reservasi..." : "Buat Reservasi"}
          </button>
          <p aria-live="polite" className="sr-live">
            {mutation.isPending ? "Sedang membuat reservasi" : ""}
          </p>
          <p className="mt-4 text-xs leading-5 text-slate-500">
            Pembayaran belum dilakukan. Instruksi pembayaran muncul setelah reservasi dibuat.
          </p>
        </section>
      </aside>
    </form>
  );
}
