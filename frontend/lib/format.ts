const IDR = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const DATE_LONG = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

const DATE_SHORT = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function formatIDR(value: string | number): string {
  return IDR.format(Number(value));
}

export function formatDate(value: string | Date): string {
  return DATE_LONG.format(typeof value === "string" ? new Date(`${value}T00:00:00+07:00`) : value);
}

export function formatDateShort(value: string | Date): string {
  return DATE_SHORT.format(
    typeof value === "string" ? new Date(`${value}T00:00:00+07:00`) : value,
  );
}

export function fromISODate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu pembayaran",
  CONFIRMED: "Dikonfirmasi",
  CHECKED_IN: "Check-in",
  CHECKED_OUT: "Check-out",
  CANCELLED: "Dibatalkan",
  UNPAID: "Belum dibayar",
  PENDING_VERIFICATION: "Menunggu verifikasi",
  VERIFIED: "Terverifikasi",
  REJECTED: "Ditolak",
  CLEAN: "Bersih",
  DIRTY: "Perlu dibersihkan",
  MAINTENANCE: "Perawatan",
  ACTIVE: "Aktif",
  INACTIVE: "Nonaktif",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
