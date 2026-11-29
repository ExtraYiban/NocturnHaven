import type { Metadata } from "next";

import { AvailabilityResults } from "@/components/rooms/availability-results";
import { currentUser } from "@/lib/api/server";
import { toISODate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kamar tersedia",
  description: "Lihat kamar yang tersedia untuk tanggal dan jumlah tamu yang dipilih.",
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const today = new Date();
  const defaultIn = toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
  const defaultOut = toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3));
  const checkIn = first(params.check_in) ?? defaultIn;
  const checkOut = first(params.check_out) ?? defaultOut;
  const guests = Number(first(params.guests) ?? "2") || 2;
  const user = await currentUser();

  return (
    <AvailabilityResults
      checkIn={checkIn}
      checkOut={checkOut}
      guests={guests}
      role={user?.role ?? null}
    />
  );
}
