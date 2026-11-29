import type { Metadata } from "next";

import { RoomTypeDetail } from "@/components/rooms/room-type-detail";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail kamar",
  description: "Lihat kapasitas, harga, dan lanjut ke reservasi kamar Nocturn Haven.",
};

export default async function RoomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RoomTypeDetail id={id} mode="sitemap" />;
}
