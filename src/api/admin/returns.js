import { adminRequest } from "./client";
import { buildQuery } from "../client";

// ---- Returns ---------------------------------------------------------------
// { items, total, limit, offset,
//   summary: { pending, approved, rejected, awaiting_refund, value_ngn, refunded_ngn },
//   tab_counts: { all, pending, approved, rejected } }
//   sort: order | customer | items | value | reason | status | requested ("-" = desc)
export function listAdminReturnTable({ q, tab, period, sort, limit, offset } = {}, token) {
  return adminRequest(`/api/v1/admin/returns/table${buildQuery({ q, tab, period, sort, limit, offset })}`, { token });
}

export function exportAdminReturns({ q, tab, period, sort } = {}, token) {
  return adminRequest(`/api/v1/admin/returns/export${buildQuery({ q, tab, period, sort })}`, { token });
}

// The return panel: items, order, customer, refunds, `suggested_refund_ngn`,
// `can_decide`, `can_refund`.
export function getAdminReturnDetail(id, token) {
  return adminRequest(`/api/v1/admin/returns/${encodeURIComponent(id)}/detail`, { token });
}

// decision: "approve" | "reject"; the reason is shown to the customer.
export function decideAdminReturn(id, decision, reason, token) {
  return adminRequest(`/api/v1/admin/returns/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { decision, reason: reason || undefined },
    token,
  });
}

// ---- Refunds ---------------------------------------------------------------
// { items, total, limit, offset,
//   summary: { refunded_ngn, pending_ngn, pending, completed, failed },
//   tab_counts: { all, pending, completed, failed } }
//   sort: order | customer | amount | method | reason | status | created ("-" = desc)
export function listAdminRefundTable({ q, tab, period, sort, limit, offset } = {}, token) {
  return adminRequest(`/api/v1/admin/refunds/table${buildQuery({ q, tab, period, sort, limit, offset })}`, { token });
}

export function exportAdminRefunds({ q, tab, period, sort } = {}, token) {
  return adminRequest(`/api/v1/admin/refunds/export${buildQuery({ q, tab, period, sort })}`, { token });
}

export function getAdminRefundDetail(id, token) {
  return adminRequest(`/api/v1/admin/refunds/${encodeURIComponent(id)}/detail`, { token });
}

// { order_number, amount_ngn, reason, return_request_id?, method: "manual" | "paystack", notes? }
// The server caps the amount at the order's refundable balance.
export function createAdminRefund(body, token) {
  return adminRequest("/api/v1/admin/refunds", { method: "POST", body, token });
}

// status: "completed" | "failed"
export function updateAdminRefundStatus(id, status, notes, token) {
  return adminRequest(`/api/v1/admin/refunds/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { status, notes: notes || undefined },
    token,
  });
}
