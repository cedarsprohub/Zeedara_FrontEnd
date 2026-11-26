import { adminRequest } from "./client";
import { buildQuery } from "../client";

// The Support page in one call: { items, total, limit, offset,
// summary: { open, in_progress, unassigned, high_priority, resolved_7d },
// tab_counts: { all, open, in_progress, resolved, closed } }
//   tab:        all | open | in_progress | resolved | closed
//   priority:   low | normal | high | urgent
//   issue_type: order_issue | payment_issue | delivery_issue | return_refund | product_question | other
//   assignee:   me | unassigned
//   sort:       reference | customer | subject | priority | status | updated | created ("-" = desc)
export function listAdminSupportTable({ q, tab, priority, issue_type, assignee, sort, limit, offset } = {}, token) {
  return adminRequest(
    `/api/v1/admin/support/table${buildQuery({ q, tab, priority, issue_type, assignee, sort, limit, offset })}`,
    { token },
  );
}

// Staff a ticket can be assigned to: [{ id, name, email }].
export function listSupportAssignees(token) {
  return adminRequest("/api/v1/admin/support/assignees", { token });
}

// The ticket panel: customer, linked order number, assignee and the thread
// of internal notes and customer replies.
export function getAdminTicket(id, token) {
  return adminRequest(`/api/v1/admin/support/${encodeURIComponent(id)}/detail`, { token });
}

// { status, priority, assigned_staff_id }, any subset; null unassigns.
export function updateAdminTicket(id, patch, token) {
  return adminRequest(`/api/v1/admin/support/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: patch,
    token,
  });
}

// kind "note" stays internal; "reply" is also emailed to the customer.
export function addTicketMessage(id, { note, kind }, token) {
  return adminRequest(`/api/v1/admin/support/${encodeURIComponent(id)}/notes`, {
    method: "POST",
    body: { note, kind },
    token,
  });
}
