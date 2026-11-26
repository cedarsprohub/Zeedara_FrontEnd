import { adminRequest } from "./client";
import { buildQuery } from "../client";

// The Coupons page in one call: { items, total, limit, offset,
// summary: { active_codes, total_redemptions, discount_total, redeemed_orders, average_discount },
// tab_counts: { all, active, scheduled, expired, paused },
// top_redemptions: [{ id, code, used_count, max_uses }],
// usage_against_limit: [{ id, code, used_count, max_uses }] }
//   tab:  all | active | scheduled | expired (incl. used up) | paused
//   sort: code | reward | used | runs | status | created ("-" = desc)
// Each row is a coupon plus `status` and `discount_total` (NGN given on paid orders).
export function listAdminCouponTable({ q, tab, sort, limit, offset } = {}, token) {
  return adminRequest(`/api/v1/admin/coupons/table${buildQuery({ q, tab, sort, limit, offset })}`, { token });
}

// Same filters, every matching coupon, as CSV text.
export function exportAdminCoupons({ q, tab, sort } = {}, token) {
  return adminRequest(`/api/v1/admin/coupons/export${buildQuery({ q, tab, sort })}`, { token });
}

export function getAdminCoupon(id, token) {
  return adminRequest(`/api/v1/admin/coupons/${encodeURIComponent(id)}`, { token });
}

// { code, description, discount_type, discount_value, scope, category_ids,
//   min_order_amount, max_uses, per_user_limit, starts_at, ends_at, is_active }
export function createAdminCoupon(coupon, token) {
  return adminRequest("/api/v1/admin/coupons", { method: "POST", body: coupon, token });
}

// Partial update; `ends_at: null` makes the code open-ended.
export function updateAdminCoupon(id, patch, token) {
  return adminRequest(`/api/v1/admin/coupons/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: patch,
    token,
  });
}

export function deleteAdminCoupon(id, token) {
  return adminRequest(`/api/v1/admin/coupons/${encodeURIComponent(id)}`, { method: "DELETE", token });
}

// { coupon, items: [{ id, order_number, customer_name, customer_email, status,
//   created_at, paid_at, discount_ngn, total_ngn }], total } — newest first.
export function listAdminCouponOrders(id, { limit, offset } = {}, token) {
  return adminRequest(
    `/api/v1/admin/coupons/${encodeURIComponent(id)}/orders${buildQuery({ limit, offset })}`,
    { token },
  );
}
