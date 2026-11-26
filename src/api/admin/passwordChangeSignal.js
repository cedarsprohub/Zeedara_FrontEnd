// A staff member still on a password someone else chose (the old emailed
// temporary password) gets 403 `password_change_required` from every admin
// endpoint until they pick their own. The admin client reports that here, and
// AdminAuthProvider listens so the guard can route to /admin/change-password
// from wherever the call was made.
export const PASSWORD_CHANGE_REQUIRED = "password_change_required";
export const CHANGE_PASSWORD_PATH = "/admin/change-password";

const listeners = new Set();

export function onPasswordChangeRequired(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function reportPasswordChangeRequired() {
  listeners.forEach((listener) => listener());
}
