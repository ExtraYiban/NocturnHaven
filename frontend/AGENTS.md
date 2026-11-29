# Nocturn Haven — instruksi proyek

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Arah desain: Aurelia Grand + shadcn/ui (keputusan pengguna)

Keputusan ini **menggantikan** arah visual lama (navy/gold/slate + Plus Jakarta Sans) pada `docs/DECISIONS.md` bagian 4. Jangan lagi memakai token lama sebagai acuan utama.

- Referensi visual utama: [Aurelia Grand](https://github.com/Sejontop/aurelia-grand) — demo: https://aurelia-grand-gamma.vercel.app. Pakai sebagai referensi komposisi, hierarki tipografi, palet, spacing, navigasi/header, hero, presentasi kamar, antarmuka reservasi, kartu, tombol, dan transisi. Jangan menyalin template generik; terjemahkan identitas visualnya ke kebutuhan Nocturn Haven. Jika kode sumber dipakai ulang, periksa lisensinya lebih dulu; utamakan implementasi setara di codebase ini.
- Filosofi: **modern luxury / quiet luxury** — eksklusif, elegan, hangat, tenang, dan presisi. Hasil akhir harus terasa seperti situs hotel butik lima bintang, bukan dashboard SaaS atau halaman landing AI generik.
- Prioritas: whitespace lapang, hierarki jelas, fotografi arsitektur besar, tipografi editorial, dan proporsi yang terukur. Hindari gradient berlebih, rounded card berlebihan, shadow berat, warna jenuh, animasi tidak perlu, gold di mana-mana, dan layout padat.
- Warna (token dasar; definisikan sekali di `app/globals.css` dan pakai lewat nama token): Warm Ivory `#F7F4ED`, Charcoal `#222321`, Muted Gold `#B49A65`, Soft Beige `#E9E3D8`, Putih `#FFFFFF`, Muted Text `#77746E`. Ivory/netral jadi fondasi, charcoal untuk kontras kuat, muted gold hanya aksen terukur (CTA/underline/detail), bukan pewarnaan masal.
- Tipografi: judul Playfair Display (atau serif editorial setara), isi Inter (atau sans-serif bersih setara). Headline besar editorial, lebar paragraf terbatasi, letter spacing dan line height konsisten, hierarchy yang jelas di semua breakpoint.
- **shadcn/ui** adalah fondasi komponen: Button, Card, Input, Label, Select, Calendar, Popover, Dialog, Sheet, Tabs, Accordion, Badge, Separator, Skeleton. Sebelum menulis komponen, periksa struktur proyek, versi Tailwind (v4), file `components.json`, dan komponen yang sudah ada di `components/ui/` (`badge`, `confirm-dialog`, `drawer`, `field`, `states`, `toast`). Pakai ulang yang ada; jangan mengganti API yang sudah dipakai halaman tanpa alasan. Jika `components.json`/CLI belum tersedia, siapkan konfigurasi sesuai konvensi Tailwind v4; bila network tidak mendukung, nyatakan keterbatasan dan bangun primitive lokal yang mengikuti pola shadcn — jangan berpura-pura library terpasang.
- Jangan biarkan gaya default shadcn/ui apa adanya. Sesuaikan token, radius, bayangan, dan fokus dengan bahasa visual Aurelia Grand. Satukan gaya tombol/kartu/input di satu tempat; jangan ada variasi tombol per halaman. Ikon lucide dengan `strokeWidth` 1.5, konsisten di semua tempat. Pertahankan navigasi keyboard, fokus terlihat, dan target sentuh minimal 44px.
- Gelar halaman yang perlu mengikuti arah ini: beranda, katalog/detail tipe kamar, pencarian kamar, booking, auth, detail reservasi, dan seluruh panel Admin. Terjemahkan ke dalam batas aplikasi yang sudah ada; jangan menambah section (dining/spa/galeri/testimoni/lokasi) hanya untuk memperpanjang halaman bila tidak ada data dan fungsi nyata di baliknya.

## Batasan yang tetap berlaku

- **Preserve functionality**: jangan menimpa logika bisnis, integrasi backend, kontrak API, autentikasi/otorisasi, model database, routing, dan alur reservasi yang sudah berjalan. Redesign bukan rewrite.
- Pisahkan komponen UI reusable dari implementasi spesifik halaman; hindari komponen raksasa. Jangan tambah dependency kecuali memberi fungsi yang benar-benar tidak bisa dilakukan stack saat ini. Jangan ganti fungsi yang bekerja dengan mockup statis; bila backend belum menyediakan data, katakan secara eksplisit.
- Tetap patuh `SRS-Hotel.md`, `new.txt`, dan `docs/DECISIONS.md` untuk ruang lingkup MVP: tidak menambah fitur Bagian 10 (loyalty, promo, notifikasi/email, payment gateway, review publik, audit log, dll.). Semua teks UI dan error Bahasa Indonesia; identifier kode Bahasa Inggris; format angka/tanggal `id-ID`.
- Komponen baru wajib punya kondisi loading, empty, error, dan sukses; `aria-live` untuk umpan balik; fokus keyboard; serta perilaku responsif desktop/laptop/tablet/mobile yang benar-benar diuji, bukan hanya layout desktop yang diperkecil.

## Alur kerja dan gate

1. Analisis: baca panduan Next.js di `node_modules/next/dist/docs/`, periksa komponen/token yang ada, lalu tentukan halaman yang perlu diubah.
2. Design system: tetapkan token, tipografi, dan primitive UI yang dipakai bersama sebelum menyentuh halaman.
3. Implementasi: ubah satu lapis pada satu waktu; jaga perilaku dan test yang sudah ada tetap lulus.
4. QA: jalankan `npm run lint && npx tsc --noEmit && npm run build`, lalu `npm run test:e2e` dengan `PYTHON_BIN` dan `DATABASE_URL` yang sesuai. Hentikan server `next dev` lama sebelum e2e agar Playwright tidak memakai bundle stale. Periksa console browser, navigasi, interaksi, dan responsivitas; perbaiki regresi sebelum selesai.
