export type Role = "GUEST" | "ADMIN";
export type BookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PENDING_VERIFICATION" | "VERIFIED" | "REJECTED";
export type RoomStatus = "CLEAN" | "DIRTY" | "MAINTENANCE";

export interface ApiErrorShape {
  error: { code: string; message: string; fields: { field: string; message: string }[] };
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: "ACTIVE" | "INACTIVE";
  created_at: string;
}

export interface RoomType {
  id: number;
  name: string;
  description: string | null;
  capacity: number;
  price_per_night: string;
  currency: string;
}

export interface Room {
  id: number;
  room_number: string;
  room_type_id: number;
  room_type_name: string;
  capacity: number;
  price_per_night: string;
  status: RoomStatus;
  room_type?: RoomType;
}

export interface BookingAction {
  allowed: boolean;
  reason: string;
}

export interface PaymentBookingSummary {
  id: number;
  guest_name: string;
  room_number: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
  total_amount: string;
}

export interface PaymentProof {
  id: number;
  original_name: string;
  mime_type: string | null;
  uploaded_at: string;
}

export interface Payment {
  id: number;
  booking_id: number;
  amount: string;
  method: string;
  method_label: string;
  status: PaymentStatus;
  proof_available: boolean;
  proof_mime?: string | null;
  verified_at: string | null;
  instructions: string;
  booking_summary: PaymentBookingSummary | null;
  rejection_reason: string | null;
  proofs: PaymentProof[];
}

export interface Review {
  id: number;
  booking_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface Booking {
  id: number;
  guest_id: number;
  guest_name: string;
  guest_email: string;
  room: Room;
  check_in_date: string;
  check_out_date: string;
  guest_count: number;
  nights: number;
  status: BookingStatus;
  status_label: string;
  total_amount: string;
  currency: string;
  created_at: string;
  checked_in_at: string | null;
  checked_out_at: string | null;
  actions: Record<"cancel" | "check_in" | "check_out" | "review" | "payment", BookingAction>;
  payment_instructions: Record<string, string>;
  payment: Payment | null;
  review: Review | null;
}

export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface ReportSummary {
  bookings: Record<BookingStatus, number>;
  payments: { verified_count: number; verified_total: string };
  rooms: Record<RoomStatus, number>;
}

export interface ReportDay {
  date: string;
  bookings: number;
  revenue: string;
}

export interface RoomTypeReport {
  room_type: string;
  bookings: number;
  value: string;
}
