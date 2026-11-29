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

  if (roomTypes.length === 0) {
    return (
      <p className="mt-10 rounded-xl border border-dashed border-slate-line bg-surface p-8 text-sm text-slate-500">
        Tipe kamar belum tersedia.
      </p>
    );
  }

  return (
    <>
      <div className="mt-8 flex flex-wrap gap-x-8 gap-y-5 rounded-xl border border-slate-line bg-surface p-5">
        <div>
          <p className="text-xs font-medium text-slate-500">Urutkan</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Urutkan tipe kamar">
            {SORTS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={sort === option.value}
                onClick={() => setSort(option.value)}
                className={`min-h-11 rounded-lg px-4 text-sm transition-colors ${
                  sort === option.value
                    ? "bg-navy font-medium text-white"
                    : "border border-slate-line text-navy hover:bg-slate-canvas"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">Kapasitas</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Filter kapasitas">
            {CAPACITIES.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={capacity === option.value}
                onClick={() => setCapacity(option.value)}
                className={`min-h-11 rounded-lg px-4 text-sm transition-colors ${
                  capacity === option.value
                    ? "bg-navy font-medium text-white"
                    : "border border-slate-line text-navy hover:bg-slate-canvas"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p aria-live="polite" className="mt-5 text-sm tabular-nums text-slate-500">
        Menampilkan {visible.length} dari {roomTypes.length} tipe kamar
      </p>

      {visible.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-slate-line bg-surface p-8 text-sm text-slate-500">
          Tidak ada tipe kamar untuk filter ini.
        </p>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((roomType) => (
            <RoomTypeCard key={roomType.id} roomType={roomType} />
          ))}
        </div>
      )}
    </>
  );
}
