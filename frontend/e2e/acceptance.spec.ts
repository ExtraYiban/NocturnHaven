import { expect, test } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@nocturnhaven.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "Admin1234";
const GUEST_EMAIL = process.env.GUEST_EMAIL ?? "tamu@nocturnhaven.com";
const GUEST_PASSWORD = process.env.GUEST_PASSWORD ?? "Tamu1234";

function jakartaDate(offsetDays: number): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(Date.now() + offsetDays * 86_400_000));
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

async function login(page: import("@playwright/test").Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test("AC-11: registrasi sampai review melalui antarmuka", async ({ page }) => {
  const password = "Tamu1234";
  const email = `e2e-${Date.now()}@example.com`;
  const checkIn = jakartaDate(0);
  const checkOut = jakartaDate(1);

  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Pendaftaran Akun Tamu Baru" })).toBeVisible();
  await page.getByLabel("Nama Lengkap").fill("Tamu E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Nomor Telepon").fill("081234567890");
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Buat Akun" }).click();

  await expect(page).toHaveURL(/\/login\?registered=1/);
  await expect(page.getByText("Akun berhasil dibuat. Masuk untuk melanjutkan reservasi.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();

  await expect(page).toHaveURL(/\/rooms/);
  await page.goto(`/rooms?check_in=${checkIn}&check_out=${checkOut}&guests=1`);
  await expect(page.getByRole("heading", { name: "Kamar tersedia" })).toBeVisible();
  const roomButton = page.getByRole("button", { name: /^Kamar \d+/ }).first();
  const roomNumber = ((await roomButton.textContent()) ?? "").match(/\d+/)?.[0] ?? "";
  expect(roomNumber).not.toBe("");
  await roomButton.click();
  await page.getByRole("link", { name: /^Pesan Kamar \d+/ }).click();

  await expect(page).toHaveURL(/\/booking\/new/);
  await expect(page.getByRole("heading", { name: "Konfirmasi reservasi" })).toBeVisible();
  await page.getByRole("button", { name: "Buat Reservasi" }).click();

  await expect(page).toHaveURL(/\/bookings\/\d+/);
  const bookingId = page.url().match(/\/bookings\/(\d+)/)?.[1];
  expect(bookingId).toBeTruthy();

  await page.locator('input[type="file"]').setInputFiles({
    name: "bukti.png",
    mimeType: "image/png",
    buffer: Buffer.from("89504e470d0a1a0a", "hex"),
  });
  await page.getByRole("button", { name: "Kirim pembayaran" }).click();
  await expect(page.getByText("Menunggu verifikasi Admin")).toBeVisible();

  await page.getByRole("button", { name: "Keluar" }).click();
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await expect(page).toHaveURL(/\/admin/);

  await page.goto("/admin/payments");
  const paymentArticle = page.locator("article").filter({ hasText: `Reservasi #${bookingId}` });
  await expect(paymentArticle).toBeVisible();
  await paymentArticle.getByRole("button", { name: "Setujui" }).click();
  await expect(page.getByText("Pembayaran berhasil diverifikasi.")).toBeVisible();

  await page.goto("/admin/rooms");
  const roomRow = page.locator("tbody tr").filter({ hasText: roomNumber }).first();
  await roomRow.getByRole("button", { name: `Ubah kamar ${roomNumber}` }).click();
  await page.locator("select#status").selectOption("CLEAN");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Kamar berhasil diperbarui.")).toBeVisible();

  await page.goto("/admin/bookings");
  const bookingRow = page.locator("tbody tr").filter({ hasText: `#${bookingId}` }).first();
  await expect(bookingRow.getByRole("button", { name: "Check-in" })).toBeEnabled();
  await bookingRow.getByRole("button", { name: "Check-in" }).click();
  await expect(page.getByText("Check-in berhasil dicatat.")).toBeVisible();
  await expect(bookingRow.getByRole("button", { name: "Check-out" })).toBeEnabled();
  await bookingRow.getByRole("button", { name: "Check-out" }).click();
  await expect(page.getByText("Check-out berhasil dicatat.")).toBeVisible();

  await page.getByRole("button", { name: "Keluar" }).click();
  await login(page, email, password);
  await page.goto(`/bookings/${bookingId}`);
  await expect(page.getByRole("heading", { name: "Bagikan pengalaman menginap" })).toBeVisible();
  await page.getByRole("button", { name: "4", exact: true }).click();
  await page.getByLabel("Komentar (opsional)").fill("Kamar bersih dan proses reservasi jelas.");
  await page.getByRole("button", { name: "Kirim ulasan" }).click();
  await expect(page.getByText("Terima kasih, ulasan Anda tersimpan.")).toBeVisible();
});

test("AC-09: Guest tidak dapat mengakses halaman Admin", async ({ page }) => {
  await login(page, GUEST_EMAIL, GUEST_PASSWORD);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/rooms/);
});

test("NFR-USE-01: Visitor lanjut ke reservasi setelah masuk", async ({ page }) => {
  const roomsResponse = await page.request.get("/api/v1/rooms");
  expect(roomsResponse.ok()).toBeTruthy();
  const rooms = (await roomsResponse.json()) as { id: number }[];
  expect(rooms.length).toBeGreaterThan(0);

  const target = `/booking/new?room_id=${rooms[0]?.id}&check_in_date=${jakartaDate(0)}&check_out_date=${jakartaDate(1)}&guests=1`;
  await page.goto(target);
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByLabel("Email").fill(GUEST_EMAIL);
  await page.locator('input[name="password"]').fill(GUEST_PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/booking\/new\?/);
  await expect(page.getByRole("heading", { name: "Konfirmasi reservasi" })).toBeVisible();
});

test("D-09 & Admin UX: dialog batal CONFIRMED, dropdown kamar cepat, filter pembayaran, perlu tindakan", async ({
  page,
}) => {
  await login(page, GUEST_EMAIL, GUEST_PASSWORD);
  await page.goto("/bookings");
  const confirmedRow = page.locator("tbody tr").filter({ hasText: "302" }).first();
  await expect(confirmedRow).toBeVisible();
  await confirmedRow.getByRole("link", { name: "Detail" }).click();
  await expect(page.getByRole("button", { name: "Batalkan reservasi" })).toBeVisible();
  await page.getByRole("button", { name: "Batalkan reservasi" }).click();
  await expect(page.getByText(/Pengembalian dana tidak diproses oleh sistem/)).toBeVisible();
  await page.getByRole("button", { name: "Kembali" }).click();

  await page.getByRole("button", { name: "Keluar" }).click();
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await expect(page.getByRole("heading", { name: "Perlu tindakan" })).toBeVisible();
  await page.getByRole("link", { name: "Siap check-in" }).click();
  await expect(page).toHaveURL(/\/admin\/bookings\?status=CONFIRMED/);

  await page.goto("/admin/payments");
  await page.getByLabel("Filter status").selectOption("ALL");
  await expect(page.locator("article").first()).toBeVisible();

  await page.goto("/admin/rooms");
  const select203 = page.getByLabel("Ubah status cepat kamar 203");
  await select203.selectOption("CLEAN");
  await expect(page.getByText("Status kamar 203 berhasil diubah menjadi Bersih.")).toBeVisible();
  await select203.selectOption("DIRTY");
  await expect(page.getByText("Status kamar 203 berhasil diubah menjadi Perlu dibersihkan.")).toBeVisible();
});

test("Paket inti: dasbor, laporan CSV, palet ⌘K, dan detail tipe kamar", async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await expect(page.getByRole("heading", { name: "Ringkasan operasional" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reservasi terbaru" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kondisi kamar" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Akses cepat" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Perlu tindakan" })).toBeVisible();

  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Palet perintah" });
  await expect(palette).toBeVisible();
  await palette.getByLabel("Cari halaman").fill("Laporan");
  await palette.getByRole("option", { name: /Laporan/ }).click();
  await expect(page).toHaveURL(/\/admin\/reports/);

  await expect(page.getByRole("heading", { name: "Laporan operasional" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Grafik jumlah reservasi/ })).toBeVisible();
  await page.getByRole("button", { name: "30 hari" }).click();
  await expect(page.getByRole("button", { name: "30 hari" })).toHaveAttribute("aria-pressed", "true");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Ekspor CSV" }).click();
  expect((await download).suggestedFilename()).toBe("laporan-nocturn-haven-30-hari.csv");
  await expect(page.getByText("Laporan CSV berhasil diunduh.")).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "Harga tertinggi" }).click();
  await expect(page.getByText(/Menampilkan \d+ dari \d+ tipe kamar/)).toBeVisible();
  await page.getByRole("link", { name: /Lihat detail tipe kamar/ }).first().click();
  await expect(page).toHaveURL(/\/room-types\/\d+/);
  await expect(page.getByRole("link", { name: "Cari kamar tersedia" })).toBeVisible();
});

test("Detail pembayaran: alasan tolak dan riwayat bukti melalui UI", async ({ page }) => {
  const reason = "Nominal pada bukti tidak sesuai dengan total reservasi";
  const checkIn = jakartaDate(10);
  const checkOut = jakartaDate(11);

  await login(page, GUEST_EMAIL, GUEST_PASSWORD);
  await page.goto(`/rooms?check_in=${checkIn}&check_out=${checkOut}&guests=1`);
  await page.getByRole("button", { name: /^Kamar \d+/ }).first().click();
  await page.getByRole("link", { name: /^Pesan Kamar \d+/ }).click();
  await page.getByRole("button", { name: "Buat Reservasi" }).click();
  await expect(page).toHaveURL(/\/bookings\/\d+/);
  const bookingId = page.url().match(/\/bookings\/(\d+)/)?.[1];
  expect(bookingId).toBeTruthy();

  const proof = { name: "bukti.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a", "hex") };
  await page.locator('input[type="file"]').setInputFiles(proof);
  await page.getByRole("button", { name: "Kirim pembayaran" }).click();
  await expect(page.getByText("Menunggu verifikasi Admin")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Riwayat bukti pembayaran" })).toBeVisible();

  await page.getByRole("button", { name: "Keluar" }).click();
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await page.goto("/admin/payments?status=PENDING_VERIFICATION");
  const article = page.locator("article").filter({ hasText: `Reservasi #${bookingId}` });
  await expect(article).toBeVisible();
  await article.getByRole("button", { name: "Tolak" }).click();
  await page.getByLabel("Alasan penolakan").fill(reason);
  await page.getByRole("button", { name: "Ya, tolak pembayaran" }).click();
  await expect(page.getByText("Pembayaran ditolak.")).toBeVisible();

  await page.getByRole("button", { name: "Keluar" }).click();
  await login(page, GUEST_EMAIL, GUEST_PASSWORD);
  await page.goto(`/bookings/${bookingId}`);
  await expect(page.getByText(new RegExp(reason))).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(proof);
  await page.getByRole("button", { name: "Kirim pembayaran" }).click();
  await expect(page.locator("ol li").filter({ hasText: "bukti.png" })).toHaveCount(2);
  await expect(page.getByText(new RegExp(reason))).toHaveCount(0);
});
