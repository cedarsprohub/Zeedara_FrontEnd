import { useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { updateAdminCurrencyRates } from "../../../api/admin/currency";
import { Field, Notice, SaveBar, SettingsCard, inputCls } from "./ui";
import { currencyFlag } from "./format";

const NAMES = { USD: "US Dollar", GBP: "British Pound", EUR: "Euro" };

// Up to 8 whole digits and 6 decimals, matching the API's limits.
const RATE_PATTERN = /^\d{1,8}(\.\d{1,6})?$/;

const toForm = (rates) =>
  Object.fromEntries(Object.entries(rates ?? {}).map(([code, rate]) => [code, rate == null ? "" : String(Number(rate))]));

function validate(values) {
  const errors = {};
  for (const [code, raw] of Object.entries(values)) {
    const value = raw.trim().replace(/,/g, "");
    if (value === "") continue;
    if (!RATE_PATTERN.test(value) || Number(value) <= 0) {
      errors[code] = "Enter a positive number, e.g. 1550 or 1550.25.";
    }
  }
  return errors;
}

const updatedLabel = (value) =>
  value
    ? new Date(value).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

// Settings › Payments "Currency & exchange rates". NGN per 1 unit of each
// display currency, set by hand (nothing is fetched). Only used to *show*
// amounts in an admin's chosen display currency; customers always pay in NGN.
function CurrencyRatesCard({ settings, onSaved, savedSection }) {
  const { admin, accessToken } = useAdminAuth();
  const { setRates } = useAdminMoney();
  const canWrite = Boolean(admin?.is_super_admin || admin?.permission_codes?.includes("settings.write"));
  const initial = toForm(settings.currency?.rates);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const codes = Object.keys(initial);
  const updated = updatedLabel(settings.currency?.rates_updated_at);

  const save = async () => {
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) {
      setError("Some rates need attention.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const rates = Object.fromEntries(
        Object.entries(values).map(([code, raw]) => {
          const value = raw.trim().replace(/,/g, "");
          return [code, value === "" ? null : value];
        }),
      );
      const next = await updateAdminCurrencyRates(rates, accessToken);
      setRates(next.currency.rates, next.currency.rates_updated_at);
      onSaved(next, "currency");
    } catch (err) {
      setError(
        err.status === 403
          ? "You don't have permission to change store settings."
          : err.message || "Couldn't save. Please try again.",
      );
      setSaving(false);
    }
  };

  return (
    <SettingsCard
      title="Currency & exchange rates"
      description="How many naira (₦) make one unit of each display currency. Team members who view the console in another currency see amounts converted at these rates. Prices, orders and payments always stay in NGN."
      footer={
        canWrite ? (
          <SaveBar
            dirty={dirty}
            saving={saving}
            onDiscard={() => {
              setValues(initial);
              setErrors({});
              setError("");
            }}
            onSave={save}
            error={error}
            message={dirty ? "" : savedSection === "currency" ? "Changes saved." : ""}
          />
        ) : null
      }
    >
      <div className="flex flex-col gap-4 p-4">
        <div className="grid gap-4 sm:grid-cols-3">
          {codes.map((code) => {
            const id = `rate-${code}`;
            const clean = (values[code] ?? "").trim().replace(/,/g, "");
            const valid = RATE_PATTERN.test(clean) && Number(clean) > 0;
            const hint = valid
              ? `₦${Number(clean).toLocaleString("en-NG", { maximumFractionDigits: 6 })} = 1 ${code}`
              : clean
                ? ""
                : "Not set: shown in NGN";
            return (
              <Field
                key={code}
                label={`${currencyFlag(code)} ${code} — ${NAMES[code] ?? code}`}
                htmlFor={id}
                error={errors[code]}
                hint={hint}
              >
                <div className="flex min-w-0">
                  <span
                    aria-hidden="true"
                    className="flex w-[46px] shrink-0 items-center justify-center border border-r-0 border-[#dadde2] bg-[#fcfcfc] text-[14px] font-bold text-[#828a9b]"
                  >
                    ₦
                  </span>
                  <input
                    id={id}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="e.g. 1550"
                    value={values[code]}
                    disabled={!canWrite || saving}
                    onChange={(event) => {
                      const value = event.target.value;
                      setValues((previous) => ({ ...previous, [code]: value }));
                      setErrors((previous) => {
                        if (!previous[code]) return previous;
                        const next = { ...previous };
                        delete next[code];
                        return next;
                      });
                    }}
                    className={inputCls}
                  />
                  <span className="flex shrink-0 items-center border border-l-0 border-[#dadde2] bg-[#fcfcfc] px-3 text-[12px] font-semibold text-[#828a9b]">
                    per {code}
                  </span>
                </div>
              </Field>
            );
          })}
        </div>

        <p className="text-[12px] font-medium leading-[1.4] text-[#828a9b]">
          {updated ? `Rates last updated ${updated}.` : "No rates set yet."} Rates are entered by hand and never
          fetched automatically. Leave one blank to show NGN to anyone who picked that currency.
          {" "}CSV exports and invoices always stay in NGN.
        </p>

        {!canWrite && (
          <Notice title="View only">
            Only team members with permission to change store settings can edit exchange rates.
          </Notice>
        )}
      </div>
    </SettingsCard>
  );
}

export default CurrencyRatesCard;
