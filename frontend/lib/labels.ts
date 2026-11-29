/**
 * Label tipe kamar untuk tampilan. Nilai yang disimpan API tetap dipakai
 * sebagai kunci data; hanya teks yang diterjemahkan ke Bahasa Indonesia.
 */
const ROOM_TYPE_LABELS: Record<string, string> = {
  standard: "Standar",
  deluxe: "Mewah",
  suite: "Ruang Keluarga",
  premier: "Utama",
  family: "Keluarga",
  "family deluxe": "Keluarga Mewah",
};

export function roomTypeName(value: string | null | undefined): string {
  const name = (value ?? "").trim();
  return ROOM_TYPE_LABELS[name.toLowerCase()] ?? name;
}
