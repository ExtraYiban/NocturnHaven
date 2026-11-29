import type { Metadata } from "next";

import BookingsPage from "../bookings/page";

/** Alias sesuai sitemap SRS 3.0; rute legacy /bookings tetap berfungsi. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reservasi saya",
  description: "Lihat riwayat reservasi hotel Anda.",
};

export default function MyBookingsPage() {
  return <BookingsPage />;
}
