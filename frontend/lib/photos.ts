/**
 * Foto ilustratif untuk tampilan. Model data tipe kamar tidak memiliki field
 * gambar (SRS), jadi pemetaan ini hanya untuk presentasi dan tidak mengubah
 * kontrak API.
 */
export const photos = {
  hero: "/images/hero.jpg",
  reserve: "/images/reserve.jpg",
  detail: "/images/detail.jpg",
} as const;

const roomPhotos = ["/images/standard.jpg", "/images/deluxe.jpg", "/images/suite.jpg"] as const;

export function roomPhoto(name: string | undefined, id: number): string {
  const normalized = (name ?? "").toLowerCase();
  if (normalized.includes("suite")) return "/images/suite.jpg";
  if (normalized.includes("deluxe")) return "/images/deluxe.jpg";
  if (normalized.includes("standard")) return "/images/standard.jpg";
  return roomPhotos[id % roomPhotos.length] ?? roomPhotos[0];
}
