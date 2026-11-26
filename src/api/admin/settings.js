import { adminRequest } from "./client";

// Store settings. GET returns every section in one envelope:
// { store, payments, tax, checkout, notifications, storefront, security,
//   base_currency, paystack: { configured, mode, public_key, secret_key },
//   two_factor: { email_code_required, lockout_minutes, active_members,
//                 members_without_app }, updated_at, updated_by }
// Paystack keys only ever arrive masked.
export function getAdminSettings(token) {
  return adminRequest("/api/v1/admin/settings", { token });
}

// section: store | payments | tax | checkout | notifications | storefront |
// security | legal. The body is the whole section; returns the full envelope.
// For legal send only the titles and Markdown; the dates are server-stamped.
export function updateAdminSettingsSection(section, values, token) {
  return adminRequest(`/api/v1/admin/settings/${encodeURIComponent(section)}`, {
    method: "PATCH",
    body: values,
    token,
  });
}

// { session_timeout_minutes } — 0 means never sign out for inactivity.
export function getAdminSessionPolicy(token) {
  return adminRequest("/api/v1/admin/settings/session-policy", { token });
}

// Record counts for Data & backup.
export function getAdminDataSummary(token) {
  return adminRequest("/api/v1/admin/settings/data-summary", { token });
}

// Full JSON snapshot (settings + catalogue, orders, customers, reviews).
export function downloadAdminBackup(token) {
  return adminRequest("/api/v1/admin/settings/backup", { token });
}

// Restores the settings from a snapshot made by downloadAdminBackup.
export function restoreAdminBackup(backup, token) {
  return adminRequest("/api/v1/admin/settings/restore", {
    method: "POST",
    body: backup,
    token,
  });
}

// Every setting back to its default. Records are untouched.
export function resetAdminSettings(token) {
  return adminRequest("/api/v1/admin/settings/reset", { method: "POST", token });
}

// Every product as CSV text (the Products page's export, unfiltered).
export function exportAdminProductsCsv(token) {
  return adminRequest("/api/v1/admin/products/export", { token });
}
