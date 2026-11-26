import { adminRequest } from "./client";

// The signed-in admin's own account (Account settings). Separate from the
// storefront's /users/me: staff-only fields, and a password change here keeps
// the current session.

// { id, email, first_name, last_name, phone_number, job_title, bio,
//   avatar_url, roles, is_super_admin, has_password, password_changed_at,
//   two_factor_enabled, created_at }
export function getAdminProfile(token) {
  return adminRequest("/api/v1/admin/me", { token });
}

// { full_name, phone_number, job_title, bio }: any subset; blanks clear.
export function updateAdminProfile(patch, token) {
  return adminRequest("/api/v1/admin/me", { method: "PATCH", body: patch, token });
}

// `file` is a Blob/File (JPEG, PNG or WebP, ≤ 5 MB). Returns the profile.
export function uploadAdminAvatar(file, filename, token) {
  const body = new FormData();
  body.append("file", file, filename);
  return adminRequest("/api/v1/admin/me/avatar", { method: "POST", body, token });
}

export function removeAdminAvatar(token) {
  return adminRequest("/api/v1/admin/me/avatar", { method: "DELETE", token });
}

// Other sessions are signed out; this one stays.
export function changeAdminPassword({ current_password, new_password }, token) {
  return adminRequest("/api/v1/admin/me/password", {
    method: "POST",
    body: { current_password, new_password },
    token,
  });
}

// { display_currency, currencies, notifications: { new_orders: bool, … } }
export function getAdminPreferences(token) {
  return adminRequest("/api/v1/admin/me/preferences", { token });
}

// { display_currency?, notifications?: { key: bool } }
export function updateAdminPreferences(patch, token) {
  return adminRequest("/api/v1/admin/me/preferences", { method: "PATCH", body: patch, token });
}

// { items: [{ id, device, browser, ip_address, last_active_at, expires_at,
//   current }], lifetime_days }
export function listAdminSessions(token) {
  return adminRequest("/api/v1/admin/me/sessions", { token });
}

export function revokeAdminSession(id, token) {
  return adminRequest(`/api/v1/admin/me/sessions/${encodeURIComponent(id)}`, { method: "DELETE", token });
}

export function revokeOtherAdminSessions(token) {
  return adminRequest("/api/v1/admin/me/sessions/revoke-others", { method: "POST", token });
}

// { secret, formatted_secret, otpauth_uri }. Nothing changes for sign-in
// until enableAdminTwoFactor confirms a code.
export function startAdminTwoFactor(token) {
  return adminRequest("/api/v1/admin/me/2fa/setup", { method: "POST", token });
}

// → the profile plus `backup_codes`: eight single-use recovery codes, shown
// this once only.
export function enableAdminTwoFactor(code, token) {
  return adminRequest("/api/v1/admin/me/2fa/enable", { method: "POST", body: { code }, token });
}

// → { remaining } unused backup codes (the codes themselves are never shown again).
export function getAdminBackupCodeStatus(token) {
  return adminRequest("/api/v1/admin/me/2fa/backup-codes", { token });
}

// Replaces every backup code. → { codes }
export function regenerateAdminBackupCodes(current_password, token) {
  return adminRequest("/api/v1/admin/me/2fa/backup-codes", {
    method: "POST",
    body: { current_password },
    token,
  });
}

export function disableAdminTwoFactor(current_password, token) {
  return adminRequest("/api/v1/admin/me/2fa/disable", {
    method: "POST",
    body: { current_password },
    token,
  });
}

// Email change reuses the shared two-step flow: a code goes to the new
// address; confirming it signs every session out.
export function requestAdminEmailChange({ new_email, current_password }, token) {
  return adminRequest("/api/v1/users/me/email/request", {
    method: "POST",
    body: { new_email, current_password },
    token,
  });
}

export function confirmAdminEmailChange({ new_email, code }, token) {
  return adminRequest("/api/v1/users/me/email/confirm", {
    method: "POST",
    body: { new_email, code },
    token,
  });
}
