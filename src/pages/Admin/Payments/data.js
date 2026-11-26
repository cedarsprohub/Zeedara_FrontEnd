import { pillFrom } from "../Returns/listing";

export const EMPTY = {
  items: [],
  total: 0,
  summary: { collected_ngn: "0", successful: 0, pending: 0, failed: 0, refunded_ngn: "0", success_rate: 0 },
  tab_counts: { all: 0, successful: 0, pending: 0, failed: 0, refunded: 0 },
};

export const TABS = [
  { key: "all", label: "All" },
  { key: "successful", label: "Successful" },
  { key: "pending", label: "Pending" },
  { key: "failed", label: "Failed" },
  { key: "refunded", label: "Refunded" },
];

// `key` is the API sort field.
export const COLUMNS = [
  { key: "reference", label: "Reference" },
  { key: "order", label: "Order" },
  { key: "customer", label: "Customer" },
  { key: "amount", label: "Amount", align: "right" },
  { key: "method", label: "Method" },
  { key: "status", label: "Status" },
  { key: "date", label: "Date" },
];

export const paymentPill = pillFrom({
  success: ["Successful", "green"],
  pending: ["Pending", "amber"],
  failed: ["Failed", "red"],
  abandoned: ["Abandoned", "grey"],
});

export const refundPill = pillFrom({
  pending: ["Refund pending", "amber"],
  completed: ["Refunded", "green"],
  failed: ["Refund failed", "red"],
});

const METHODS = { paystack: "Paystack", manual: "Manual" };
export const methodLabel = (value) => (value ? METHODS[value] ?? value : "—");

const CHANNELS = { card: "Card", bank: "Bank", bank_transfer: "Bank transfer", ussd: "USSD", qr: "QR", mobile_money: "Mobile money", apple_pay: "Apple Pay" };
export const channelLabel = (value) => (value ? CHANNELS[value] ?? value : null);
