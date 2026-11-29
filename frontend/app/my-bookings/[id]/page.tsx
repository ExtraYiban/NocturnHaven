import type { Metadata } from "next";

import BookingDetailPage from "../../bookings/[id]/page";

/** Alias sesuai sitemap SRS 3.0; rute legacy /bookings/[id] tetap berfungsi. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail reservasi",
  description: "Lihat status, pembayaran, dan detail reservasi hotel Anda.",
};

export default function MyBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <BookingDetailPage params={params} />;
}
