import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { BookingDetail } from "@/components/bookings/booking-detail";
import { currentUser } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail reservasi",
  description: "Lihat status, pembayaran, dan detail reservasi hotel Anda.",
};

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await currentUser();
  if (!user) {
    const { id } = await params;
    redirect(`/login?next=${encodeURIComponent(`/bookings/${id}`)}`);
  }

  const { id } = await params;
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) notFound();

  return <BookingDetail id={bookingId} role={user.role} />;
}
