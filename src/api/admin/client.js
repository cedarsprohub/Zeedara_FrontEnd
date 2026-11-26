import { createClient } from "../client";
import {
  clearAdminTokens,
  getAdminTokens,
  setAdminTokens,
} from "../adminTokenStore";
import {
  PASSWORD_CHANGE_REQUIRED,
  reportPasswordChangeRequired,
} from "./passwordChangeSignal";

// Same request logic as the storefront client, bound to the admin token store.
// The adapter exists because adminTokenStore names its exports for the admin
// session; the factory just wants get/set/clear.
const request = createClient({
  getTokens: getAdminTokens,
  setTokens: setAdminTokens,
  clearTokens: clearAdminTokens,
});

// A 403 `password_change_required` means the session is fine but the admin
// must choose a new password first; tell the auth provider, then let the
// caller's own error handling run as usual.
export async function adminRequest(path, options) {
  try {
    return await request(path, options);
  } catch (err) {
    if (err?.status === 403 && err?.code === PASSWORD_CHANGE_REQUIRED) {
      reportPasswordChangeRequired();
    }
    throw err;
  }
}
