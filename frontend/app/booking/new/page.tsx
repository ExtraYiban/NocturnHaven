import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { NewBooking } from "@/components/booking/new-booking";
import { currentUser } from "@/lib/api/server";
import { toISODate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buat reservasi",
  description: "Periksa detail kamar dan buat reservasi baru.",
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewBookingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await currentUser();
  if (!user) {
    const params = await searchParams;
    const query = new URLSearchParams(
      Object.entries(params).flatMap(([key, value]) =>
        value ? [[key, Array.isArray(value) ? value[0] : value]] : [],
      ),
    );
    redirect(`/login?next=${encodeURIComponent(`/booking/new?${query.toString()}`)}`);
  }
  if (user.role === "ADMIN") redirect("/admin");

  const params = await searchParams;
  const today = new Date();
  const checkIn = first(params.check_in_date) ?? toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
  const checkOut = first(params.check_out_date) ?? toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3));
  const roomId = Number(first(params.room_id) ?? "0");

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-10">
      <NewBooking
        roomId={roomId}
        checkIn={checkIn}
        checkOut={checkOut}
        guests={Number(first(params.guests) ?? "2") || 2}
      />
    </div>
  );
}
