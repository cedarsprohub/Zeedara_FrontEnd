import { Field, SaveBar, SettingsCard, ToggleRow, inputCls } from "./ui";
import { useSectionForm } from "./useStoreSettings";
import { formatNaira } from "./format";

// The worked example uses a fixed ₦100,000 basket and ₦5,000 delivery so the
// effect of the rate and the shipping switch is easy to read; the maths is
// the same as the checkout's (tax on goods, plus delivery when switched on).
const EXAMPLE_PRODUCT = 100000;
const EXAMPLE_SHIPPING = 5000;

function TaxTab({ settings, onSaved, savedMessage }) {
  const form = useSectionForm("tax", settings.tax, onSaved);
  const { values, errors } = form;

  const rate = Number(values.rate);
  const validRate = Number.isFinite(rate) && rate >= 0 && rate <= 100;
  const base = EXAMPLE_PRODUCT + (values.apply_to_shipping ? EXAMPLE_SHIPPING : 0);
  const tax = values.enabled && validRate ? Math.round(base * rate) / 100 : 0;

  const rows = [
    ["Product", formatNaira(EXAMPLE_PRODUCT)],
    ["Shipping", formatNaira(EXAMPLE_SHIPPING)],
    [values.enabled ? `${values.name || "Tax"} ${validRate ? rate : "—"}%` : "Tax (off)", formatNaira(tax)],
    ["Customer pays", formatNaira(EXAMPLE_PRODUCT + EXAMPLE_SHIPPING + tax)],
  ];

  return (
    <SettingsCard
      title="Tax"
      description="How VAT is calculated and shown at checkout."
      footer={
        <SaveBar
          dirty={form.dirty}
          saving={form.saving}
          onDiscard={form.discard}
          onSave={() => form.save((v) => ({ ...v, name: v.name.trim(), rate: String(v.rate).trim() }))}
          error={form.error}
          message={form.dirty ? "" : savedMessage}
        />
      }
    >
      <div className="flex flex-col gap-4 p-4">
        <ToggleRow
          title="Charge tax"
          description="Add tax to orders at checkout."
          checked={values.enabled}
          onChange={(value) => form.set("enabled", value)}
          divider={false}
        />
        <div className="grid grid-cols-1 gap-4 border-b border-[#eaecf0] pb-4 sm:grid-cols-2">
          <Field label="Tax name" htmlFor="tax-name" required hint="Shown on receipts, e.g. VAT." error={errors.name}>
            <input
              id="tax-name"
              value={values.name}
              onChange={(event) => form.set("name", event.target.value)}
              maxLength={40}
              className={inputCls}
            />
          </Field>
          <Field label="Rate (%)" htmlFor="tax-rate" error={errors.rate}>
            <input
              id="tax-rate"
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              step="0.001"
              value={values.rate}
              onChange={(event) => form.set("rate", event.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
        <ToggleRow
          title="Charge tax on shipping"
          description="Apply the tax rate to delivery fees as well."
          checked={values.apply_to_shipping}
          onChange={(value) => form.set("apply_to_shipping", value)}
          divider={false}
        />

        <div className="rounded-[4px] border border-[#eaecf0] bg-[#f9fafb] px-[15px] py-3">
          <p className="pb-2 text-[12px] font-bold leading-[1.4] text-[#262626]">Example order</p>
          <dl>
            {rows.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[140px_1fr] border-b border-[#eaecf0] py-2.5 text-[12px] font-medium leading-[1.4] text-[#667085] last:border-b-0">
                <dt>{label}</dt>
                <dd className="text-[#48505e]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </SettingsCard>
  );
}

export default TaxTab;
