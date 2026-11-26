import { pillFrom } from "./listing";

export const RETURNS_EMPTY = {
  items: [],
  total: 0,
  summary: { pending: 0, approved: 0, rejected: 0, awaiting_refund: 0, value_ngn: "0", refunded_ngn: "0" },
  tab_counts: { all: 0, pending: 0, approved: 0, rejected: 0 },
};

export const REFUNDS_EMPTY = {
  items: [],
  total: 0,
  summary: { refunded_ngn: "0", pending_ngn: "0", pending: 0, completed: 0, failed: 0 },
  tab_counts: { all: 0, pending: 0, completed: 0, failed: 0 },
};

export const RETURN_TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Awaiting decision" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

export const REFUND_TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "completed", label: "Completed" },
  { key: "failed", label: "Failed" },
];

// `key` is the API sort field.
export const RETURN_COLUMNS = [
  { key: "order", label: "Order" },
  { key: "customer", label: "Customer" },
  { key: "items", label: "Items" },
  { key: "value", label: "Value", align: "right" },
  { key: "reason", label: "Reason" },
  { key: "status", label: "Status" },
  { key: "requested", label: "Requested" },
];

export const REFUND_COLUMNS = [
  { key: "order", label: "Order" },
  { key: "customer", label: "Customer" },
  { key: "amount", label: "Amount", align: "right" },
  { key: "method", label: "Method" },
  { key: "reason", label: "Reason" },
  { key: "status", label: "Status" },
  { key: "created", label: "Raised" },
];

export const returnPill = pillFrom({
  pending: ["Awaiting decision", "amber"],
  approved: ["Approved", "green"],
  rejected: ["Rejected", "red"],
});

export const refundPill = pillFrom({
  pending: ["Pending", "amber"],
  completed: ["Completed", "green"],
  failed: ["Failed", "red"],
});
