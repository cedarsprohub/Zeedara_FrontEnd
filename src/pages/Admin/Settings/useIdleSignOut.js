import { useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { getAdminSessionPolicy } from "../../../api/admin/settings";

// Settings → Security "Sign out after inactivity", applied to the whole
// console. Mounted once by RequireAdminAuth.
//
// The last-activity time lives in localStorage so every open console tab
// shares it: working in one tab keeps the others signed in too.

export const SESSION_POLICY_EVENT = "zeedara:admin-session-policy";
const LAST_ACTIVE_KEY = "zeedara.admin.lastActiveAt";
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove"];
const CHECK_EVERY_MS = 15_000;
const WRITE_THROTTLE_MS = 5_000;

function readLastActive() {
  try {
    return Number(localStorage.getItem(LAST_ACTIVE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function writeLastActive(at) {
  try {
    localStorage.setItem(LAST_ACTIVE_KEY, String(at));
  } catch {
    // Storage blocked: the in-memory timestamp below still covers this tab.
  }
}

export function useIdleSignOut() {
  const { accessToken, signOut } = useAdminAuth();
  // { token, minutes } so a policy fetched for an old session is ignored.
  const [policy, setPolicy] = useState(null);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    getAdminSessionPolicy(accessToken)
      .then((data) => active && setPolicy({ token: accessToken, minutes: data.session_timeout_minutes }))
      .catch(() => {
        // Without a policy we can't enforce one; the session's own expiry
        // still applies.
      });
    // A save on the Security tab applies straight away.
    const onChange = (event) => setPolicy({ token: accessToken, minutes: event.detail });
    window.addEventListener(SESSION_POLICY_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(SESSION_POLICY_EVENT, onChange);
    };
  }, [accessToken]);

  const minutes = policy?.token === accessToken ? policy.minutes : 0;

  useEffect(() => {
    if (!accessToken || !minutes) return undefined;
    const limit = minutes * 60_000;
    let lastLocal = Date.now();
    let lastWrite = 0;
    writeLastActive(lastLocal);

    const touch = () => {
      lastLocal = Date.now();
      if (lastLocal - lastWrite > WRITE_THROTTLE_MS) {
        lastWrite = lastLocal;
        writeLastActive(lastLocal);
      }
    };
    const check = () => {
      const last = Math.max(lastLocal, readLastActive());
      if (Date.now() - last >= limit) signOut();
    };

    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    // A laptop waking from sleep should be judged immediately.
    document.addEventListener("visibilitychange", check);
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, touch));
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(timer);
    };
  }, [accessToken, minutes, signOut]);
}
