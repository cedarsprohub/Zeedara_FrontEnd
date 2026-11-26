import { useCallback, useState } from "react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import {
  Bell,
  CreditCard,
  Download,
  FileText,
  ReceiptText,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  UserRound,
} from "lucide-react";
import Seo from "../../../components/shared/Seo";
import { useStoreSettings } from "./useStoreSettings";
import { LoadingCard } from "./ui";
import { timeZoneLabel } from "./format";
import { SESSION_POLICY_EVENT } from "./useIdleSignOut";
import StoreDetailsTab from "./StoreDetailsTab";
import PaymentsTab from "./PaymentsTab";
import TaxTab from "./TaxTab";
import CheckoutTab from "./CheckoutTab";
import NotificationsTab from "./NotificationsTab";
import StorefrontTab from "./StorefrontTab";
import SecurityTab from "./SecurityTab";
import DataBackupTab from "./DataBackupTab";
import LegalTab from "./LegalTab";

// Each tab is a descendant route under /admin/settings/*, so tabs are
// linkable and the browser back button walks between them.
const SECTIONS = [
  { path: "", section: "store", label: "Store details", icon: Store, Component: StoreDetailsTab },
  { path: "payment", section: "payments", label: "Payments", icon: CreditCard, Component: PaymentsTab },
  { path: "tax", section: "tax", label: "Tax", icon: ReceiptText, Component: TaxTab },
  { path: "checkout", section: "checkout", label: "Checkout", icon: ShoppingCart, Component: CheckoutTab },
  { path: "notifications", section: "notifications", label: "Notifications", icon: Bell, Component: NotificationsTab },
  { path: "storefront", section: "storefront", label: "Storefront features", icon: Sparkles, Component: StorefrontTab },
  { path: "security", section: "security", label: "Security", icon: ShieldCheck, Component: SecurityTab },
  { path: "legal", section: "legal", label: "Legal", icon: FileText, Component: LegalTab },
  { path: "data-backup", section: "data", label: "Data & backup", icon: Download, Component: DataBackupTab },
];

function navCls({ isActive }) {
  return `flex shrink-0 items-center gap-[9px] rounded-[8px] px-3 py-[9px] text-[12px] leading-[1.4] whitespace-nowrap transition-colors lg:w-full ${
    isActive
      ? "bg-[#fbf4e6] font-semibold text-(--primary-color)"
      : "font-medium text-[#48505e] hover:bg-[#f9fafb]"
  }`;
}

function SettingsNav() {
  return (
    <nav
      aria-label="Settings sections"
      className="-mx-4 flex gap-[2px] overflow-x-auto px-4 pb-1 lg:mx-0 lg:w-[180px] lg:shrink-0 lg:flex-col lg:overflow-visible lg:px-0"
    >
      {SECTIONS.map(({ path, label, icon: Icon }) => (
        <NavLink key={label} to={path ? `/admin/settings/${path}` : "/admin/settings"} end className={navCls}>
          <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
      <p className="hidden px-3 pb-1.5 pt-4 text-[14px] font-bold leading-[1.4] text-[#9fa5b2] lg:block">Related</p>
      <NavLink to="/admin/account-settings" className={navCls}>
        <UserRound className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
        My account
      </NavLink>
    </nav>
  );
}

function AdminSettings() {
  const { settings, error, isLoading, reload, replace } = useStoreSettings();
  // "Saved" survives the tab remount that a save triggers.
  const [flash, setFlash] = useState(null);

  const onSaved = useCallback(
    (next, section) => {
      replace(next);
      setFlash({ section, at: Date.now() });
      if (section === "security") {
        window.dispatchEvent(
          new CustomEvent(SESSION_POLICY_EVENT, { detail: next.security.session_timeout_minutes }),
        );
      }
    },
    [replace],
  );

  const store = settings?.store;
  const subtitle = store
    ? [store.store_name, [store.city, store.country].filter(Boolean).join(", "), timeZoneLabel(store.timezone)]
        .filter(Boolean)
        .join(" · ")
    : "";

  const content = (Component, section) => {
    if (isLoading || (!settings && !error)) return <LoadingCard />;
    if (!settings) {
      return (
        <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[#eaecf0] bg-white p-5">
          <p role="alert" className="text-[14px] font-medium text-[#cf251f]">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="cursor-pointer rounded-[2px] border border-[#dadde2] px-3 py-2 text-[14px] font-semibold text-[#48505e] hover:border-[#9fa5b2]"
          >
            Try again
          </button>
        </div>
      );
    }
    return (
      <Component
        // A save returns fresh settings with a new updated_at; re-keying
        // reseeds the form from them.
        // Data & backup holds no form, so it keeps its state (and its
        // status messages) across a restore or reset.
        key={section === "data" ? "data" : (settings.updated_at ?? "defaults")}
        settings={settings}
        onSaved={onSaved}
        savedMessage={flash?.section === section ? "Changes saved." : ""}
        savedSection={flash?.section ?? null}
        onReplace={(next) => {
          replace(next);
          window.dispatchEvent(
            new CustomEvent(SESSION_POLICY_EVENT, { detail: next.security.session_timeout_minutes }),
          );
        }}
      />
    );
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Settings" description="Zeedara store settings." noindex />

      <div className="min-w-0">
        <h1 className="text-[24px] font-bold leading-[1.4] text-[#262626]">Settings</h1>
        {subtitle && <p className="text-[12px] font-medium leading-[1.4] text-[#667085]">{subtitle}</p>}
      </div>

      <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:gap-2">
        <SettingsNav />
        <div className="min-w-0 flex-1">
          <Routes>
            {SECTIONS.map(({ path, section, Component }) => {
              return path ? (
                <Route key={path} path={path} element={content(Component, section)} />
              ) : (
                <Route key="index" index element={content(Component, section)} />
              );
            })}
            <Route path="*" element={<Navigate to="/admin/settings" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default AdminSettings;
