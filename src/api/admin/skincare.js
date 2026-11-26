import { adminRequest } from "./client";
import { buildQuery } from "../client";

const BASE = "/api/v1/admin/skincare-consultations";

// The bookings table: { items, total, limit, offset,
// tab_counts: { all, pending_payment, pending_review, scheduled, completed, cancelled } }
//   status: pending_payment | pending_review | scheduled | completed | cancelled
//   sort:   number | customer | appointment | service | therapist | skin_type | fee | payment | status | created ("-" = desc)
// Search matches name, phone, account email or the SC number.
export function listAdminSkincare({ q, status, sort, limit, offset } = {}, token) {
  return adminRequest(`${BASE}${buildQuery({ q, status, sort, limit, offset })}`, { token });
}

// Same filters, every matching row, as CSV text.
export function exportAdminSkincare({ q, status, sort } = {}, token) {
  return adminRequest(`${BASE}/export${buildQuery({ q, status, sort })}`, { token });
}

// KPI cards, tab counts, the Today / Next 7 days panels, the clinic's
// bookable slot times and its service name. `today` is the viewer's local
// date (YYYY-MM-DD).
export function getAdminSkincareOverview(today, token) {
  return adminRequest(`${BASE}/overview${buildQuery({ today })}`, { token });
}

// Bookings with an appointment in [start, end] (YYYY-MM-DD, ≤ 62 days),
// optionally only one therapist's: { start, end, items, total,
// completed_revenue_ngn, therapist_id }. Items carry service_name,
// duration_minutes, service_colour and therapist_name.
export function getAdminSkincareCalendar({ start, end, therapist_id }, token) {
  return adminRequest(`${BASE}/calendar${buildQuery({ start, end, therapist_id })}`, { token });
}

// The booking panel: the consultation plus customer_email, previous_visits,
// service_name, duration_minutes and allowed_transitions.
export function getAdminSkincareConsultation(id, token) {
  return adminRequest(`${BASE}/${encodeURIComponent(id)}`, { token });
}

// Any of { status, scheduled_date, scheduled_time, skin_type, follow_up_date,
// allergies, admin_note, location, meeting_link, service_id, therapist_id }.
// follow_up_date/allergies/therapist_id sent as null are cleared. With a
// therapist, the time must fit their working days and hours (400
// "not_working_day" / "outside_working_hours"). Scheduling needs a date and time; a taken slot is
// a 409 (code "slot_taken"). Returns the panel payload.
export function updateAdminSkincareConsultation(id, patch, token) {
  return adminRequest(`${BASE}/${encodeURIComponent(id)}`, { method: "PATCH", body: patch, token });
}

// Emails the customer a reminder of their scheduled appointment.
export function sendAdminSkincareReminder(id, token) {
  return adminRequest(`${BASE}/${encodeURIComponent(id)}/reminder`, { method: "POST", token });
}

// Each active therapist's slots on `date` (YYYY-MM-DD) for a booking of
// `service_id` (default service if left out), marked free or taken, plus the
// clinic-wide slots for bookings without a therapist. `exclude_id` is a
// booking being moved, so its own slot reads free:
// { date, service_id, duration_minutes, therapists: [{ therapist_id, name,
//   title, working, slots: [{ time, free, consultation_id }] }], unassigned }
export function getAdminSkincareAvailability({ date, service_id, exclude_id }, token) {
  return adminRequest(`${BASE}/availability${buildQuery({ date, service_id, exclude_id })}`, { token });
}

// ------------------------------------------------------------ services --- //
const SERVICES = "/api/v1/admin/skincare-services";

// { items: [{ id, name, description, duration_minutes, price_ngn, colour,
//   is_active, sort_order, archived_at, bookings_count, … }] }
export function listAdminSkincareServices({ include_archived } = {}, token) {
  return adminRequest(`${SERVICES}${buildQuery({ include_archived })}`, { token });
}

// { name, description, duration_minutes, price_ngn, is_active, sort_order, colour }
export function createAdminSkincareService(payload, token) {
  return adminRequest(SERVICES, { method: "POST", body: payload, token });
}

// Any create field, plus `archived: true|false` to archive or restore.
export function updateAdminSkincareService(id, patch, token) {
  return adminRequest(`${SERVICES}/${encodeURIComponent(id)}`, { method: "PATCH", body: patch, token });
}

// Deletes a service nothing has booked, archives one that bookings use:
// { id, archived, deleted }.
export function deleteAdminSkincareService(id, token) {
  return adminRequest(`${SERVICES}/${encodeURIComponent(id)}`, { method: "DELETE", token });
}

// ---------------------------------------------------------- therapists --- //
const THERAPISTS = "/api/v1/admin/skincare-therapists";

// { items: [{ id, name, title, bio, user_id, user_name, user_email, is_active,
//   working_days: [0 = Mon … 6 = Sun], work_start, work_end, archived_at,
//   upcoming_count, completed_count }] }
export function listAdminSkincareTherapists({ include_archived, today } = {}, token) {
  return adminRequest(`${THERAPISTS}${buildQuery({ include_archived, today })}`, { token });
}

export function createAdminSkincareTherapist(payload, token) {
  return adminRequest(THERAPISTS, { method: "POST", body: payload, token });
}

// Any create field (user_id: null unlinks), plus `archived: true|false`.
export function updateAdminSkincareTherapist(id, patch, token) {
  return adminRequest(`${THERAPISTS}/${encodeURIComponent(id)}`, { method: "PATCH", body: patch, token });
}

// Deletes a therapist with no bookings, archives one with history.
export function deleteAdminSkincareTherapist(id, token) {
  return adminRequest(`${THERAPISTS}/${encodeURIComponent(id)}`, { method: "DELETE", token });
}
