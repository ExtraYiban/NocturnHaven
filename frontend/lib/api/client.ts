"use client";

import type {
  ApiErrorShape,
  Booking,
  Page,
  Payment,
  ReportDay,
  ReportSummary,
  Review,
  Room,
  RoomStatus,
  RoomType,
  RoomTypeReport,
  User,
} from "./types";

const BASE = "/api/v1";

export class ApiClientError extends Error {
  status: number;
  payload: ApiErrorShape;

  constructor(status: number, payload: ApiErrorShape) {
    super(payload.error.message);
    this.status = status;
    this.payload = payload;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout(10_000),
    headers: {
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init.headers,
    },
  });
  const isJson = response.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await response.json() : null;
  if (!response.ok) {
    const payload: ApiErrorShape = body ?? {
      error: { code: "HTTP_ERROR", message: "Permintaan gagal", fields: [] },
    };
    throw new ApiClientError(response.status, payload);
  }
  return body as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.payload.error.message;
  if (error instanceof Error) return error.message;
  return "Terjadi kesalahan. Silakan coba lagi.";
}

export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiClientError)) return {};
  return Object.fromEntries(
    error.payload.error.fields.map((field) => [field.field, field.message]),
  );
}

export const api = {
  register: (data: { name: string; email: string; phone: string; password: string }) =>
    apiFetch<{ message: string }>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    apiFetch<User>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  logout: () => apiFetch<{ message: string }>("/auth/logout", { method: "POST" }),
  me: () => apiFetch<User>("/auth/me"),
  roomTypes: () => apiFetch<RoomType[]>("/room-types"),
  rooms: () => apiFetch<Room[]>("/rooms"),
  availability: (check_in: string, check_out: string, guests: number) =>
    apiFetch<Room[]>(
      `/availability?check_in=${check_in}&check_out=${check_out}&guests=${guests}`,
    ),
  createBooking: (data: {
    room_id: number;
    check_in_date: string;
    check_out_date: string;
    guest_count: number;
  }) => apiFetch<Booking>("/bookings", { method: "POST", body: JSON.stringify(data) }),
  booking: (id: string) => apiFetch<Booking>(`/bookings/${id}`),
  bookings: (params: { status?: string; page?: number; page_size?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    query.set("page", String(params.page ?? 1));
    query.set("page_size", String(params.page_size ?? 10));
    return apiFetch<Page<Booking>>(`/bookings?${query}`);
  },
  cancelBooking: (id: number) =>
    apiFetch<Booking>(`/bookings/${id}/cancel`, { method: "POST" }),
  submitPayment: (bookingId: number, method: string, proof: File | null) => {
    const form = new FormData();
    form.set("method", method);
    if (proof) form.set("proof", proof);
    return apiFetch<Payment>(`/bookings/${bookingId}/payment`, { method: "POST", body: form });
  },
  review: (bookingId: number, rating: number, comment: string) =>
    apiFetch<Review>(`/bookings/${bookingId}/review`, {
      method: "POST",
      body: JSON.stringify({ rating, comment: comment || null }),
    }),
  adminPayments: (params: { status?: string; page?: number } = {}) => {
    const query = new URLSearchParams();
    query.set("status", params.status === "" ? "ALL" : (params.status ?? "PENDING_VERIFICATION"));
    query.set("page", String(params.page ?? 1));
    query.set("page_size", "10");
    return apiFetch<Page<Payment>>(`/admin/payments?${query}`);
  },
  verifyPayment: (id: number, decision: "APPROVE" | "REJECT", reason?: string) =>
    apiFetch<Payment>(`/admin/payments/${id}/verify`, {
      method: "POST",
      body: JSON.stringify({ decision, ...(reason ? { reason } : {}) }),
    }),
  adminPayment: (id: number) => apiFetch<Payment>(`/admin/payments/${id}`),
  adminBookings: (params: { status?: string; search?: string; page?: number; page_size?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.search) query.set("search", params.search);
    query.set("page", String(params.page ?? 1));
    query.set("page_size", String(params.page_size ?? 10));
    return apiFetch<Page<Booking>>(`/admin/bookings?${query}`);
  },
  adminNeedingAction: () => apiFetch<Booking[]>("/admin/bookings/needing-action"),
  checkIn: (id: number) =>
    apiFetch<Booking>(`/admin/bookings/${id}/check-in`, { method: "POST" }),
  checkOut: (id: number) =>
    apiFetch<Booking>(`/admin/bookings/${id}/check-out`, { method: "POST" }),
  adminUsers: (page = 1) =>
    apiFetch<Page<User>>(`/admin/users?page=${page}&page_size=10`),
  setUserStatus: (id: number, status: "ACTIVE" | "INACTIVE") =>
    apiFetch<User>(`/admin/users/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  report: () => apiFetch<ReportSummary>("/admin/reports/summary"),
  reportTimeseries: (days: 7 | 30 | 90) =>
    apiFetch<ReportDay[]>(`/admin/reports/timeseries?days=${days}`),
  reportRoomTypes: () => apiFetch<RoomTypeReport[]>("/admin/reports/room-types"),
  proofUrl: (paymentId: number) => `${BASE}/payments/${paymentId}/proof`,
  adminRooms: () => apiFetch<Room[]>("/admin/rooms"),
  createRoomType: (data: {
    name: string;
    description?: string | null;
    capacity: number;
    price_per_night: number;
  }) => apiFetch<RoomType>("/admin/room-types", { method: "POST", body: JSON.stringify(data) }),
  updateRoomType: (
    id: number,
    data: {
      name: string;
      description?: string | null;
      capacity: number;
      price_per_night: number;
    },
  ) =>
    apiFetch<RoomType>(`/admin/room-types/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteRoomType: (id: number) =>
    apiFetch<{ message: string }>(`/admin/room-types/${id}`, { method: "DELETE" }),
  createRoom: (data: { room_number: string; room_type_id: number; status: RoomStatus }) =>
    apiFetch<Room>("/admin/rooms", { method: "POST", body: JSON.stringify(data) }),
  updateRoom: (
    id: number,
    data: { room_number: string; room_type_id: number; status: RoomStatus },
  ) =>
    apiFetch<Room>(`/admin/rooms/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteRoom: (id: number) =>
    apiFetch<{ message: string }>(`/admin/rooms/${id}`, { method: "DELETE" }),
};
