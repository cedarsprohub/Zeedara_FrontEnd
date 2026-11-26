import { adminRequest } from "./client";
import { buildQuery } from "../client";

// The Payments page in one call: { items, total, limit, offset,
// summary: { collected_ngn, successful, pending, failed, refunded_ngn, success_rate },
// tab_counts: { all, successful, pending, failed, refunded } }
//   tab:    all | successful | pending | failed | refunded
//   period: all | 7d | 30d | 90d
//   sort:   reference | order | customer | amount | method | status | date ("-" = desc)
export function listAdminPayments({ q, tab, period, sort, limit, offset } = {}, token) {
  return adminRequest(`/api/v1/admin/payments${buildQuery({ q, tab, period, sort, limit, offset })}`, { token });
}

// Same filters, every matching row, as CSV text.
export function exportAdminPayments({ q, tab, period, sort } = {}, token) {
  return adminRequest(`/api/v1/admin/payments/export${buildQuery({ q, tab, period, sort })}`, { token });
}

// The payment panel: gateway data, order, customer, refunds, webhook events,
// `refundable_ngn` and `can_refund`.
export function getAdminPayment(id, token) {
  return adminRequest(`/api/v1/admin/payments/${encodeURIComponent(id)}`, { token });
}
