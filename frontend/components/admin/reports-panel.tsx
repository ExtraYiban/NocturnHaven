"use client";

import { useQuery } from "@tanstack/react-query";
import { ChartColumn, ChartNoAxesCombined, Download } from "lucide-react";
import { useState } from "react";

import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api/client";
import { formatDateShort, formatIDR } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";
import type { ReportDay, RoomTypeReport } from "@/lib/api/types";

type Range = 7 | 30 | 90;

const RANGES: { value: Range; label: string }[] = [
  { value: 7, label: "7 hari" },
  { value: 30, label: "30 hari" },
  { value: 90, label: "90 hari" },
];

function areaPoints(data: ReportDay[], key: "bookings" | "revenue") {
  const values = data.map((item) => (key === "bookings" ? item.bookings : Number(item.revenue)));
  const maximum = Math.max(1, ...values);
  const left = 48;
  const right = 48;
  const top = 18;
  const innerWidth = 720 - left - right;
  const innerHeight = 240 - top - 44;
  return data.map((item, index) => ({
    item,
    x: left + (data.length === 1 ? innerWidth / 2 : (index * innerWidth) / (data.length - 1)),
    y: top + innerHeight * (1 - values[index] / maximum),
    value: values[index],
  }));
}

function TrendChart({ data }: { data: ReportDay[] }) {
  const bookings = areaPoints(data, "bookings");
  const revenue = areaPoints(data, "revenue");
  const baseline = 240 - 44;
  const line = (points: typeof bookings) =>
    points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const bookingLine = line(bookings);
  const bookingArea = `${bookingLine} L ${bookings[bookings.length - 1]?.x ?? 48} ${baseline} L ${bookings[0]?.x ?? 48} ${baseline} Z`;
  const labelStep = Math.max(1, Math.ceil(data.length / 6));

  return (
    <div>
      <div className="overflow-x-auto">
        <div className="min-w-[540px]">
          <svg
            viewBox="0 0 720 240"
            role="img"
            aria-label="Grafik jumlah reservasi dan pendapatan terverifikasi per hari"
            className="h-auto w-full"
            preserveAspectRatio="xMidYMid meet"
          >
            <title>Tren reservasi dan pendapatan</title>
            <desc>
              {data.map((item) => `${formatDateShort(item.date)}: ${item.bookings} reservasi, ${formatIDR(item.revenue)}`).join("; ")}
            </desc>
            {[0, 0.5, 1].map((ratio) => {
              const y = 18 + (baseline - 18) * ratio;
              return <line key={ratio} x1="48" x2="672" y1={y} y2={y} stroke="#e2dbcd" strokeWidth="1" />;
            })}
            <path d={bookingArea} fill="#f7f4ed" />
            <path d={bookingLine} fill="none" stroke="#222321" strokeWidth="2.2" strokeLinejoin="round" />
            <path d={line(revenue)} fill="none" stroke="#b49a65" strokeWidth="2.2" strokeLinejoin="round" />
            {bookings.map((point, index) =>
              index % labelStep === 0 || index === bookings.length - 1 ? (
                <text key={point.item.date} x={point.x} y="228" textAnchor="middle" fontSize="11" fill="#6f6c66">
                  {formatDateShort(point.item.date)}
                </text>
              ) : null,
            )}
            <circle
              cx={bookings[bookings.length - 1]?.x ?? 48}
              cy={bookings[bookings.length - 1]?.y ?? baseline}
              r="4.5"
              fill="#b49a65"
              stroke="#222321"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-5 text-sm text-ink-secondary">
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-6 bg-charcoal" aria-hidden /> Reservasi
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-6 bg-gold" aria-hidden /> Pendapatan terverifikasi
        </span>
      </div>
      <details className="mt-4 border-t border-line pt-3 text-sm">
        <summary className="inline-flex min-h-12 cursor-pointer items-center font-medium text-charcoal">
          Lihat data harian dalam tabel
        </summary>
        <div className="mt-3 max-h-72 overflow-auto rounded-[2px] border border-line">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-line bg-ivory text-left text-sm text-ink-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Tanggal</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Reservasi</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Pendapatan</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.date} className="border-t border-line first:border-t-0">
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums">{formatDateShort(item.date)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{item.bookings}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatIDR(item.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function BreakdownChart({ data }: { data: RoomTypeReport[] }) {
  const maximum = Math.max(1, ...data.map((item) => item.bookings));
  return (
    <ul className="mt-6 space-y-5">
      {data.map((item) => (
        <li key={item.room_type}>
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="font-medium text-charcoal">{roomTypeName(item.room_type)}</span>
            <span className="tabular-nums text-ink-secondary">
              {item.bookings} reservasi · {formatIDR(item.value)}
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-[2px] border border-line bg-ivory" aria-hidden>
            <div
              className="h-full bg-charcoal"
              style={{ width: `${Math.max(4, (item.bookings / maximum) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function buildCsv(days: Range, series: ReportDay[], breakdown: RoomTypeReport[]): string {
  const rows: (string | number)[][] = [
    ["Laporan Nocturn Haven", `Periode ${days} hari`],
    [],
    ["Tanggal", "Reservasi", "Pendapatan terverifikasi (IDR)"],
    ...series.map((item) => [item.date, item.bookings, item.revenue]),
    [],
    ["Tipe kamar", "Reservasi", "Total nilai reservasi (IDR)"],
    ...breakdown.map((item) => [roomTypeName(item.room_type), item.bookings, item.value]),
  ];
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(";")).join("\r\n")}\r\n`;
}

export function ReportsPanel() {
  const toast = useToast();
  const [days, setDays] = useState<Range>(7);
  const seriesQuery = useQuery({
    queryKey: ["admin-report-timeseries", days],
    queryFn: () => api.reportTimeseries(days),
  });
  const breakdownQuery = useQuery({
    queryKey: ["admin-report-room-types"],
    queryFn: () => api.reportRoomTypes(),
  });

  const series = seriesQuery.data ?? [];
  const breakdown = breakdownQuery.data ?? [];
  const isPending = seriesQuery.isPending || breakdownQuery.isPending;
  const isError = seriesQuery.isError || breakdownQuery.isError;
  const error = seriesQuery.error ?? breakdownQuery.error;
  const refetch = () => {
    void seriesQuery.refetch();
    void breakdownQuery.refetch();
  };

  const exportCsv = () => {
    const csv = buildCsv(days, series, breakdown);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-nocturn-haven-${days}-hari.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    toast.success("Laporan CSV berhasil diunduh.");
  };

  return (
    <div>
      <p className="text-sm text-ink-muted">Administrasi</p>
      <h1 className="signature-rule mt-2 font-serif text-3xl text-charcoal sm:text-4xl">Laporan operasional</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-ink-secondary">
        Reservasi dibuat dan pembayaran terverifikasi per hari, ditambah distribusi reservasi per tipe kamar. Data diambil langsung dari database hotel.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-line bg-white p-5">
        <div>
          <p className="text-sm font-medium text-charcoal-soft">Periode grafik</p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Periode grafik">
            {RANGES.map((range) => (
              <button
                key={range.value}
                type="button"
                aria-pressed={days === range.value}
                onClick={() => setDays(range.value)}
                className={`min-h-12 rounded-[2px] px-4 text-sm transition-colors ${
                  days === range.value
                    ? "bg-charcoal font-medium text-white"
                    : "border border-line text-charcoal hover:bg-ivory"
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex min-h-12 items-center gap-2 rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep"
        >
          <Download size={17} strokeWidth={1.5} aria-hidden />
          Ekspor CSV
        </button>
      </div>

      {isPending && <div className="mt-6"><LoadingState label="Memuat laporan" /></div>}
      {isError && (
        <div className="mt-6">
          <ErrorState message={errorMessage(error)} onRetry={refetch} />
        </div>
      )}
      {!isPending && !isError && series.length === 0 && breakdown.length === 0 && (
        <div className="mt-6">
          <EmptyState title="Belum ada data laporan" description="Reservasi dan pembayaran akan ditampilkan di sini." />
        </div>
      )}

      {!isPending && !isError && (series.length > 0 || breakdown.length > 0) && (
        <div className="mt-6 grid gap-6 xl:grid-cols-12">
          <section className="min-w-0 rounded-[2px] border border-line border-t-2 border-t-gold bg-white p-6 xl:col-span-8">
            <div className="flex items-center gap-3">
              <ChartNoAxesCombined size={20} strokeWidth={1.5} className="text-charcoal" aria-hidden />
              <h2 className="font-serif text-xl text-charcoal">Tren reservasi dan pendapatan</h2>
            </div>
            <p className="mt-2 text-sm text-ink-secondary">
              {series.length} hari terakhir · total {series.reduce((sum, item) => sum + item.bookings, 0)} reservasi
            </p>
            <div className="mt-6">
              <TrendChart data={series} />
            </div>
          </section>

          <section className="min-w-0 rounded-[2px] border border-line border-t-2 border-t-gold bg-white p-6 xl:col-span-4">
            <div className="flex items-center gap-3">
              <ChartColumn size={20} strokeWidth={1.5} className="text-charcoal" aria-hidden />
              <h2 className="font-serif text-xl text-charcoal">Distribusi tipe kamar</h2>
            </div>
            <p className="mt-2 text-sm text-ink-secondary">Jumlah reservasi tidak dibatalkan per tipe kamar.</p>
            {breakdown.length === 0 ? (
              <div className="mt-5">
                <EmptyState title="Belum ada reservasi" description="Distribusi akan muncul setelah reservasi dibuat." />
              </div>
            ) : (
              <BreakdownChart data={breakdown} />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
