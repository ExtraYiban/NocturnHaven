import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { BookingList } from "@/components/bookings/booking-list";
import { currentUser } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reservasi saya",
  description: "Lihat riwayat reservasi hotel Anda.",
};

export default async function BookingsPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=%2Fbookings");
  if (user.role === "ADMIN") redirect("/admin");

  return <BookingList />;
}
