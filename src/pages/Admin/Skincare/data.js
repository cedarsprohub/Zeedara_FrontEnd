import { TONES } from "../Customers/detail/statusStyles";
import { CONCERNS, SKIN_TYPES, labelFor } from "../../Account/Skincare/options";

export { AVAILABILITY, CONCERNS, SKIN_TYPES, labelFor } from "../../Account/Skincare/options";

export const BASE_PATH = "/admin/skincare-clinic";
export const PAGE_SIZE = 12;

// Status tabs on the All bookings table, in API status values.
export const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "pending_review", label: "Awaiting schedule" },
  { key: "scheduled", label: "Scheduled" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "pending_payment", label: "Unpaid" },
];

export const COLUMNS = [
  { key: "number", label: "Booking" },
  { key: "customer", label: "Customer" },
  { key: "appointment", label: "Appointment" },
  { key: "service", label: "Service" },
  { key: "therapist", label: "Therapist" },
  { key: "skin_type", label: "Skin type" },
  { key: "fee", label: "Fee", align: "right" },
  { key: "payment", label: "Payment" },
  { key: "status", label: "Status" },
  { key: "created", label: "Booked on" },
];

// [label, tone] per consultation status, as the design's tags read.
const STATUS = {
  pending_payment: ["Unpaid", "grey"],
  pending_review: ["Awaiting schedule", "amber"],
  scheduled: ["Confirmed", "blue"],
  completed: ["Completed", "green"],
  cancelled: ["Cancelled", "red"],
};

export function statusTag(status) {
  const [label, tone] = STATUS[status] ?? [status, "grey"];
  return { label, ...TONES[tone] };
}

export const statusLabel = (status) => (STATUS[status] ?? [status])[0];

// Labels for the status select in the booking panel (what the admin is doing).
export const STATUS_OPTIONS = {
  pending_review: "Awaiting schedule",
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function paymentTag(consultation) {
  return consultation.paid_at ? { label: "Paid", ...TONES.green } : { label: "Payment due", ...TONES.amber };
}

// Calendar chip colours, keyed by status (legend: Scheduled / Completed /
// Cancelled or no-show).
export const CHIP = {
  scheduled: "bg-[#faf4eb] text-[#bf8322]",
  completed: "bg-[#eefeec] text-[#0d824c]",
  cancelled: "bg-[#fae9e9] text-[#cf251f]",
  pending_review: "bg-[#f0f1f3] text-[#667085]",
};

export const skinTypeLabel = (value) => labelFor(SKIN_TYPES, value);
export const concernLabel = (value) => labelFor(CONCERNS, value);

export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

export const firstName = (name = "") => name.trim().split(/\s+/)[0] ?? "";

// ---------------------------------------------------------------- dates --- //
// Dates travel as "YYYY-MM-DD" and times as "HH:MM:SS". Work on them as local
// calendar dates (no time zone shifts): build with the Date(y, m, d) form.

const pad = (value) => String(value).padStart(2, "0");

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromISODate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export const todayISO = () => toISODate(new Date());

export function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// "2 Aug 2026"
export function formatDay(value) {
  if (!value) return "—";
  const date = typeof value === "string" && value.length === 10 ? fromISODate(value) : new Date(value);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// "23 Jul 2026, 00:00"
export function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// "SUN"
export const weekdayShort = (value) =>
  fromISODate(value).toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase();

// "13:00:00" → "1:00pm"
export function formatClock(value) {
  if (!value) return "";
  const [hours, minutes] = value.split(":").map(Number);
  return `${hours % 12 || 12}:${pad(minutes)}${hours < 12 ? "am" : "pm"}`;
}

// "13:00:00" → "13:00" (the slot key and what <input type="time"> uses).
export const hhmm = (value) => (value ? value.slice(0, 5) : "");

// The Monday-first weeks covering `month` (a Date on any day of it): every
// day from the Monday on/before the 1st to the Sunday on/after the last.
export function monthGrid(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const start = addDays(first, -((first.getDay() + 6) % 7));
  const end = addDays(last, (7 - last.getDay()) % 7);
  const days = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  return { start, end, days };
}

export const WEEKDAYS = ["MON", "TUE", "WED", "THURS", "FRI", "SAT", "SUN"];

export const monthLabel = (month) => month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

// ------------------------------------------------- services & therapists --- //

// Therapist working days travel as numbers, 0 = Monday … 6 = Sunday.
export const WORKING_DAYS = [
  [0, "Mon"],
  [1, "Tue"],
  [2, "Wed"],
  [3, "Thu"],
  [4, "Fri"],
  [5, "Sat"],
  [6, "Sun"],
];

// A local date's working-day number (JS getDay() is 0 = Sunday).
export const workingDayOf = (isoDate) => (fromISODate(isoDate).getDay() + 6) % 7;

// [0,1,2,3,4] → "Mon–Fri"; [0,2,4] → "Mon, Wed, Fri".
export function formatWorkingDays(days = []) {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 0) return "No working days";
  if (sorted.length === 7) return "Every day";
  const label = (day) => WORKING_DAYS[day]?.[1] ?? "";
  const runs = [];
  sorted.forEach((day) => {
    const last = runs[runs.length - 1];
    if (last && day === last[1] + 1) last[1] = day;
    else runs.push([day, day]);
  });
  return runs
    .map(([from, to]) => (to - from >= 2 ? `${label(from)}–${label(to)}` : from === to ? label(from) : `${label(from)}, ${label(to)}`))
    .join(", ");
}

// 45 → "45 min", 90 → "1 hr 30 min"
export function formatDuration(minutes) {
  if (!minutes) return "—";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} hr ${rest} min` : `${hours} hr${hours === 1 ? "" : "s"}`;
}

// Calendar chip colours a service can use (Figma accent palette).
export const SERVICE_COLOURS = ["#bf8322", "#2e90fa", "#7a5af8", "#12b76a", "#f04438", "#ee46bc", "#ff6900", "#667085"];
