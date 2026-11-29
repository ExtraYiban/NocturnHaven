# Arah desain antarmuka

Arahan ini dibuat dengan menjalankan skill `unslop` sebelum halaman pertama dibangun, lalu dipakai lagi sebagai pass akhir. Skill `unslop` dibuat oleh @heydamir dan dilisensikan CC BY 4.0.

## Arahan lima baris

- **Produk.** Aurum Hotel membantu tamu memesan kamar dan membantu Admin memverifikasi pembayaran serta operasional menginap.
- **Karakter.** Tenang, teliti, hangat.
- **Dunia.** Meja resepsionis menjelang malam: lampu meja kuning, map kayu, buku tamu, dan kunci kamar berplat kuningan.
- **Momen.** Kartu kunci kuningan pada pratinjau reservasi dan satu status operasional yang memakai aksen emas di panel Admin.
- **Tanda tangan.** Kartu kunci kecil bertanda `A` yang muncul di logo dan di samping judul ringkasan reservasi.

## Audit awal

| Tanda slop | Lokasi | Tindakan |
|---|---|---|
| Teks Inggris dan logo Next.js | `frontend/app/page.tsx` bawaan | Diganti dengan beranda Bahasa Indonesia |
| Tata letak terpusat generik | `frontend/app/page.tsx` bawaan | Diganti split yang tidak simetris |
| Mode gelap bawaan | halaman dan komponen awal | Dihapus; satu palet terang yang sengaja |
| Ikon beragam/emoji | tidak dipakai | Semua ikon memakai lucide, satu ukuran dan stroke |
| Warna ungu/gradien/glow | tidak dipakai | Palet navy, emas, dan slate; tanpa gradien hue |

## Token yang dipakai

- Netral: `#0d1729`, `#152441`, `#1d3356`, `#2c4874`, `#f7f8fa`, `#eef1f5`, `#dce2ea`, `#475569`, `#0f172a`.
- Aksen: `#b08a3e` untuk tombol utama dan penanda; `#8a6a2c` untuk teks di atas permukaan terang agar kontras.
- Permukaan hangat: `#fbf8f1` dan `#f4ecdb` hanya untuk kertas reservasi dan kartu kunci.
- Tipografi: Plus Jakarta Sans untuk antarmuka, Playfair Display untuk judul dan angka besar.
- Radius: kontrol 8px, kartu 12px, panel 16px. Radius dalam = radius luar dikurangi padding.
- Grid: 4px. Tinggi kontrol 44px, baris navigasi 64px, padding halaman 24–32px.

## Urutan pass

1. Spacing: grid 4px, baris list seragam, label sejajar.
2. Warna: satu ramp netral, satu aksen, warna semantik hanya untuk status.
3. Ikon: lucide 18px, stroke 1.5, satu kolom ikon.
4. Copy: Bahasa Indonesia, kalimat pendek, tanpa tanda seru atau klaim tak terbukti.
5. Tipografi: dua keluarga font, berat 400/500, angka `tabular-nums`.
6. Layout: aplikasi memakai lebar penuh hingga 1440px; halaman autentikasi memakai split 5/7.
7. Detail: kartu kunci, garis emas pendek, status badge, fokus keyboard terlihat.
8. Visual: pratinjau dokumen reservasi nyata, bukan ilustrasi dekoratif.
9. Motion: hanya transisi warna dan opacitas singkat, tanpa loop atau bounce.
