import { TONES } from "../Customers/detail/statusStyles";

export const PAGE_SIZE = 10;

export const TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "published", label: "Published" },
  { key: "unanswered", label: "Unanswered" },
  { key: "draft", label: "Reply drafts" },
  { key: "hidden", label: "Hidden" },
  { key: "rejected", label: "Rejected" },
];

export const RATING_FILTERS = [
  { key: "", label: "Any rating" },
  { key: "5", label: "5 stars" },
  { key: "4", label: "4 stars" },
  { key: "3", label: "3 stars" },
  { key: "2", label: "2 stars" },
  { key: "1", label: "1 star" },
];

// Every key here is a server-side sort (`sort=key` / `sort=-key`).
export const SORTS = [
  { key: "-created", label: "Newest first" },
  { key: "created", label: "Oldest first" },
  { key: "-rating", label: "Highest rating" },
  { key: "rating", label: "Lowest rating" },
  { key: "customer", label: "Customer A–Z" },
  { key: "-customer", label: "Customer Z–A" },
  { key: "product", label: "Product A–Z" },
  { key: "-product", label: "Product Z–A" },
  { key: "status", label: "Status" },
  { key: "-replied", label: "Recently replied" },
];

const STATUS = {
  pending: ["Pending", "amber"],
  approved: ["Published", "green"],
  hidden: ["Hidden", "grey"],
  rejected: ["Rejected", "red"],
};

export function statusPill(status) {
  const [label, tone] = STATUS[status] ?? [status, "grey"];
  return { label, ...TONES[tone] };
}

// Canned replies offered under the reply box (from the design).
export const QUICK_REPLIES = [
  "Thank you so much for the kind words! - Team Zeedara",
  "We are so glad you love it. Thank you for choosing Zeedara!",
  "Thank you for the honest feedback. Please email support@zeedara.com so we can make this right.",
  "We are sorry this fell short. Our team will reach out on WhatsApp to resolve it for you.",
];

export const initials = (name) =>
  name.split(/[\s@]+/).filter(Boolean).map((part) => part.charAt(0)).join("").slice(0, 2).toUpperCase();
