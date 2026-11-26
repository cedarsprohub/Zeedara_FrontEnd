import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import { Bell, Lock, Settings, User } from "lucide-react";
import Seo from "../../../components/shared/Seo";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { getAdminPreferences, getAdminProfile } from "../../../api/admin/account";
import ProfileSection from "./ProfileSection";
import SecuritySection from "./SecuritySection";
import { NotificationsSection, PreferencesSection } from "./PreferenceSections";
import { fullNameOf, roleOf } from "./profileUtils";

// Sub-URLs under /admin/account-settings (descendant routes).
const SECTIONS = [
  { to: "", label: "Profile", icon: User },
  { to: "security", label: "Sign-in & security", icon: Lock },
  { to: "notifications", label: "My notifications", icon: Bell },
  { to: "preferences", label: "Preferences", icon: Settings },
];

const navCls = ({ isActive }) =>
  `flex shrink-0 items-center gap-[9px] rounded-[2px] px-3 py-[9px] text-[12px] leading-[1.4] transition-colors ${
    isActive ? "bg-[#faf4eb] font-semibold text-(--primary-color)" : "font-medium text-[#48505e] hover:bg-[#fcfcfc] hover:text-black"
  }`;

function AccountSettings() {
  const { accessToken, updateAdmin } = useAdminAuth();
  const [profile, setProfile] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    Promise.all([getAdminProfile(accessToken), getAdminPreferences(accessToken)])
      .then(([me, prefs]) => {
        if (!active) return;
        setProfile(me);
        setPreferences(prefs);
        setError("");
      })
      .catch((err) => active && setError(err.message || "Couldn't load your account."));
    return () => {
      active = false;
    };
  }, [accessToken, attempt]);

  // Saves merge in, and the sidebar/topbar identity follows along.
  const onProfile = useCallback(
    (saved) => {
      setProfile((previous) => ({ ...previous, ...saved }));
      const { first_name, last_name, email, avatar_url } = saved;
      const patch = Object.fromEntries(Object.entries({ first_name, last_name, email, avatar_url }).filter(([, value]) => value !== undefined));
      if (Object.keys(patch).length) updateAdmin?.(patch);
    },
    [updateAdmin],
  );

  const subtitle = profile ? [fullNameOf(profile), profile.email, roleOf(profile)].filter(Boolean).join(" · ") : "";

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Account settings" description="Your Zeedara admin account." noindex />

      <div className="min-w-0 leading-[1.4]">
        <h1 className="text-[24px] font-bold text-[#262626]">Account settings</h1>
        <p className="truncate text-[12px] font-medium text-[#667085]">{subtitle || " "}</p>
      </div>

      <div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-start md:gap-2">
        <nav aria-label="Account settings sections" className="-mx-1 flex gap-0.5 overflow-x-auto px-1 [scrollbar-width:none] md:mx-0 md:w-[180px] md:shrink-0 md:flex-col md:px-0">
          {SECTIONS.map((section) => (
            <NavLink key={section.label} to={section.to} end className={navCls}>
              <section.icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="whitespace-nowrap">{section.label}</span>
            </NavLink>
          ))}
          <p className="hidden px-3 pt-4 pb-1.5 text-[14px] font-bold text-[#9fa5b2] md:block">OTHERS</p>
          <Link to="/admin/settings" className={navCls({ isActive: false })}>
            <Settings className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="whitespace-nowrap">Store settings</span>
          </Link>
        </nav>

        <div className="min-w-0 flex-1">
          {error ? (
            <p role="alert" className="rounded-[12px] border border-[#eaecf0] bg-white px-4 py-16 text-center text-[14px] text-[#cf251f]">
              {error}{" "}
              <button type="button" onClick={() => setAttempt((value) => value + 1)} className="cursor-pointer font-semibold underline">Try again</button>
            </p>
          ) : !profile || !preferences ? (
            <p className="rounded-[12px] border border-[#eaecf0] bg-white px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading your account…</p>
          ) : (
            <Routes>
              <Route index element={<ProfileSection key={profile.id} profile={profile} onSaved={onProfile} />} />
              <Route path="security" element={<SecuritySection profile={profile} onSaved={onProfile} />} />
              <Route path="notifications" element={<NotificationsSection preferences={preferences} onSaved={setPreferences} />} />
              <Route path="preferences" element={<PreferencesSection preferences={preferences} onSaved={setPreferences} />} />
              <Route path="*" element={<Navigate to="/admin/account-settings" replace />} />
            </Routes>
          )}
        </div>
      </div>
    </div>
  );
}

export default AccountSettings;
