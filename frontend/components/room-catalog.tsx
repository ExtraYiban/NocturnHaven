"use client";

import { useMemo, useState } from "react";

import { RoomTypeCard } from "@/components/room-type-card";
import type { RoomType } from "@/lib/api/types";

type Sort = "default" | "price-asc" | "price-desc" | "capacity";

const SORTS: { value: Sort; label: string }[] = [
  { value: "default", label: "Rekomendasi" },
  { value: "price-asc", label: "Harga terendah" },
  { value: "price-desc", label: "Harga tertinggi" },
  { value: "capacity", label: "Kapasitas terbesar" },
];

const CAPACITIES = [
  { value: "all", label: "Semua" },
  { value: "2", label: "2 tamu" },
  { value: "3", label: "3 tamu ke atas" },
] as const;

export function RoomCatalog({ roomTypes }: { roomTypes: RoomType[] }) {
  const [sort, setSort] = useState<Sort>("default");
  const [capacity, setCapacity] = useState<(typeof CAPACITIES)[number]["value"]>("all");

  const visible = useMemo(() => {
    const filtered = roomTypes.filter((roomType) => {
      if (capacity === "all") return true;
      if (capacity === "2") return roomType.capacity >= 2;
      return roomType.capacity >= 3;
    });
    const sorted = [...filtered];
    if (sort === "price-asc") sorted.sort((a, b) => Number(a.price_per_night) - Number(b.price_per_night));
    if (sort === "price-desc") sorted.sort((a, b) => Number(b.price_per_night) - Number(a.price_per_night));
    if (sort === "capacity") sorted.sort((a, b) => b.capacity - a.capacity);
    return sorted;
  }, [roomTypes, sort, capacity]);

  const controlClass = (active: boolean) =>
    `min-h-11 border-b px-1 text-sm transition-colors ${
      active
        ? "border-gold font-medium text-charcoal"
        : "border-transparent text-ink-muted hover:border-line hover:text-charcoal"
    }`;

  if (roomTypes.length === 0) {
    return (
      <p className="mt-10 border border-dashed border-line bg-white p-8 text-sm text-ink-muted">
        Tipe kamar belum tersedia.
      </p>
    );
  }

  return (
    <>
      <div className="mt-10 flex flex-wrap gap-x-12 gap-y-6 border-y border-line py-5">
        <div>
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-ink-muted">Urutkan</p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2" role="group" aria-label="Urutkan tipe kamar">
            {SORTS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={sort === option.value}
                onClick={() => setSort(option.value)}
                className={controlClass(sort === option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-ink-muted">Kapasitas</p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2" role="group" aria-label="Filter kapasitas">
            {CAPACITIES.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={capacity === option.value}
                onClick={() => setCapacity(option.value)}
                className={controlClass(capacity === option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p aria-live="polite" className="mt-5 text-sm tabular-nums text-ink-muted">
        Menampilkan {visible.length} dari {roomTypes.length} tipe kamar
      </p>

      {visible.length === 0 ? (
        <p className="mt-6 border border-dashed border-line bg-white p-8 text-sm text-ink-muted">
          Tidak ada tipe kamar untuk filter ini.
        </p>
      ) : (
        <div className="mt-6 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((roomType) => (
            <RoomTypeCard key={roomType.id} roomType={roomType} />
          ))}
        </div>
      )}
    </>
  );
}
