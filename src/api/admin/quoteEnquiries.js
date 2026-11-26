import { adminRequest } from "./client";
import { buildQuery } from "../client";

// Quote enquiries (wholesale, salon, gifting, event, reseller leads). The list
// returns { items, total, limit, offset,
//   tab_counts: { all, new, in_review, quote_sent, won, lost },
//   summary: { open_count, open_pipeline_ngn, won_count, won_ngn, period_days,
//              win_rate, won_all, lost_all, awaiting_response },
//   by_type: [{ enquiry_type, count }] }
//   tab:  all | new | in_review | quote_sent | won | lost
//   type: wholesale_bulk | salon_partnership | corporate_gifting | event_bridal | reseller
//   sort: request | customer | type | qty | budget | needed_by | status | created ("-" = desc)
const BASE = "/api/v1/admin/quote-enquiries";
const one = (id) => `${BASE}/${encodeURIComponent(id)}`;

export function listQuoteEnquiries({ q, tab, type, sort, limit, offset } = {}, token) {
  return adminRequest(`${BASE}${buildQuery({ q, tab, type, sort, limit, offset })}`, { token });
}

export function exportQuoteEnquiries({ q, tab, type, sort } = {}, token) {
  return adminRequest(`${BASE}/export${buildQuery({ q, tab, type, sort })}`, { token });
}

// "Log an enquiry". Pass customer_id for an existing customer; their name,
// email and phone fill any contact field left blank.
export function createQuoteEnquiry(body, token) {
  return adminRequest(BASE, { method: "POST", body, token });
}

// The enquiry plus its internal `notes` (newest first).
export function getQuoteEnquiry(id, token) {
  return adminRequest(one(id), { token });
}

// Any subset of the enquiry's fields, plus status (new | in_review | won |
// lost), assigned_to_id, next_follow_up_on/_note and checklist
// ({ availability, pricing, delivery_date }). Returns the detail.
export function updateQuoteEnquiry(id, patch, token) {
  return adminRequest(one(id), { method: "PATCH", body: patch, token });
}

export function addQuoteEnquiryNote(id, body, token) {
  return adminRequest(`${one(id)}/notes`, { method: "POST", body: { body }, token });
}

// { unit_price, quantity, freight, volume_discount_pct, deposit,
//   validity_days (7 | 14 | 30), note, send }. The server computes VAT 7.5%,
// totals and terms; send=true emails the contact and moves it to quote_sent.
export function buildQuoteEnquiryQuote(id, quote, token) {
  return adminRequest(`${one(id)}/quote`, { method: "POST", body: quote, token });
}

export function deleteQuoteEnquiry(id, token) {
  return adminRequest(one(id), { method: "DELETE", token });
}
