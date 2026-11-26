import { ChevronDown, Info, Loader2, Save } from "lucide-react";

// Building blocks shared by every Settings tab: the white card with its
// header and Discard / Save footer, the uppercase group label, labelled
// inputs and selects, and the switch rows.

export const inputCls =
  "h-[47px] w-full min-w-0 border border-[#dadde2] bg-white px-[17px] text-[14px] font-medium text-black outline-none transition-colors placeholder:text-[#9fa5b2] hover:border-[#9fa5b2] focus:border-(--primary-color) disabled:cursor-not-allowed disabled:bg-[#f9fafb] disabled:text-[#667085]";

export function SettingsCard({ title, description, children, footer, className = "" }) {
  return (
    <section
      className={`flex min-w-0 flex-col rounded-[12px] border border-[#eaecf0] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)] ${className}`}
    >
      <header className="border-b border-[#eaecf0] px-[18px] py-4">
        <h2 className="text-[14px] font-semibold leading-[1.4] text-black">{title}</h2>
        {description && (
          <p className="pt-[3px] text-[12px] font-medium leading-[1.4] text-[#828a9b]">{description}</p>
        )}
      </header>
      {children}
      {footer}
    </section>
  );
}

// Discard + Save changes. Both stay dimmed until there's something to save,
// as in the design.
export function SaveBar({ dirty, saving, onDiscard, onSave, message, error }) {
  return (
    <div className="flex flex-wrap items-center gap-[10px] rounded-b-[10px] border-t border-[#eaecf0] bg-white px-[18px] py-4">
      <p
        role={error ? "alert" : "status"}
        className={`min-w-0 flex-1 text-[12px] font-medium leading-[1.4] ${error ? "text-[#cf251f]" : "text-[#667085]"}`}
      >
        {error || message}
      </p>
      <div className={`flex items-center gap-[10px] transition-opacity ${dirty || saving ? "" : "opacity-40"}`}>
        <button
          type="button"
          onClick={onDiscard}
          disabled={!dirty || saving}
          className="flex h-10 cursor-pointer items-center rounded-[2px] border border-[#dadde2] bg-white px-3 text-[14px] font-semibold text-[#48505e] transition-colors enabled:hover:border-[#9fa5b2] disabled:cursor-default"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={!dirty || saving}
          className="flex h-10 cursor-pointer items-center gap-2 rounded-[2px] bg-(--primary-color) px-3 text-[14px] font-semibold text-white transition-opacity enabled:hover:opacity-90 disabled:cursor-default"
        >
          {saving ? (
            <Loader2 className="size-5 animate-spin" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Save className="size-5" strokeWidth={1.75} aria-hidden="true" />
          )}
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

export function GroupLabel({ children }) {
  return (
    <div className="border-b border-[#eaecf0] py-1">
      <p className="text-[12px] font-bold uppercase leading-[1.4] text-[#9fa5b2]">{children}</p>
    </div>
  );
}

// Label above, optional hint (or field error) below.
export function Field({ label, required, hint, error, htmlFor, children, className = "" }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <label htmlFor={htmlFor} className="flex gap-2 pb-1 text-[12px] font-semibold leading-[1.4] text-[#48505e]">
        {label}
        {required && <span className="text-[#cf251f]" aria-hidden="true">*</span>}
      </label>
      {children}
      {(error || hint) && (
        <p className={`text-[12px] font-medium leading-[1.4] ${error ? "text-[#cf251f]" : "text-[#9fa5b2]"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

// A native <select> dressed like the design's dropdown inputs. `leading` is
// an optional node shown before the value (a flag).
export function SelectInput({ id, value, onChange, options, leading, disabled }) {
  return (
    <div className="relative">
      {leading && (
        <span className="pointer-events-none absolute left-[17px] top-1/2 -translate-y-1/2 text-[16px] leading-none">
          {leading}
        </span>
      )}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className={`${inputCls} cursor-pointer appearance-none pr-11 ${leading ? "pl-11" : ""}`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-[15px] top-1/2 size-[19px] -translate-y-1/2 text-[#667085]"
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`flex h-[22px] w-[38px] shrink-0 cursor-pointer items-center rounded-full border p-[2px] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "border-(--primary-color) bg-(--primary-color)" : "border-[#eaecf0] bg-[#f0f1f3]"
      }`}
    >
      <span
        className={`size-4 rounded-full bg-white shadow-[0px_1px_2px_rgba(16,24,40,0.2)] transition-transform ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}

// Title + description on the left, switch on the right; rows are divided
// by a hairline as in the design.
export function ToggleRow({ title, description, checked, onChange, divider = true }) {
  return (
    <div className={`flex items-center justify-between gap-4 py-3 ${divider ? "border-b border-[#eaecf0] last:border-b-0" : ""}`}>
      <div className="min-w-0">
        <p className="text-[12px] font-bold leading-[1.4] text-[#262626]">{title}</p>
        {description && (
          <p className="text-[12px] font-medium leading-[1.4] text-[#828a9b]">{description}</p>
        )}
      </div>
      <Switch checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

// Amber call-out used for test mode and 2FA notices.
export function Notice({ title, children }) {
  return (
    <div className="flex items-start gap-3 rounded-[4px] border border-[#efe0c8] bg-[#fff9f0] px-[15px] py-3">
      <Info className="mt-0.5 size-4 shrink-0 text-(--primary-color)" strokeWidth={1.75} aria-hidden="true" />
      <div className="min-w-0 text-[12px] font-medium leading-[1.5] text-(--primary-color)">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

export function LoadingCard() {
  return (
    <div className="flex min-h-[240px] items-center justify-center rounded-[12px] border border-[#eaecf0] bg-white">
      <Loader2 className="size-6 animate-spin text-[#9fa5b2]" strokeWidth={1.75} aria-label="Loading settings" />
    </div>
  );
}
