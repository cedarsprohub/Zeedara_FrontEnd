import { TONES } from "../Customers/detail/statusStyles";
import { toAmount } from "../../../utils/formatCurrency";
import { formatNairaShort } from "../Dashboard/formatNairaShort";

export const PAGE_SIZE = 12;
export const LIST_ROUTE = "/admin/custom-hair";
export const QUOTES_ROUTE = "/admin/custom-hair/quotes";

const VIOLET = { bg: "#f4f3ff", border: "#d9d6fe", text: "#5925dc" };
const tone = (name) => (name === "violet" ? VIOLET : TONES[name]);

// ----------------------------------------------------------------------------
// Wig requests
// ----------------------------------------------------------------------------
export const WIG_TABS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "reviewing", label: "Reviewing" },
  { key: "quote_sent", label: "Quote sent" },
  { key: "in_production", label: "In production" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Completed" },
  { key: "declined", label: "Declined" },
];

// The board's columns (declined sits in a strip underneath). `drop` is the
// status a card dropped on the column moves to; quote_sent opens the quote
// builder instead, because a quote needs a price.
export const BOARD_COLUMNS = [
  { key: "new", label: "New", dot: "#2e90fa", statuses: ["submitted"] },
  { key: "reviewing", label: "Reviewing", dot: "#f79009", statuses: ["under_review"], drop: "under_review" },
  { key: "quote_sent", label: "Quote sent", dot: "#7a5af8", statuses: ["quoted", "payment_pending"] },
  { key: "in_production", label: "In production", dot: "#bf8322", statuses: ["confirmed"], drop: "confirmed" },
  { key: "ready", label: "Ready", dot: "#0f9959", statuses: ["ready"], drop: "ready" },
  { key: "completed", label: "Completed", dot: "#667085", statuses: ["completed"], drop: "completed" },
];

export const WIG_COLUMNS = [
  { key: "request", label: "Request" },
  { key: "customer", label: "Customer" },
  { key: "wants", label: "Wants" },
  { key: "budget", label: "Budget" },
  { key: "deadline", label: "Deadline" },
  { key: "stage", label: "Stage" },
  { key: "assignee", label: "Assigned to" },
];

// [label, tone] per real status.
const WIG_STATUS = {
  submitted: ["New", "blue"],
  under_review: ["Reviewing", "amber"],
  quoted: ["Quote sent", "violet"],
  payment_pending: ["Awaiting payment", "violet"],
  confirmed: ["In production", "amber"],
  ready: ["Ready", "blue"],
  completed: ["Completed", "green"],
  cancelled: ["Declined", "grey"],
};

export function wigStatusPill(status) {
  const [label, name] = WIG_STATUS[status] ?? [status, "grey"];
  return { label, ...tone(name) };
}
export const wigStatusLabel = (status) => (WIG_STATUS[status] ?? [status])[0];

// The detail panel's five-step stepper.
export const WIG_STEPS = ["New", "Reviewing", "Quote Sent", "In Production", "Completed"];
const WIG_STEP_OF = { submitted: 0, under_review: 1, quoted: 2, payment_pending: 2, confirmed: 3, ready: 3, completed: 4 };
export const wigStepOf = (status) => WIG_STEP_OF[status] ?? null;

// The next hop the "Advance to …" button offers, where staff move it by hand.
// quoted waits on the customer's payment; under_review waits on a quote.
export const WIG_ADVANCE = {
  submitted: ["under_review", "Advance to Reviewing"],
  payment_pending: ["confirmed", "Advance to In production"],
  confirmed: ["ready", "Mark as Ready"],
  ready: ["completed", "Mark as Completed"],
};

export const CANCELLABLE = new Set(["submitted", "under_review", "quoted", "payment_pending"]);
export const DELETABLE = new Set(["submitted", "under_review", "quoted", "cancelled"]);
export const QUOTABLE = new Set(["submitted", "under_review", "quoted"]);

export const HAIR_PREFERENCES = {
  full_lace_wig: "Full lace wig",
  lace_frontal_wig: "Frontal wig",
  closure_wig: "Closure wig",
  braided_wig: "Braided wig",
  bundles: "Bundles",
};

export const BUDGETS = {
  under_50k: "Below ₦50K",
  "50k_to_100k": "₦50K – ₦100K",
  "100k_to_200k": "₦100K – ₦200K",
  over_200k: "Above ₦200K",
};

export const BUDGETS_LONG = {
  under_50k: "Below ₦50,000",
  "50k_to_100k": "₦50,000 – ₦100,000",
  "100k_to_200k": "₦100,000 – ₦200,000",
  over_200k: "Above ₦200,000",
};

export const SPEC_FIELDS = [
  { key: "preferred_length", label: "Preferred length", placeholder: '24"' },
  { key: "lace_type", label: "Lace type", placeholder: "360 Lace" },
  { key: "texture", label: "Texture", placeholder: "Afro Kinky" },
  { key: "density", label: "Density", placeholder: "180%" },
  { key: "colour", label: "Colour", placeholder: "Highlight P4/27" },
  { key: "cap_size", label: "Cap size", placeholder: 'Large (23.5")' },
];

export const specLine = (request) =>
  [request.preferred_length, request.texture, request.colour, request.lace_type, request.density, request.cap_size]
    .filter(Boolean)
    .join(" · ");

// After a quote is sent: the design's green "Quote Sent Successfully!" banner.
export const quoteSentNotice = (request) => ({
  title: "Quote Sent Successfully!",
  message: `The customised quote of ${money(request.quote_amount_ngn)} for ${request.full_name} (${request.request_number}) has been emailed to the customer and is waiting in their account to pay.`,
});

export const QUOTE_LINES = [
  { key: "hair_bundles", label: "Hair / bundles" },
  { key: "cap_construction", label: "Cap construction" },
  { key: "ventilating_knots", label: "Ventilating & knots" },
  { key: "colour_processing", label: "Colour processing" },
  { key: "styling_finishing", label: "Styling & finishing" },
  { key: "rush_surcharge", label: "Rush surcharge", hint: "Apply for turnarounds under 10 working days" },
];

// ----------------------------------------------------------------------------
// Quote enquiries
// ----------------------------------------------------------------------------
export const ENQUIRY_TABS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "in_review", label: "In review" },
  { key: "quote_sent", label: "Quote sent" },
  { key: "won", label: "Won" },
  { key: "lost", label: "Lost" },
];

export const ENQUIRY_TYPES = [
  { key: "reseller", label: "Reseller Enquiry" },
  { key: "event_bridal", label: "Event / Bridal Party" },
  { key: "wholesale_bulk", label: "Wholesale / Bulk" },
  { key: "salon_partnership", label: "Salon Partnership" },
  { key: "corporate_gifting", label: "Corporate Gifting" },
];
export const enquiryTypeLabel = (key) => ENQUIRY_TYPES.find((t) => t.key === key)?.label ?? key;

export const ENQUIRY_COLUMNS = [
  { key: "request", label: "Request" },
  { key: "customer", label: "Customer" },
  { key: "type", label: "Type" },
  { key: "qty", label: "Qty" },
  { key: "budget", label: "Budget" },
  { key: "needed_by", label: "Needed by" },
  { key: "status", label: "Status" },
];

const ENQUIRY_STATUS = {
  new: ["New", "blue"],
  in_review: ["In review", "amber"],
  quote_sent: ["Quote sent", "violet"],
  won: ["Won", "green"],
  lost: ["Lost", "red"],
};
export function enquiryStatusPill(status) {
  const [label, name] = ENQUIRY_STATUS[status] ?? [status, "grey"];
  return { label, ...tone(name) };
}
// Statuses staff can set by hand (quote_sent comes from sending a quote).
export const SETTABLE_ENQUIRY_STATUSES = ["in_review", "new", "won", "lost"];

export const enquirySentNotice = (enquiry) => ({
  title: "Quote Sent Successfully!",
  message: `The quote of ${money(enquiry.quote_total, enquiry.currency)} for ${enquiry.company || enquiry.contact_name} (${enquiry.enquiry_number}) has been emailed to ${enquiry.email}.`,
});

export const VALIDITY_OPTIONS = [7, 14, 30];
export const VAT_RATE = 0.075;

// ----------------------------------------------------------------------------
// Formatting
// ----------------------------------------------------------------------------
export const shortMoney = (value) => formatNairaShort(toAmount(value));

export function money(value, currency = "NGN") {
  const amount = toAmount(value);
  const symbol = currency === "USD" ? "$" : "₦";
  return `${symbol}${amount.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
}

export function shortCurrency(value, currency = "NGN") {
  if (currency === "USD") {
    const amount = toAmount(value);
    return amount >= 1000 ? `$${(amount / 1000).toFixed(amount >= 10000 ? 0 : 1)}K` : `$${amount}`;
  }
  return shortMoney(value);
}

export const longDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const dateTime = (value) =>
  new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

// A date-only ISO string ("2026-08-09") parsed as a local date.
const localDate = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const dayLabel = (iso) =>
  iso ? localDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

// "11 days remaining" / "Due today" / "3 days overdue".
export function daysLeft(iso) {
  if (!iso) return "—";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((localDate(iso) - today) / 86_400_000);
  if (days === 0) return "Due today";
  if (days > 0) return `${days} day${days === 1 ? "" : "s"} remaining`;
  return `${-days} day${days === -1 ? "" : "s"} overdue`;
}

export const initials = (name) =>
  (name || "?")
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

export const whatsappLink = (number) => `https://wa.me/${String(number || "").replace(/\D/g, "")}`;

export function downloadCsv(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Strips everything but digits and one dot, for the money inputs.
export const cleanNumber = (value) => {
  const cleaned = String(value).replace(/[^\d.]/g, "");
  const [whole, ...rest] = cleaned.split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, 2)}` : whole;
};
export const groupDigits = (value) => {
  if (value === "" || value === null || value === undefined) return "";
  const [whole, fraction] = String(value).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction !== undefined ? `${grouped}.${fraction}` : grouped;
};
// API decimal → input string without trailing ".00".
export const toInput = (value) => {
  if (value === null || value === undefined || value === "") return "";
  return String(toAmount(value));
};
