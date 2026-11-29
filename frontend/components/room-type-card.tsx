import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { formatIDR } from "@/lib/format";
import type { RoomType } from "@/lib/api/types";

export function RoomGlyph({ name }: { name: string }) {
  const normalized = name.toLowerCase();
  const beds = normalized.includes("family") ? 2 : normalized.includes("suite") ? 1 : 1;
  return (
    <svg viewBox="0 0 240 96" className="h-24 w-full" role="img" aria-label={`Ilustrasi kamar ${name}`}>
      <rect x="1" y="1" width="238" height="94" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
      <line x1="16" y1="70" x2="224" y2="70" stroke="#e2e8f0" />
      <rect x="28" y="34" width="120" height="36" rx="4" fill="#ffffff" stroke="#111827" strokeWidth="1.5" />
      <rect x="34" y="28" width="52" height="16" rx="4" fill="#ffffff" stroke="#111827" strokeWidth="1.5" />
      {beds === 2 && (
        <rect x="90" y="28" width="52" height="16" rx="4" fill="#ffffff" stroke="#111827" strokeWidth="1.5" />
      )}
      <line x1="28" y1="58" x2="148" y2="58" stroke="#e5c170" strokeWidth="2" />
      <rect x="168" y="44" width="36" height="26" rx="3" fill="#ffffff" stroke="#111827" strokeWidth="1.5" />
      <circle cx="186" cy="36" r="8" fill="#fbf5e6" stroke="#e5c170" strokeWidth="1.5" />
      <line x1="186" y1="44" x2="186" y2="70" stroke="#111827" strokeWidth="1.5" />
    </svg>
  );
}

export function RoomTypeCard({ roomType }: { roomType: RoomType }) {
  return (
    <article className="rounded-xl border-t-4 border-navy-deep bg-surface p-6 shadow-[0_8px_24px_rgba(17,24,39,0.06)]">
      <RoomGlyph name={roomType.name} />
      <h3 className="mt-5 font-display text-2xl text-navy">{roomType.name}</h3>
      <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
        {roomType.description ?? "Kamar dengan fasilitas standar hotel."}
      </p>
      <dl className="mt-5 flex items-end justify-between border-t border-slate-line pt-4">
        <div>
          <dt className="text-xs text-slate-500">Kapasitas</dt>
          <dd className="mt-1 text-sm tabular-nums text-navy">{roomType.capacity} tamu</dd>
        </div>
        <div className="text-right">
          <dt className="text-xs text-slate-500">Per malam</dt>
          <dd className="mt-1 font-display text-xl tabular-nums text-navy">
            {formatIDR(roomType.price_per_night)}
          </dd>
        </div>
      </dl>
      <Link
        href={`/room-types/${roomType.id}`}
        className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-navy underline underline-offset-4"
      >
        Lihat detail tipe kamar <ArrowRight size={16} strokeWidth={1.5} aria-hidden />
      </Link>
    </article>
  );
}
