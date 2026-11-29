"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { formatDate, formatIDR } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";
import type { Role, Room } from "@/lib/api/types";
import { roomPhoto } from "@/lib/photos";
import clsx from "clsx";

interface AvailabilityResultsProps {
  checkIn: string;
  checkOut: string;
  guests: number;
  role: Role | null;
}

interface RoomGroup {
  id: number;
  name: string;
  label: string;
  description: string | null;
  capacity: number;
  price: string;
  rooms: Room[];
}

export function AvailabilityResults({ checkIn, checkOut, guests, role }: AvailabilityResultsProps) {
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const query = useQuery({
    queryKey: ["availability", checkIn, checkOut, guests],
    queryFn: () => api.availability(checkIn, checkOut, guests),
  });

  const groups = useMemo(() => {
    const result = new Map<string, RoomGroup>();
    for (const room of query.data ?? []) {
      const key = String(room.room_type_id);
      const group: RoomGroup = result.get(key) ?? {
        id: room.room_type_id,
        name: room.room_type_name,
        label: roomTypeName(room.room_type_name),
        description: room.room_type?.description ?? null,
        capacity: room.capacity,
        price: room.price_per_night,
        rooms: [],
      };
      group.rooms.push(room);
      result.set(key, group);
    }
    return [...result.values()];
  }, [query.data]);

  const flowQuery = new URLSearchParams({
    check_in: checkIn,
    check_out: checkOut,
    guests: String(guests),
  });
  const changeDatesHref = `/booking?${flowQuery.toString()}`;
  const next = selectedRoom
    ? `/booking/new?room_id=${selectedRoom.id}&check_in_date=${checkIn}&check_out_date=${checkOut}&guests=${guests}`
    : "";
  const ctaHref = role === "GUEST" ? next : `/login?next=${encodeURIComponent(next)}`;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-8 border-b border-line pb-8">
        <div>
          <p className="text-sm uppercase tracking-[0.16em] text-gold-deep">Hasil pencarian</p>
          <h1 className="signature-rule mt-3 font-serif text-3xl font-normal text-charcoal sm:text-4xl">
            Kamar tersedia
          </h1>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm">
          <div>
            <p className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-in</p>
            <p className="mt-1 tabular-nums text-charcoal">{formatDate(checkIn)}</p>
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-out</p>
            <p className="mt-1 tabular-nums text-charcoal">{formatDate(checkOut)}</p>
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.1em] text-ink-muted">Tamu</p>
            <p className="mt-1 tabular-nums text-charcoal">{guests} orang</p>
          </div>
          <Link href="/#reservasi" className="inline-flex min-h-12 items-center border-b border-gold text-charcoal">
            Ubah pencarian
          </Link>
        </div>
      </div>

      {query.isPending && (
        <div className="mt-10">
          <LoadingState label="Mencari kamar" />
        </div>
      )}

      {query.isError && (
        <div className="mt-10">
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        </div>
      )}

      {query.isSuccess && groups.length === 0 && (
        <div className="mt-10 border border-dashed border-line bg-white p-10 text-center">
          <p className="font-serif text-xl text-charcoal">Tidak ada kamar untuk tanggal ini</p>
          <p className="mt-2 text-sm text-ink-muted">Coba ubah tanggal atau kurangi jumlah tamu.</p>
          <Button asChild className="mt-6">
            <Link href={changeDatesHref}>Ubah tanggal</Link>
          </Button>
        </div>
      )}

      <div className="mt-10 space-y-8">
        {groups.map((group) => (
          <section key={group.name} className="grid gap-0 border border-line bg-white md:grid-cols-12">
            <div className="relative min-h-56 bg-beige md:col-span-4">
              <Image
                src={roomPhoto(group.name, group.id)}
                alt={`Suasana kamar ${group.label}`}
                fill
                loading="eager"
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
            <div className="p-6 md:col-span-8 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div>
                  <p className="text-sm uppercase tracking-[0.12em] text-gold-deep">Tipe kamar</p>
                  <h2 className="mt-2 font-serif text-2xl font-normal text-charcoal">{group.label}</h2>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted">
                    {group.description ?? "Kamar dengan fasilitas standar hotel."}
                  </p>
                  <Link
                    href={`/rooms/${group.id}`}
                    className="mt-4 inline-flex min-h-12 items-center border-b border-gold text-sm text-charcoal"
                  >
                    Lihat detail tipe kamar
                  </Link>
                </div>
                <div className="text-right">
                  <p className="text-sm text-ink-muted">Kapasitas · {group.capacity} tamu</p>
                  <p className="mt-2 font-serif text-xl tabular-nums text-charcoal">{formatIDR(group.price)}</p>
                  <p className="text-sm text-ink-muted">per malam</p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3" role="group" aria-label={`Nomor kamar ${group.label}`}>
                {group.rooms.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoom(room)}
                    aria-pressed={selectedRoom?.id === room.id}
                    className={clsx(
                      "min-h-12 border px-4 text-sm tabular-nums transition-colors",
                      selectedRoom?.id === room.id
                        ? "border-charcoal bg-charcoal text-white"
                        : "border-line bg-white text-charcoal hover:border-gold",
                    )}
                  >
                    Kamar {room.room_number}
                  </button>
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      {selectedRoom && role !== "ADMIN" && (
        <div className="sticky bottom-4 mt-8 flex flex-wrap items-center justify-between gap-4 border border-line bg-white p-5">
          <div>
            <p className="text-sm uppercase tracking-[0.1em] text-ink-muted">Kamar dipilih</p>
            <p className="mt-1 font-serif text-xl text-charcoal">Kamar {selectedRoom.room_number}</p>
            <p className="mt-1 text-sm tabular-nums text-ink-muted">
              {formatIDR(selectedRoom.price_per_night)} per malam
            </p>
          </div>
          <Button asChild size="lg">
            <Link href={ctaHref}>
              Pesan Kamar {selectedRoom.room_number} <ArrowRight size={18} strokeWidth={1.5} aria-hidden />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
