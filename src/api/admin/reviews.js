import { adminRequest } from "./client";
import { buildQuery } from "../client";

// The Reviews page in one call: { items, total, limit, offset,
// summary: { average_rating, published, without_reply, pending,
//            distribution: [{ rating, count, pct }] (5 → 1) },
// tab_counts: { all, pending, published, unanswered, draft, hidden, rejected } }
//   tab:    all | pending | published | unanswered | draft | hidden | rejected
//   rating: 1–5
//   sort:   created | rating | customer | product | status | replied ("-" = desc)
export function listAdminReviewTable({ q, tab, rating, sort, limit, offset } = {}, token) {
  return adminRequest(
    `/api/v1/admin/reviews/table${buildQuery({ q, tab, rating, sort, limit, offset })}`,
    { token },
  );
}

// Same filters, every matching review, as CSV text.
export function exportAdminReviews({ q, tab, rating, sort } = {}, token) {
  return adminRequest(`/api/v1/admin/reviews/export${buildQuery({ q, tab, rating, sort })}`, { token });
}

// action: approve | reject | hide. Returns the review.
export function moderateAdminReview(id, action, token, reason) {
  return adminRequest(`/api/v1/admin/reviews/${encodeURIComponent(id)}/moderate`, {
    method: "PATCH",
    body: { action, reason },
    token,
  });
}

// Same, for the page's selection. Returns { updated }.
export function bulkModerateAdminReviews(ids, action, token) {
  return adminRequest("/api/v1/admin/reviews/bulk-moderate", {
    method: "POST",
    body: { ids, action },
    token,
  });
}

// publish=false saves a draft (not shown on the storefront). Returns the row.
export function replyToAdminReview(id, body, publish, token) {
  return adminRequest(`/api/v1/admin/reviews/${encodeURIComponent(id)}/reply`, {
    method: "PUT",
    body: { body, publish },
    token,
  });
}

export function removeAdminReviewReply(id, token) {
  return adminRequest(`/api/v1/admin/reviews/${encodeURIComponent(id)}/reply`, { method: "DELETE", token });
}

export function deleteAdminReview(id, token) {
  return adminRequest(`/api/v1/admin/reviews/${encodeURIComponent(id)}`, { method: "DELETE", token });
}
