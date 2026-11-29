import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { formatIDR } from "@/lib/format";
import type { RoomType } from "@/lib/api/types";
import { roomTypeName } from "@/lib/labels";
import { roomPhoto } from "@/lib/photos";

export function RoomGlyph({ name }: { name: string }) {
  const normalized = name.toLowerCase();
  const beds = normalized.includes("family") ? 2 : 1;
  return (
    <svg viewBox="0 0 240 96" className="h-24 w-full" role="img" aria-label={`Ilustrasi kamar ${name}`}>
      <rect x="1" y="1" width="238" height="94" rx="2" fill="#f7f4ed" stroke="#e2dbcd" />
      <line x1="16" y1="70" x2="224" y2="70" stroke="#e2dbcd" />
      <rect x="28" y="34" width="120" height="36" rx="2" fill="#ffffff" stroke="#222321" strokeWidth="1.5" />
      <rect x="34" y="28" width="52" height="16" rx="2" fill="#ffffff" stroke="#222321" strokeWidth="1.5" />
      {beds === 2 && (
        <rect x="90" y="28" width="52" height="16" rx="2" fill="#ffffff" stroke="#222321" strokeWidth="1.5" />
      )}
      <line x1="28" y1="58" x2="148" y2="58" stroke="#b49a65" strokeWidth="2" />
      <rect x="168" y="44" width="36" height="26" rx="2" fill="#ffffff" stroke="#222321" strokeWidth="1.5" />
      <circle cx="186" cy="36" r="8" fill="#e9e3d8" stroke="#b49a65" strokeWidth="1.5" />
      <line x1="186" y1="44" x2="186" y2="70" stroke="#222321" strokeWidth="1.5" />
    </svg>
  );
}

export function RoomTypeCard({ roomType }: { roomType: RoomType }) {
  return (
    <article className="group flex flex-col border border-line bg-white">
      <div className="relative aspect-[4/3] overflow-hidden bg-beige">
        <Image
          src={roomPhoto(roomType.name, roomType.id)}
          alt={`Suasana kamar ${roomTypeName(roomType.name)}`}
          fill
          loading="eager"
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="text-sm uppercase tracking-[0.14em] text-gold-deep">
          {roomType.capacity} tamu · per malam
        </p>
        <h3 className="mt-3 font-serif text-2xl font-normal text-charcoal">{roomTypeName(roomType.name)}</h3>
        <p className="mt-3 min-h-12 text-sm leading-6 text-ink-muted">
          {roomType.description ?? "Kamar dengan fasilitas standar hotel."}
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
          <div>
            <p className="text-sm text-ink-muted">Mulai dari</p>
            <p className="mt-1 font-serif text-xl tabular-nums text-charcoal">
              {formatIDR(roomType.price_per_night)}
            </p>
          </div>
          <Link
            href={`/room-types/${roomType.id}`}
            className="inline-flex min-h-12 items-center gap-2 border-b border-gold pb-1 text-sm font-medium text-charcoal transition-colors hover:text-gold-deep"
          >
            Lihat detail tipe kamar <ArrowRight size={18} strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
