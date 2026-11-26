import { useMemo } from "react";
import { Field, GroupLabel, SaveBar, SelectInput, SettingsCard, inputCls } from "./ui";
import { useSectionForm } from "./useStoreSettings";
import {
  countryCode,
  countryOptions,
  currencyFlag,
  currencyLabel,
  flagEmoji,
  timeZoneOptions,
} from "./format";

const WEIGHT_UNITS = [
  { value: "kg", label: "Kilograms (kg)" },
  { value: "g", label: "Grams (g)" },
  { value: "lb", label: "Pounds (lb)" },
  { value: "oz", label: "Ounces (oz)" },
];

function TextInput({ form, name, type = "text", placeholder, maxLength }) {
  return (
    <input
      id={`store-${name}`}
      type={type}
      value={form.values[name] ?? ""}
      onChange={(event) => form.set(name, event.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      aria-invalid={Boolean(form.errors[name])}
      className={inputCls}
    />
  );
}

function StoreDetailsTab({ settings, onSaved, savedMessage }) {
  const form = useSectionForm("store", settings.store, onSaved);
  const { values, errors } = form;

  const timeZones = useMemo(() => timeZoneOptions(values.timezone), [values.timezone]);
  const countries = useMemo(() => countryOptions(values.country), [values.country]);

  const field = (name, label, props = {}) => (
    <Field label={label} htmlFor={`store-${name}`} required={props.required} hint={props.hint} error={errors[name]}>
      <TextInput form={form} name={name} type={props.type} placeholder={props.placeholder} maxLength={props.maxLength} />
    </Field>
  );

  return (
    <SettingsCard
      title="Store details"
      description="Your store's name, contact details and address as customers and the team see them."
      footer={
        <SaveBar
          dirty={form.dirty}
          saving={form.saving}
          onDiscard={form.discard}
          onSave={() => form.save()}
          error={form.error}
          message={form.dirty ? "" : savedMessage}
        />
      }
    >
      <div className="flex flex-col gap-7 p-4">
        <div className="flex flex-col gap-5">
          <GroupLabel>Business</GroupLabel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field("store_name", "Store name", { required: true, maxLength: 120 })}
            {field("legal_name", "Legal business name", { maxLength: 200 })}
            <div className="sm:col-span-2">{field("tagline", "Tagline", { maxLength: 200 })}</div>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <GroupLabel>Contact</GroupLabel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field("store_email", "Store email", {
              required: true,
              type: "email",
              hint: "Customer emails are sent from this address.",
            })}
            {field("support_email", "Support email", { type: "email" })}
            {field("phone", "Phone", { required: true, type: "tel", maxLength: 32 })}
            {field("whatsapp", "WhatsApp", { type: "tel", maxLength: 32, hint: "Used by the live-chat bubble." })}
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <GroupLabel>Address</GroupLabel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field("address_line1", "Address line 1", { required: true, maxLength: 200 })}
            {field("address_line2", "Address line 2", { maxLength: 200 })}
            {field("city", "City", { maxLength: 120 })}
            {field("state", "State", { maxLength: 120 })}
            <Field label="Country" htmlFor="store-country" error={errors.country}>
              <SelectInput
                id="store-country"
                value={values.country}
                onChange={(value) => form.set("country", value)}
                options={countries}
                leading={flagEmoji(countryCode(values.country))}
              />
            </Field>
            {field("postal_code", "Postal code", { maxLength: 20 })}
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <GroupLabel>Regional</GroupLabel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Time zone" htmlFor="store-timezone" error={errors.timezone}>
              <SelectInput
                id="store-timezone"
                value={values.timezone}
                onChange={(value) => form.set("timezone", value)}
                options={timeZones}
              />
            </Field>
            <Field label="Weight unit" htmlFor="store-weight" error={errors.weight_unit}>
              <SelectInput
                id="store-weight"
                value={values.weight_unit}
                onChange={(value) => form.set("weight_unit", value)}
                options={WEIGHT_UNITS}
              />
            </Field>
            {/* The API prices, charges and reports in one currency; it's
                configuration, not something this form can switch. */}
            <Field
              label="Base currency"
              htmlFor="store-currency"
              required
              hint="Prices and reports are stored in the base currency."
              className="sm:col-span-2"
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-[17px] top-1/2 -translate-y-1/2 text-[16px] leading-none">
                  {currencyFlag(settings.base_currency)}
                </span>
                <input
                  id="store-currency"
                  value={currencyLabel(settings.base_currency)}
                  readOnly
                  disabled
                  className={`${inputCls} pl-11`}
                />
              </div>
            </Field>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <GroupLabel>Social profiles</GroupLabel>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field("instagram", "Instagram", { placeholder: "@zeedara or profile URL", maxLength: 200 })}
            {field("tiktok", "TikTok", { placeholder: "@zeedara or profile URL", maxLength: 200 })}
            {field("facebook", "Facebook", { placeholder: "Page URL", maxLength: 200 })}
          </div>
        </div>
      </div>
    </SettingsCard>
  );
}

export default StoreDetailsTab;
