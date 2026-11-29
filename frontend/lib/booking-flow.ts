import { fromISODate, toISODate } from "./format";

export type BookingFlowStep = "dates" | "guest-details" | "review" | "payment";

export interface BookingFlowValues {
  checkIn: string;
  checkOut: string;
  guests: number;
  roomId: number | null;
}

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isISODate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toISODate(fromISODate(value)) === value;
}

function addDaysISO(value: string, days: number): string {
  const date = fromISODate(value);
  return toISODate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

/** Nilai alur selalu dibawa di URL, sehingga tombol kembali tidak kehilangan input. */
export function parseBookingFlow(params: RawParams): BookingFlowValues {
  const now = new Date();
  const defaultIn = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const checkIn = isISODate(first(params.check_in)) ? first(params.check_in)! : defaultIn;
  const candidateOut = first(params.check_out);
  const checkOut =
    isISODate(candidateOut) && candidateOut > checkIn ? candidateOut : addDaysISO(checkIn, 2);
  const rawGuests = Number(first(params.guests) ?? 2);
  const guests = Number.isFinite(rawGuests) ? Math.min(20, Math.max(1, Math.trunc(rawGuests))) : 2;
  const rawRoomId = Number(first(params.room_id));
  const roomId = Number.isInteger(rawRoomId) && rawRoomId > 0 ? rawRoomId : null;

  return { checkIn, checkOut, guests, roomId };
}

export function bookingFlowHref(
  step: BookingFlowStep,
  values: BookingFlowValues,
): string {
  const query = new URLSearchParams({
    check_in: values.checkIn,
    check_out: values.checkOut,
    guests: String(values.guests),
  });
  if (values.roomId) query.set("room_id", String(values.roomId));
  const path = step === "dates" ? "/booking" : `/booking/${step}`;
  return `${path}?${query.toString()}`;
}
