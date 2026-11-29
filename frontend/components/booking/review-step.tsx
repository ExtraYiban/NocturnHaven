"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { bookingFlowHref, type BookingFlowValues } from "@/lib/booking-flow";
import { formatDate, formatIDR, fromISODate } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";
import type { Room } from "@/lib/api/types";

interface RoomGroup {
  id: number;
  label: string;
  capacity: number;
  price: string;
  rooms: Room[];
}

export function ReviewStep({ values }: { values: BookingFlowValues }) {
  const availability = useQuery({
    queryKey: ["availability", values.checkIn, values.checkOut, values.guests],
    queryFn: () => api.availability(values.checkIn, values.checkOut, values.guests),
  });

  if (availability.isPending) return <LoadingState label="Mencari kamar" />;
  if (availability.isError) {
    return (
      <ErrorState
        message={errorMessage(availability.error)}
        onRetry={() => void availability.refetch()}
      />
    );
  }
  if (availability.data.length === 0) {
    return (
      <div className="border border-dashed border-line bg-white p-8 text-center" role="status">
        <p className="font-serif text-xl text-charcoal">Tidak ada kamar untuk tanggal ini</p>
        <p className="mt-2 text-sm text-ink-muted">Ubah tanggal atau jumlah tamu untuk melihat pilihan lain.</p>
        <Button asChild className="mt-6">
          <Link href={bookingFlowHref("dates", values)}>Ubah tanggal</Link>
        </Button>
      </div>
    );
  }

  const groups = new Map<number, RoomGroup>();
  for (const room of availability.data) {
    const group = groups.get(room.room_type_id) ?? {
      id: room.room_type_id,
      label: roomTypeName(room.room_type_name),
      capacity: room.capacity,
      price: room.price_per_night,
      rooms: [],
    };
    group.rooms.push(room);
    groups.set(room.room_type_id, group);
  }

  const nights = Math.max(
    1,
    Math.round(
      (fromISODate(values.checkOut).getTime() - fromISODate(values.checkIn).getTime()) / 86_400_000,
    ),
  );
  const selected = availability.data.find((room) => room.id === values.roomId);
  const paymentHref = (roomId: number) =>
    bookingFlowHref("payment", { ...values, roomId });

  return (
    <div className="space-y-8">
      <section className="border border-line bg-white p-6 sm:p-8">
        <h2 className="font-serif text-xl font-normal text-charcoal">Pilih kamar</h2>
        <p className="mt-3 text-sm leading-7 text-ink-muted">
          {formatDate(values.checkIn)} sampai {formatDate(values.checkOut)} · {values.guests} tamu · {nights} malam.
          Harga di bawah adalah tarif per malam yang berlaku untuk tanggal ini.
        </p>

        <div className="mt-7 space-y-8">
          {[...groups.values()].map((group) => (
            <div key={group.id} className="border-t border-line pt-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h3 className="font-serif text-xl text-charcoal">{group.label}</h3>
                  <p className="mt-1 text-sm text-ink-muted">Kapasitas {group.capacity} tamu per kamar</p>
                </div>
                <p className="font-serif text-lg tabular-nums text-charcoal">
                  {formatIDR(group.price)} <span className="text-sm text-ink-muted">per malam</span>
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-3" role="group" aria-label={`Kamar ${group.label}`}>
                {group.rooms.map((room) => {
                  const active = room.id === values.roomId;
                  return (
                    <Link
                      key={room.id}
                      href={paymentHref(room.id)}
                      aria-current={active ? "true" : undefined}
                      className={`inline-flex min-h-12 items-center border px-4 text-sm tabular-nums transition-colors ${
                        active
                          ? "border-charcoal bg-charcoal text-white"
                          : "border-line bg-white text-charcoal hover:border-gold"
                      }`}
                    >
                      Kamar {room.room_number}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-line bg-beige/40 p-6">
        <p className="eyebrow">Ringkasan</p>
        <p role="status" aria-live="polite" className="mt-3 text-sm text-ink-muted">
          {selected
            ? `Kamar ${selected.room_number} dipilih · ${formatIDR(selected.price_per_night)} per malam · total ${formatIDR(nights * Number(selected.price_per_night))} untuk ${nights} malam.`
            : "Belum ada kamar dipilih. Pilih salah satu nomor kamar di atas."}
        </p>
        {selected && (
          <Button asChild size="lg" className="mt-6">
            <Link href={paymentHref(selected.id)}>Lanjut ke konfirmasi</Link>
          </Button>
        )}
      </section>
    </div>
  );
}
