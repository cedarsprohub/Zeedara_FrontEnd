import { TONES } from "../Customers/detail/statusStyles";

export const PAGE_SIZE = 12;

export const TABS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "in_progress", label: "In progress" },
  { key: "resolved", label: "Resolved" },
  { key: "closed", label: "Closed" },
];

// Every column here is sortable server-side (TicketSort in the backend).
export const COLUMNS = [
  { key: "reference", label: "Ticket" },
  { key: "customer", label: "Customer" },
  { key: "subject", label: "Subject" },
  { key: "priority", label: "Priority" },
  { key: "status", label: "Status" },
  { key: "updated", label: "Last activity" },
];

const VIOLET = { bg: "#f4f3ff", border: "#d9d6fe", text: "#5925dc" };
const tone = (name) => (name === "violet" ? VIOLET : TONES[name]);

const STATUS = {
  open: ["Open", "amber"],
  in_progress: ["In progress", "violet"],
  resolved: ["Resolved", "green"],
  closed: ["Closed", "grey"],
};

const PRIORITY = {
  low: ["Low", "grey"],
  normal: ["Normal", "blue"],
  high: ["High", "amber"],
  urgent: ["Urgent", "red"],
};

export const STATUS_OPTIONS = Object.entries(STATUS).map(([key, [label]]) => ({ key, label }));
export const PRIORITY_OPTIONS = Object.entries(PRIORITY).map(([key, [label]]) => ({ key, label }));

export const ISSUE_TYPES = [
  { key: "order_issue", label: "Order issue" },
  { key: "payment_issue", label: "Payment issue" },
  { key: "delivery_issue", label: "Delivery issue" },
  { key: "return_refund", label: "Return / refund" },
  { key: "product_question", label: "Product question" },
  { key: "other", label: "Other" },
];
export const issueLabel = (key) => ISSUE_TYPES.find((option) => option.key === key)?.label ?? key;

export const ASSIGNEE_FILTERS = [
  { key: "", label: "Anyone" },
  { key: "me", label: "Assigned to me" },
  { key: "unassigned", label: "Unassigned" },
];

export function statusPill(status) {
  const [label, name] = STATUS[status] ?? [status, "grey"];
  return { label, ...tone(name) };
}

export function priorityPill(priority) {
  const [label, name] = PRIORITY[priority] ?? [priority, "grey"];
  return { label, ...tone(name) };
}

export const initials = (name) =>
  (name || "?").split(/\s+/).map((part) => part.charAt(0)).join("").slice(0, 2).toUpperCase();

export const stamp = (value) =>
  new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
