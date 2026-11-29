"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { bookingFlowHref, type BookingFlowValues } from "@/lib/booking-flow";
import { formatDate } from "@/lib/format";

export function GuestDetailsStep({ values }: { values: BookingFlowValues }) {
  const user = useQuery({ queryKey: ["me"], queryFn: () => api.me() });
  const backHref = bookingFlowHref("dates", values);
  const nextHref = bookingFlowHref("review", values);

  if (user.isPending) return <LoadingState label="Menyiapkan data pemesan" />;
  if (user.isError) {
    return <ErrorState message={errorMessage(user.error)} onRetry={() => void user.refetch()} />;
  }
  if (!user.data) {
    return <ErrorState message="Data pemesan tidak ditemukan. Masuk kembali untuk melanjutkan." />;
  }

  return (
    <section className="border border-line bg-white p-6 sm:p-8">
      <h2 className="font-serif text-xl font-normal text-charcoal">Identitas pemesan</h2>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-muted">
        Reservasi menggunakan data akun yang sudah terverifikasi. Periksa kembali sebelum memilih kamar.
      </p>
      <dl className="mt-7 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Nama lengkap</dt>
          <dd className="mt-1 text-base text-charcoal">{user.data.name}</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Email</dt>
          <dd className="mt-1 text-base text-charcoal">{user.data.email}</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Nomor telepon</dt>
          <dd className="mt-1 text-base text-charcoal">{user.data.phone ?? "Belum diisi"}</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Jumlah tamu</dt>
          <dd className="mt-1 text-base tabular-nums text-charcoal">{values.guests} orang</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-in</dt>
          <dd className="mt-1 text-base tabular-nums text-charcoal">{formatDate(values.checkIn)}</dd>
        </div>
        <div>
          <dt className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-out</dt>
          <dd className="mt-1 text-base tabular-nums text-charcoal">{formatDate(values.checkOut)}</dd>
        </div>
      </dl>
      <p role="status" aria-live="polite" className="mt-6 text-sm text-ink-muted">
        Tanggal dan jumlah tamu dapat diubah sebelum melanjutkan.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Button asChild variant="outline">
          <Link href={backHref}>Ubah tanggal</Link>
        </Button>
        <Button asChild>
          <Link href={nextHref}>Lanjut pilih kamar</Link>
        </Button>
      </div>
    </section>
  );
}
