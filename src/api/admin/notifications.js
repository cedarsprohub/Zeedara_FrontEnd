import { adminRequest } from "./client";
import { buildQuery } from "../client";

// The signed-in admin's inbox: { items: [{ key, type, title, body, link,
// created_at, read }], total, limit, offset, unread, counts: { all, order, … },
// types }. `types` lists the kinds this admin's permissions cover.
//   type: order | consultation | custom_wig | support | return | review
export function listAdminInbox({ type, unread_only, limit, offset } = {}, token) {
  return adminRequest(
    `/api/v1/admin/notifications/inbox${buildQuery({ type, unread_only, limit, offset })}`,
    { token },
  );
}

// { unread }: cheap enough to poll for the topbar bell's dot.
export function getAdminUnreadCount(token) {
  return adminRequest("/api/v1/admin/notifications/unread-count", { token });
}

// Marks items read by key; returns the new { unread }.
export function markAdminNotificationsRead(keys, token) {
  return adminRequest("/api/v1/admin/notifications/read", {
    method: "POST",
    body: { keys },
    token,
  });
}

export function markAllAdminNotificationsRead(token) {
  return adminRequest("/api/v1/admin/notifications/read-all", { method: "POST", token });
}
