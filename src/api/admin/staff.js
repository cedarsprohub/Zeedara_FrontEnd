import { adminRequest } from "./client";
import { buildQuery } from "../client";

// Admin Staff Roles. Reads need staff.read / roles.read / audit.read; every
// write is super-admin only (the backend enforces it, the UI just reports it).

// { items, total, limit, offset, summary: { members, deactivated, roles,
//   two_factor_enabled, without_two_factor: [names] } }
//   sort: name | role | last_active | joined, prefixed with "-" for descending
export function listAdminStaff({ q, role, sort, limit, offset } = {}, token) {
  return adminRequest(
    `/api/v1/admin/staff${buildQuery({ q, role, sort, limit, offset })}`,
    { token },
  );
}

// { email, first_name, last_name, role, permissions: [codes] }
// → { member, email_sent }. The account has no password until the invitee
// opens the emailed single-use link (72h) and sets one; until then the
// member row has invite_pending: true.
export function inviteAdminStaff(payload, token) {
  return adminRequest("/api/v1/admin/staff/invite", { method: "POST", body: payload, token });
}

// { role: name | null, permissions: [extra codes on top of the role] }
export function updateAdminStaffAccess(id, payload, token) {
  return adminRequest(`/api/v1/admin/staff/${encodeURIComponent(id)}/access`, {
    method: "PATCH",
    body: payload,
    token,
  });
}

// New invitation link for a member with invite_pending (earlier links stop
// working). → { member, email_sent }
export function resendAdminStaffInvite(id, token) {
  return adminRequest(`/api/v1/admin/staff/${encodeURIComponent(id)}/resend-invite`, {
    method: "POST",
    token,
  });
}

// Turns off a member's authenticator 2FA and deletes their backup codes (lost
// phone). Ends their sessions; they sign in with an emailed code until they
// set it up again. → the updated member row.
export function resetAdminStaffTwoFactor(id, token) {
  return adminRequest(`/api/v1/admin/staff/${encodeURIComponent(id)}/reset-2fa`, {
    method: "POST",
    token,
  });
}

// Deactivating blocks sign-in and ends every session; reactivating restores it.
export function setAdminStaffActive(id, active, token) {
  return adminRequest(
    `/api/v1/admin/staff/${encodeURIComponent(id)}/${active ? "reactivate" : "deactivate"}`,
    { method: "POST", token },
  );
}

// { items: [{ id, name, description, is_locked, is_built_in, permissions,
//   member_count, members }], permissions: [{ code, description }] }
export function listAdminRoles(token) {
  return adminRequest("/api/v1/admin/roles", { token });
}

// { name, description, permissions }
export function createAdminRole(payload, token) {
  return adminRequest("/api/v1/admin/roles", { method: "POST", body: payload, token });
}

// Any subset of { name (custom roles only), description, permissions }.
export function updateAdminRole(id, patch, token) {
  return adminRequest(`/api/v1/admin/roles/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: patch,
    token,
  });
}

// Custom roles with no members only.
export function deleteAdminRole(id, token) {
  return adminRequest(`/api/v1/admin/roles/${encodeURIComponent(id)}`, {
    method: "DELETE",
    token,
  });
}

// { items: [{ id, actor, action, category, summary, ip_address, created_at }],
//   total, categories: [{ key, count }], actors: [{ id, first_name, last_name, count }] }
export function listAdminActivity({ q, category, actor_id, date_from, limit, offset } = {}, token) {
  return adminRequest(
    `/api/v1/admin/activity-log${buildQuery({ q, category, actor_id, date_from, limit, offset })}`,
    { token },
  );
}

// Same filters as the list, every matching row — returned as CSV text.
export function exportAdminActivity({ q, category, actor_id, date_from } = {}, token) {
  return adminRequest(
    `/api/v1/admin/activity-log/export${buildQuery({ q, category, actor_id, date_from })}`,
    { token },
  );
}
