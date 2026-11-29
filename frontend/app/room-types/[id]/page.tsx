import type { Metadata } from "next";

import { RoomTypeDetail } from "@/components/rooms/room-type-detail";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail tipe kamar",
  description: "Lihat kapasitas, harga, dan fasilitas tipe kamar Nocturn Haven.",
};

/** Rute legacy yang masih dipakai e2e; sitemap SRS 3.0 memakai /rooms/:id. */
export default async function RoomTypeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RoomTypeDetail id={id} mode="catalog" />;
}
