import { Field, SaveBar, SettingsCard, ToggleRow, inputCls } from "./ui";
import { useSectionForm } from "./useStoreSettings";

const RULES = [
  { key: "require_phone", title: "Require a phone number", description: "Couriers need a number to arrange delivery." },
  { key: "order_notes", title: "Order notes", description: "Let customers add delivery instructions or a gift message." },
  {
    key: "require_terms",
    title: "Require terms acceptance",
    description: "Customers must tick “I agree to the terms” before paying.",
  },
];

function CheckoutTab({ settings, onSaved, savedMessage }) {
  const form = useSectionForm("checkout", settings.checkout, onSaved);
  const { values, errors } = form;

  return (
    <SettingsCard
      title="Checkout"
      description="What customers must provide before they can place an order. Customers always sign in to check out."
      footer={
        <SaveBar
          dirty={form.dirty}
          saving={form.saving}
          onDiscard={form.discard}
          onSave={() =>
            form.save((v) => ({ ...v, minimum_order_ngn: String(v.minimum_order_ngn).trim() || "0" }))
          }
          error={form.error}
          message={form.dirty ? "" : savedMessage}
        />
      }
    >
      <div className="flex flex-col p-4">
        {RULES.map((rule) => (
          <ToggleRow
            key={rule.key}
            title={rule.title}
            description={rule.description}
            checked={values[rule.key]}
            onChange={(value) => form.set(rule.key, value)}
          />
        ))}
        <div className="border-t border-[#eaecf0] pt-4">
          <Field
            label="Minimum order value"
            htmlFor="checkout-minimum"
            hint={`Set to 0 for no minimum. Amount in ${settings.base_currency}, before delivery.`}
            error={errors.minimum_order_ngn}
            className="sm:max-w-[396px]"
          >
            <div className="flex">
              <span className="flex w-10 shrink-0 items-center justify-center border border-r-0 border-[#dadde2] bg-[#f9fafb] text-[14px] font-semibold text-[#667085]">
                ₦
              </span>
              <input
                id="checkout-minimum"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={values.minimum_order_ngn}
                onChange={(event) => form.set("minimum_order_ngn", event.target.value)}
                className={inputCls}
              />
            </div>
          </Field>
        </div>
      </div>
    </SettingsCard>
  );
}

export default CheckoutTab;
