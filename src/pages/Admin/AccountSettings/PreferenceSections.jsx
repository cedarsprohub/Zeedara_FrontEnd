import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { parseRate } from "../../../utils/adminMoney";
import { updateAdminPreferences } from "../../../api/admin/account";
import Dropdown, { DropdownItem } from "../../../components/admin/Dropdown";
import { Card, CardHeader, Field, FormFooter, Toggle } from "./ui";

// "My notifications" rows, in the design's order. Keys match the backend's
// NOTIFICATION_DEFAULTS.
const NOTIFICATION_ROWS = [
  ["new_orders", "New orders", "An email each time a storefront order is paid. Needs order access."],
  ["high_value_orders", "High-value orders", "An email when a paid order is worth ₦500,000 or more. Needs order access."],
  ["low_stock", "Low stock", "An email when a variant's stock falls to its reorder point. Sent once until it's restocked. Needs inventory access."],
  ["custom_wig_requests", "Custom wig requests", "An email when a customer submits a new bespoke wig brief. Needs custom hair access."],
  ["clinic_bookings", "Clinic bookings", "An email when a skincare consultation is paid for, or a booked slot is moved. Needs skincare access."],
  ["reviews_pending", "Reviews awaiting approval", "An email when a customer review is submitted and needs moderating. Needs review access."],
  ["wholesale_quotes", "Wholesale quote requests", "An email when a teammate logs a new wholesale or partnership enquiry. Needs custom hair access."],
  ["support_tickets", "New support tickets", "An email when a customer opens a support ticket from the storefront, so someone can pick it up quickly. Needs support access."],
  ["weekly_summary", "Weekly summary", "Every Monday at 8:00 (Lagos): last week's revenue, orders, new customers, top products and open queues. Needs analytics access."],
];

const CURRENCIES = {
  NGN: "🇳🇬 NGN — Nigerian Naira",
  USD: "🇺🇸 USD — US Dollar",
  GBP: "🇬🇧 GBP — British Pound",
  EUR: "🇪🇺 EUR — Euro",
};

function useSave(onSaved) {
  const { accessToken } = useAdminAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const save = async (patch, done) => {
    setBusy(true);
    setError("");
    try {
      const saved = await updateAdminPreferences(patch, accessToken);
      onSaved(saved);
      done(saved);
      setMessage("Saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, message, error, save, setMessage, setError };
}

export function NotificationsSection({ preferences, onSaved }) {
  const [form, setForm] = useState(preferences.notifications);
  const [baseline, setBaseline] = useState(preferences.notifications);
  const { busy, message, error, save, setMessage, setError } = useSave(onSaved);
  const dirty = NOTIFICATION_ROWS.some(([key]) => form[key] !== baseline[key]);

  const submit = (event) => {
    event.preventDefault();
    save({ notifications: form }, (saved) => {
      setForm(saved.notifications);
      setBaseline(saved.notifications);
    });
  };

  return (
    <Card>
      <CardHeader title="My notifications" description="Choose what you personally get emailed about. Store-wide emails are under Settings." />
      <form onSubmit={submit}>
        <ul className="px-4 py-2">
          {NOTIFICATION_ROWS.map(([key, label, description]) => (
            <li key={key} className="flex items-center gap-[14px] border-b border-[#eaecf0] py-[13px] last:border-b-0">
              <div className="min-w-0 flex-1 text-[12px] leading-[1.4]">
                <p className="font-semibold text-[#48505e]">{label}</p>
                <p className="pt-0.5 font-medium text-[#828a9b]">{description}</p>
              </div>
              <Toggle
                label={label}
                checked={Boolean(form[key])}
                disabled={busy}
                onChange={(value) => {
                  setForm((previous) => ({ ...previous, [key]: value }));
                  setMessage("");
                }}
              />
            </li>
          ))}
        </ul>
        <FormFooter dirty={dirty} busy={busy} onDiscard={() => { setForm(baseline); setError(""); }} message={message} error={error} />
      </form>
    </Card>
  );
}

export function PreferencesSection({ preferences, onSaved }) {
  const [currency, setCurrency] = useState(preferences.display_currency);
  const [baseline, setBaseline] = useState(preferences.display_currency);
  const { busy, message, error, save, setMessage, setError } = useSave(onSaved);
  const { updateAdmin } = useAdminAuth();
  const { rates, setDisplayCurrency } = useAdminMoney();
  // Rates still loading (null) isn't "missing"; only a known gap is.
  const missingRate = currency !== "NGN" && rates !== null && parseRate(rates?.[currency]) === null;

  const submit = (event) => {
    event.preventDefault();
    save({ display_currency: currency }, (saved) => {
      setCurrency(saved.display_currency);
      setBaseline(saved.display_currency);
      // The console's money formatter reads this, so every amount re-renders now.
      updateAdmin({ display_currency: saved.display_currency });
      setDisplayCurrency(saved.display_currency);
    });
  };

  return (
    <Card>
      <CardHeader title="Preferences" description="How the console behaves for you." />
      <form onSubmit={submit}>
        <div className="p-[18px]">
          <Field label="Display currency" hint="Amounts across the console are shown in this currency.">
            {(id) => (
              <Dropdown
                label="Display currency"
                width={320}
                trigger={({ isOpen, toggle, ref }) => (
                  <button
                    id={id}
                    ref={ref}
                    type="button"
                    onClick={toggle}
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 border border-[#dadde2] bg-white px-[17px] py-[13px] text-left text-[14px] font-medium text-black hover:border-[#9fa5b2]"
                  >
                    <span className="truncate">{CURRENCIES[currency] ?? currency}</span>
                    <ChevronDown className={`size-[19px] shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} strokeWidth={1.75} />
                  </button>
                )}
              >
                {(close) =>
                  preferences.currencies.map((code) => (
                    <DropdownItem
                      key={code}
                      tone="strong"
                      selected={code === currency}
                      onClick={() => {
                        setCurrency(code);
                        setMessage("");
                        close();
                      }}
                    >
                      {CURRENCIES[code] ?? code}
                    </DropdownItem>
                  ))
                }
              </Dropdown>
            )}
          </Field>
          {missingRate && (
            <p role="status" className="mt-3 border border-[#fedf89] bg-[#fffaeb] px-3 py-2 text-[12px] font-medium leading-[1.4] text-[#b54708]">
              No exchange rate is set for {currency} yet, so amounts will keep showing in NGN until someone with
              settings access adds one under Settings › Payments › Currency &amp; exchange rates.
            </p>
          )}
        </div>
        <FormFooter dirty={currency !== baseline} busy={busy} onDiscard={() => { setCurrency(baseline); setError(""); }} message={message} error={error} />
      </form>
    </Card>
  );
}
