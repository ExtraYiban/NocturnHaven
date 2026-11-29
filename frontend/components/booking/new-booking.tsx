"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";
import { Button } from "@/components/ui/button";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { useHydrated } from "@/hooks/use-hydrated";
import { api, errorMessage } from "@/lib/api/client";
import { formatDate, formatIDR, fromISODate } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";
import { photos } from "@/lib/photos";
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
      router.push(`/bookings/${booking.id}#pembayaran`);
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
        <AnimatedRoosterLogo variant="icon" size="md" decorative className="mb-6" />
        <p className="text-sm uppercase tracking-[0.16em] text-gold-deep">Langkah terakhir</p>
        <h1 className="signature-rule mt-3 font-serif text-3xl font-normal text-charcoal sm:text-4xl">Konfirmasi reservasi</h1>
        <p className="editorial-lead mt-5">
          Periksa detail kamar dan tentukan jumlah tamu sebelum membuat reservasi.
        </p>

        <section className="mt-8 border border-line bg-white p-6 sm:p-8">
          <h2 className="font-serif text-xl font-normal text-charcoal">Detail kamar</h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Kamar</dt>
              <dd className="mt-1 text-base font-medium text-charcoal">Kamar {room.room_number}</dd>
            </div>
            <div>
              <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Tipe</dt>
              <dd className="mt-1 text-base text-charcoal">{roomTypeName(room.room_type_name)}</dd>
            </div>
            <div>
              <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-in</dt>
              <dd className="mt-1 tabular-nums text-charcoal">{formatDate(checkIn)}</dd>
            </div>
            <div>
              <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-out</dt>
              <dd className="mt-1 tabular-nums text-charcoal">{formatDate(checkOut)}</dd>
            </div>
          </dl>

          <div className="mt-6 flex items-center justify-between border-t border-line pt-5">
            <div>
              <p className="text-sm font-medium text-charcoal">Jumlah tamu</p>
              <p className="mt-1 text-sm text-ink-muted">Maksimal {room.capacity} tamu</p>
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
                className="grid h-12 w-12 place-items-center border border-line text-charcoal transition-colors hover:bg-beige disabled:opacity-40"
              >
                <Minus size={18} strokeWidth={1.5} aria-hidden />
              </button>
              <output className="w-12 text-center text-base tabular-nums text-charcoal">{guestCount}</output>
              <button
                type="button"
                onClick={() => {
                  const next = Math.min(room.capacity, guestCount + 1);
                  setGuestOverride(next);
                  setValue("guest_count", next, { shouldValidate: true });
                }}
                disabled={guestCount >= room.capacity}
                aria-label="Tambah jumlah tamu"
                className="grid h-12 w-12 place-items-center border border-line text-charcoal transition-colors hover:bg-beige disabled:opacity-40"
              >
                <Plus size={18} strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          </div>
          {errors.guest_count && (
            <p role="alert" className="mt-2 text-sm text-danger">{errors.guest_count.message}</p>
          )}
        </section>
      </div>

      <aside className="lg:col-span-5">
        <div className="relative mb-6 aspect-[16/9] overflow-hidden bg-beige">
          <Image
            src={photos.reserve}
            alt="Suasana kamar Nocturn Haven"
            fill
            loading="eager"
            sizes="(max-width: 1024px) 100vw, 34vw"
            className="object-cover"
          />
        </div>
        <section className="border border-line bg-white p-6 sm:p-8 lg:sticky lg:top-24">
          <p className="eyebrow">Ringkasan</p>
          <h2 className="mt-3 font-serif text-xl font-normal text-charcoal">Rincian harga</h2>
          <input type="hidden" {...register("room_id", { valueAsNumber: true })} />
          <input type="hidden" {...register("check_in_date")} />
          <input type="hidden" {...register("check_out_date")} />
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">{nights} malam × harga kamar</dt>
              <dd className="tabular-nums text-charcoal">{formatIDR(room.price_per_night)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-4">
              <dt className="font-medium text-charcoal">Total</dt>
              <dd className="font-serif text-2xl tabular-nums text-charcoal">{formatIDR(total)}</dd>
            </div>
          </dl>

          {(errors.root?.message || errors.check_in_date?.message || errors.check_out_date?.message) && (
            <p role="alert" className="mt-5 border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
              {errors.root?.message ?? errors.check_out_date?.message ?? errors.check_in_date?.message}
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={!hydrated || mutation.isPending}
            className={`mt-6 w-full ${mutation.isPending ? "opacity-60" : ""}`}
          >
            {mutation.isPending ? "Membuat reservasi..." : "Buat Reservasi"}
          </Button>
          <p aria-live="polite" className="sr-live">
            {mutation.isPending ? "Sedang membuat reservasi" : ""}
          </p>
          <p className="mt-4 text-sm leading-5 text-ink-muted">
            Pembayaran belum dilakukan. Instruksi pembayaran muncul setelah reservasi dibuat.
          </p>
        </section>
      </aside>
    </form>
  );
}
