import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter").max(100),
  email: z.string().trim().toLowerCase().email("Masukkan alamat email yang valid"),
  phone: z
    .string()
    .trim()
    .regex(/^(?:\+62|62|0)8[1-9][0-9]{6,11}$/, "Gunakan nomor Indonesia, misalnya 081234567890"),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter")
    .regex(/[A-Za-z]/, "Kata sandi harus mengandung huruf")
    .regex(/\d/, "Kata sandi harus mengandung angka"),
});
export type RegisterValues = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Masukkan alamat email yang valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const searchSchema = z
  .object({
    check_in: z.string().min(1, "Pilih tanggal masuk"),
    check_out: z.string().min(1, "Pilih tanggal keluar"),
    guests: z.number().int().min(1, "Minimal satu tamu").max(20),
  })
  .refine((data) => data.check_out > data.check_in, {
    message: "Tanggal keluar harus setelah tanggal masuk",
    path: ["check_out"],
  });
export type SearchValues = z.infer<typeof searchSchema>;

export const bookingSchema = z
  .object({
    room_id: z.number().int().positive("Pilih satu kamar"),
    check_in_date: z.string().min(1, "Pilih tanggal check-in"),
    check_out_date: z.string().min(1, "Pilih tanggal check-out"),
    guest_count: z.number().int().min(1, "Minimal satu tamu").max(20),
  })
  .refine((data) => data.check_out_date > data.check_in_date, {
    message: "Tanggal check-out harus setelah check-in",
    path: ["check_out_date"],
  });
export type BookingValues = z.infer<typeof bookingSchema>;

const MAX_PROOF_BYTES = 2 * 1024 * 1024;
const ALLOWED_PROOF_TYPES = new Set(["image/jpeg", "image/png", "application/pdf"]);
const ALLOWED_PROOF_EXTENSIONS = new Set(["jpg", "jpeg", "png", "pdf"]);

export const paymentSchema = z
  .object({
    method: z.enum(["BANK_TRANSFER", "EWALLET", "CASH"]),
    proof: z.instanceof(File).optional().nullable(),
  })
  .superRefine((data, context) => {
    if (data.method === "CASH") return;
    if (!data.proof) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["proof"],
        message: "Bukti pembayaran wajib diunggah",
      });
      return;
    }
    const ext = data.proof.name.split(".").pop()?.toLowerCase() ?? "";
    const validType =
      ALLOWED_PROOF_TYPES.has(data.proof.type) || ALLOWED_PROOF_EXTENSIONS.has(ext);
    if (!validType) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["proof"],
        message: "Bukti harus berupa file JPG, PNG, atau PDF",
      });
    }
    if (data.proof.size > MAX_PROOF_BYTES) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["proof"],
        message: "Ukuran bukti maksimal 2 MB",
      });
    }
  });
export type PaymentValues = z.infer<typeof paymentSchema>;

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Pilih rating").max(5),
  comment: z.string().trim().max(1000, "Komentar maksimal 1000 karakter").optional(),
});
export type ReviewValues = z.infer<typeof reviewSchema>;

export const roomTypeSchema = z.object({
  name: z.string().trim().min(2, "Nama tipe kamar minimal 2 karakter").max(100),
  description: z.string().trim().max(500).optional().nullable(),
  capacity: z.number().int().min(1, "Kapasitas minimal 1").max(20),
  price_per_night: z.number().positive("Harga harus lebih dari nol"),
});
export type RoomTypeValues = z.infer<typeof roomTypeSchema>;

export const roomSchema = z.object({
  room_number: z.string().trim().min(1, "Nomor kamar wajib diisi").max(20),
  room_type_id: z.number().int().positive("Pilih tipe kamar"),
  status: z.enum(["CLEAN", "DIRTY", "MAINTENANCE"]),
});
export type RoomValues = z.infer<typeof roomSchema>;
