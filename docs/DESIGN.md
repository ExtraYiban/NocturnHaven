# Arah desain antarmuka

Arahan ini dibuat dengan menjalankan skill `unslop` sebelum halaman pertama dibangun, lalu dipakai lagi sebagai pass akhir. Skill `unslop` dibuat oleh @heydamir dan dilisensikan CC BY 4.0.

## Arahan lima baris

- **Produk.** Nocturn Haven membantu tamu memesan kamar dan membantu Admin memverifikasi pembayaran serta operasional menginap.
- **Karakter.** Tenang, teliti, hangat.
- **Dunia.** Meja resepsionis menjelang malam: tinta navy, kertas timbang, map arsip, dan kunci kamar berplat kuningan.
- **Momen.** Kartu autentikasi dengan border atas navy empat piksel dan kartu status reservasi yang menampilkan tanggal, kamar, nominal, serta instruksi pembayaran yang nyata.
- **Tanda tangan.** Monogram `N` berserta garis emas 2px di bawah judul serif; garis yang sama menandai item navigasi Admin yang aktif.

## Audit awal

| Tanda slop | Lokasi | Tindakan |
|---|---|---|
| Teks Inggris dan logo Next.js | `frontend/app/page.tsx` bawaan | Diganti dengan beranda Bahasa Indonesia |
| Tata letak terpusat generik | `frontend/app/page.tsx` bawaan | Diganti split tidak simetris pada beranda; halaman autentikasi memakai satu kartu acuan |
| Mode gelap bawaan | halaman dan komponen awal | Dihapus; satu palet terang yang sengaja |
| Ikon beragam/emoji | tidak dipakai | Semua ikon memakai lucide, satu ukuran dan stroke |
| Warna ungu/gradien/glow | tidak dipakai | Palet navy, emas, dan slate; tanpa gradien hue |
| Teks di atas emas kontras rendah | tombol awal | Emas `#E5C170` selalu memakai teks navy `#111827` |

## Token yang dipakai

- Palet wajib: `--navy-900: #111827`, `--navy-800: #1E293B`, `--gold-400: #E5C170`, `--slate-100: #F1F5F9`, `--surface: #FFFFFF`, `--text-muted: #475569`, `--border: #E2E8F0`.
- Turunan: `--navy-700: #334155` untuk hover, `--gold-tint: #FBF5E6` untuk latar kalender dan bidang-focus lembut, `--danger: #9D3A35`, `--success: #316A4F`.
- Emas hanya untuk CTA, garis tanda tangan, selection, dan indikator aktif. Teks di atas emas memakai navy.
- Tipografi: Plus Jakarta Sans untuk antarmuka, Playfair Display untuk judul dan angka besar, keduanya via `next/font`.
- Radius: kontrol 8px, kartu 12px, panel 16px. Radius dalam = radius luar dikurangi padding.
- Grid: 4px. Tinggi kontrol minimal 44px, baris header 64px, padding halaman 24–40px, kartu autentikasi maksimal 28rem.
- Ukuran ikon 16–18px, stroke 1.5, satu set lucide, warna mengikuti peran teks.

## Urutan pass

1. Spacing: grid 4px, baris list seragam, label sejajar, kartu siblings memakai padding yang sama.
2. Warna: satu ramp netral, satu aksen emas, warna semantik hanya untuk status.
3. Ikon: lucide 16–18px, stroke 1.5, satu kolom ikon, ikon mengikuti arti label.
4. Copy: Bahasa Indonesia, kalimat pendek, tanpa tanda seru, klaim tak terbukti, atau label berhuruf kapital lebar.
5. Tipografi: dua keluarga font, berat 400/500, angka `tabular-nums`, format `id-ID`.
6. Layout: aplikasi memakai lebar penuh hingga 1440px; autentikasi memakai kartu terpusat sesuai acuan prompt.
7. Detail: kartu kunci/monogram, garis emas pendek, status badge, fokus keyboard terlihat.
8. Visual: pratinjau data reservasi nyata, bukan ilustrasi dekoratif.
9. Motion: hanya transisi warna dan opacitas singkat, tanpa `scroll-behavior` otomatis, loop, atau bounce.

## Pass akhir (setelah seluruh halaman terpasang)

Audit ulang memakai daftar tanda slop `unslop`, kode komponen, dan tangkapan layar nyata dari `/register`, `/rooms`, dan `/admin/bookings` pada Chrome. Hasilnya: tidak ada gradien hue, teks gradien, glow, blob, glassmorphism, emoji, ikon campuran, `animate-pulse`, `hover:scale`, `transition-all`, heading 800/900, label kapital berjejak lebar, angka campuran format, atau tanda seru. Perbaikan yang diterapkan pada pass akhir:

| Pass | Temuan | Tindakan |
|---|---|---|
| Motion | `scroll-behavior: smooth` pada `<html>` berjalan tanpa tujuan dan memicu peringatan Next.js | Properti dan atribut `data-scroll-behavior` dihapus; navigasi memakai perilaku standar peramban |
| Ikon | Ikon sidebar Admin untuk `Kamar` dan `Reservasi` tidak menggambarkan labelnya | `BedDouble` untuk Kamar, `CalendarCheck` untuk Reservasi, `LayoutGrid` untuk Tipe kamar; stroke tetap 1.5 |
| Copy | Dokumen arah desain masih menyebut token lama dan layout split autentikasi | Token dan layout diselaraskan dengan palet serta kartu registrasi yang menjadi acuan |
| Detail | Status badge memakai warna semantik harmonis beserta ikon lucide 14px stroke 1.5; `LoadingState` memakai bar skeleton statis tanpa `animate-pulse` | Tetap terbaca tanpa mengandalkan warna saja dan tanpa animasi loop |

Checklist akhir: satu ramp netral dengan tiga peran teks, satu emas sebagai aksen, target sentuh ≥44px, `:focus-visible` terlihat, `aria-live` untuk hasil mutasi, tabel dan kartu memakai radius bertingkat, dan seluruh teks tampilan berbahasa Indonesia.
