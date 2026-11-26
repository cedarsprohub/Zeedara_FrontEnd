import { adminRequest } from "./client";
import { buildQuery } from "../client";

// Admin custom wig requests ("Customer Hair"). The list carries everything the
// page needs in one trip: { items, total, limit, offset,
//   tab_counts: { all, new, reviewing, quote_sent, in_production, ready, completed, declined },
//   summary: { open_briefs, open_pipeline_ngn, awaiting_response, in_production, ready } }
//   tab:      all | new | reviewing | quote_sent | in_production | ready | completed | declined
//   assignee: a staff id, or "unassigned"
//   sort:     request | customer | wants | budget | quote | deadline | stage | assignee | created
//             ("-" prefix = descending)
const BASE = "/api/v1/admin/custom-wig-requests";
const one = (id) => `${BASE}/${encodeURIComponent(id)}`;

export function listAdminWigRequests({ q, tab, assignee, sort, limit, offset } = {}, token) {
  return adminRequest(`${BASE}${buildQuery({ q, tab, assignee, sort, limit, offset })}`, { token });
}

// Same filters, every matching row, as CSV text.
export function exportAdminWigRequests({ q, tab, assignee, sort } = {}, token) {
  return adminRequest(`${BASE}/export${buildQuery({ q, tab, assignee, sort })}`, { token });
}

// Active staff for the "Assigned to" pickers: [{ id, name, email }].
export function listWigAssignees(token) {
  return adminRequest(`${BASE}/assignees`, { token });
}

// One request, with `allowed_transitions`, `assigned_to` and the saved
// `quote_breakdown` draft.
export function getAdminWigRequest(id, token) {
  return adminRequest(one(id), { token });
}

// Any subset of: status, assigned_to_id (null unassigns), wanted_by,
// minimum_spend_ngn, admin_note, and the hair spec (preferred_length,
// lace_type, texture, density, colour, cap_size). Returns the request.
export function updateAdminWigRequest(id, patch, token) {
  return adminRequest(one(id), { method: "PATCH", body: patch, token });
}

// { lines: { hair_bundles, cap_construction, ventilating_knots,
//   colour_processing, styling_finishing, rush_surcharge }, margin_pct,
//   deposit_ngn, note, send }. send=false keeps a draft; send=true sets the
// quote (total = lines × (1 + margin)), moves it to quoted and emails the customer.
export function buildAdminWigQuote(id, quote, token) {
  return adminRequest(`${one(id)}/quote`, { method: "POST", body: quote, token });
}

// Only before payment; the server refuses paid requests.
export function deleteAdminWigRequest(id, token) {
  return adminRequest(one(id), { method: "DELETE", token });
}
