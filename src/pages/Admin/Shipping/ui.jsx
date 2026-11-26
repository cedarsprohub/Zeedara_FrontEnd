import { useEffect } from "react";
import { X } from "lucide-react";

// Pieces the Shipping dialogs share: the centred modal from the design (icon
// tile, title + subtitle, close), the on/off switch, and the field styles.

export const inputCls =
  "h-[46px] w-full border border-[#dadde2] px-[17px] text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:border-(--primary-color) focus:outline-none disabled:bg-[#f9fafb]";
export const labelCls = "text-[12px] font-semibold leading-[1.4] text-[#48505e]";
export const hintCls = "text-[12px] font-medium leading-[1.4] text-[#9fa5b2]";
export const secondaryBtnCls =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#dadde2] bg-white px-3 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black disabled:cursor-not-allowed disabled:opacity-60";
export const primaryBtnCls =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-(--primary-color) px-3 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";

// Scrim + panel: locks page scroll, Escape and the scrim close it unless a
// request is in flight.
export function Modal({ titleId, icon: Icon, title, subtitle, busy, onClose, children, footer, width = 992 }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [busy, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        style={{ maxWidth: width }}
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[4px] bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)] sm:rounded-[4px]"
      >
        <div className="flex shrink-0 items-start gap-[14px] px-4 py-5 sm:px-6">
          {Icon && (
            <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[4px] bg-[#faf4eb] text-(--primary-color)">
              <Icon className="size-[22px]" strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1 leading-[1.4]">
            <p id={titleId} className="text-[14px] font-semibold text-black">{title}</p>
            {subtitle && <p className="truncate pt-[3px] text-[12px] font-medium text-[#828a9b]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#667085] transition-colors hover:bg-[#f9fafb] hover:text-black disabled:cursor-not-allowed"
          >
            <X className="size-5" strokeWidth={2} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-[#f0f1f3] bg-[#fcfcfc] px-4 py-4 sm:flex-row sm:justify-end sm:px-[22px]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// 44×24 switch, primary when on.
export function Toggle({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        checked ? "bg-(--primary-color)" : "bg-[#dadde2]"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-[0px_1px_3px_rgba(16,24,40,0.1),0px_1px_2px_rgba(16,24,40,0.06)] transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

// Small rounded tag ("Active", "Free", "Disabled").
export function Tag({ children, tone = "green" }) {
  const tones = {
    green: "border-[#c5e7d7] bg-[#eefeec] text-[#0f9959]",
    grey: "border-[#dadde2] bg-[#f9fafb] text-[#667085]",
  };
  return (
    <span className={`inline-flex shrink-0 items-center rounded-lg border px-[7px] py-0.5 text-[10px] font-semibold leading-[1.4] ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function ErrorNote({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">
      {message}
    </p>
  );
}
