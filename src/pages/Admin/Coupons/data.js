import { TONES } from "../Customers/detail/statusStyles";
import { formatAmount, toAmount } from "../../../utils/formatCurrency";

export const PAGE_SIZE = 12;

export const TABS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "scheduled", label: "Scheduled" },
  { key: "expired", label: "Expired" },
  { key: "paused", label: "Paused" },
];

// `sortable: false` columns have no arrow in the design and send no sort.
export const COLUMNS = [
  { key: "code", label: "Code" },
  { key: "reward", label: "Reward" },
  { key: "applies", label: "Applies to", sortable: false },
  { key: "used", label: "Used", align: "right" },
  { key: "runs", label: "Runs" },
  { key: "status", label: "Status" },
];

export const DISCOUNT_TYPES = [
  { key: "PERCENTAGE", label: "Percentage off" },
  { key: "FIXED_AMOUNT", label: "Fixed amount" },
  { key: "FREE_SHIPPING", label: "Free shipping" },
];
export const discountTypeLabel = (type) => DISCOUNT_TYPES.find((option) => option.key === type)?.label ?? type;

const STATUS = {
  active: ["Active", "green"],
  scheduled: ["Scheduled", "blue"],
  expired: ["Expired", "grey"],
  used_up: ["Used up", "amber"],
  paused: ["Paused", "red"],
};

export function statusPill(status) {
  const [label, tone] = STATUS[status] ?? [status, "grey"];
  return { label, ...TONES[tone] };
}

const DAY = 24 * 60 * 60 * 1000;
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function shortDate(value, withYear = false) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

// The grey line under the status pill: "29 days left", "Starts in 3 days"…
export function statusNote(coupon, now = Date.now()) {
  const ends = coupon.ends_at ? new Date(coupon.ends_at).getTime() : null;
  switch (coupon.status) {
    case "scheduled": {
      const days = Math.ceil((new Date(coupon.starts_at).getTime() - now) / DAY);
      return days <= 1 ? "Starts tomorrow" : `Starts in ${plural(days, "day")}`;
    }
    case "expired":
      return ends ? `Ended ${shortDate(coupon.ends_at)}` : "";
    case "used_up":
      return "Limit reached";
    case "paused":
      return "Switched off";
    default: {
      if (!ends) return "No end date";
      const days = Math.ceil((ends - now) / DAY);
      return days <= 1 ? "Ends today" : `${plural(days, "day")} left`;
    }
  }
}

// "40% OFF", "₦5,000 OFF", "FREE SHIPPING".
export function rewardLabel(coupon) {
  if (coupon.discount_type === "FREE_SHIPPING") return "FREE SHIPPING";
  if (coupon.discount_type === "PERCENTAGE") return `${Number(toAmount(coupon.discount_value))}% OFF`;
  return `${formatAmount(coupon.discount_value)} OFF`;
}

// The "Applies to" chip text.
export function appliesToLabel(coupon) {
  if (coupon.scope === "FIRST_ORDER") return "First order only";
  if (coupon.scope === "CATEGORY") {
    const names = (coupon.categories ?? []).map((category) => category.name);
    if (names.length === 1) return names[0];
    return names.length ? `${names.length} categories` : "Categories";
  }
  if (coupon.scope === "PRODUCT") return plural(coupon.product_ids?.length ?? 0, "product");
  return "Entire store";
}

export function minSpendLabel(coupon) {
  const min = toAmount(coupon.min_order_amount);
  return min > 0 ? `min ${formatAmount(min)}` : "";
}

export function runsLabel(coupon) {
  const start = shortDate(coupon.starts_at, true);
  return coupon.ends_at ? `${start} to ${shortDate(coupon.ends_at, true)}` : `From ${start}, no end date`;
}

export const formatCount = (value) => Number(value ?? 0).toLocaleString("en-NG");

// Letters and numbers only, as the backend requires.
export function generateCode(length = 8) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (n) => alphabet[n % alphabet.length]).join("");
}
