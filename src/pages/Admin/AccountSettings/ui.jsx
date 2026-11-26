import { useEffect, useId, useRef } from "react";
import { Save, X } from "lucide-react";
import { outlineBtn, primaryBtn } from "./styles";

// Building blocks shared by the Account settings sections (Figma 4257:*):
// a rounded card with a titled header, labelled inputs, and the
// Discard / Save footer that dims until something changes.

export function Card({ children, className = "" }) {
  return (
    <section className={`flex w-full min-w-0 flex-col rounded-[12px] border border-[#eaecf0] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)] ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({ title, description, icon: Icon, iconTone = "green", action }) {
  const tones = { green: "bg-[#e7f5ee] text-[#0f9959]", gold: "bg-[#faf4eb] text-(--primary-color)" };
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-[#eaecf0] p-4">
      {Icon && (
        <span className={`flex size-[42px] shrink-0 items-center justify-center rounded-[4px] ${tones[iconTone]}`} aria-hidden="true">
          <Icon className="size-6" strokeWidth={1.5} />
        </span>
      )}
      <div className="min-w-0 flex-1 basis-[220px] leading-[1.4]">
        <h2 className="text-[14px] font-semibold text-black">{title}</h2>
        {description && <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Field({ label, required, hint, error, children, className = "" }) {
  const id = useId();
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="flex gap-2 text-[12px] leading-[1.4] font-semibold text-[#48505e]">
        {label}
        {required && <span className="text-[#cf251f]" aria-hidden="true">*</span>}
      </label>
      {children(id)}
      {error ? (
        <p role="alert" className="-mt-1 text-[12px] font-medium text-[#cf251f]">{error}</p>
      ) : (
        hint && <p className="-mt-1 text-[12px] font-medium text-[#9fa5b2]">{hint}</p>
      )}
    </div>
  );
}

// Footer: an optional status line, then Discard and the save button. Both
// stay dimmed (as in the design) until the form is dirty.
export function FormFooter({ dirty, busy, onDiscard, saveLabel = "Save changes", message, error }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-[10px] rounded-b-[10px] border-t border-[#eaecf0] px-4 py-[14px]">
      <p role={error ? "alert" : "status"} className={`mr-auto min-w-0 text-[12px] font-medium ${error ? "text-[#cf251f]" : "text-[#0f9959]"}`}>
        {error || message}
      </p>
      <button type="button" onClick={onDiscard} disabled={!dirty || busy} className={outlineBtn}>
        Discard
      </button>
      <button type="submit" disabled={!dirty || busy} className={primaryBtn}>
        <Save className="size-5" strokeWidth={1.75} />
        {busy ? "Saving…" : saveLabel}
      </button>
    </div>
  );
}

// 44 × 24 switch from the "My notifications" design.
export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${checked ? "bg-(--primary-color)" : "bg-[#dadde2]"}`}
    >
      <span
        className={`absolute top-0.5 size-5 rounded-full bg-white shadow-[0px_1px_3px_rgba(16,24,40,0.1),0px_1px_2px_rgba(16,24,40,0.06)] transition-[left] ${checked ? "left-[22px]" : "left-0.5"}`}
      />
    </button>
  );
}

// Centred modal (the 2FA setup and email-change dialogs).
export function Modal({ title, description, icon: Icon, onClose, children, footer, busy }) {
  const titleId = useId();
  const closeRef = useRef(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, busy]);

  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/30 sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()} className="flex max-h-[92vh] w-full max-w-[680px] flex-col overflow-hidden rounded-t-[4px] bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)] sm:rounded-[4px]">
        <div className="flex items-start gap-[14px] px-4 py-5 sm:px-6">
          {Icon && (
            <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[4px] bg-[#faf4eb] text-(--primary-color)" aria-hidden="true">
              <Icon className="size-[21px]" strokeWidth={1.75} />
            </span>
          )}
          <div className="min-w-0 flex-1 leading-[1.4]">
            <h2 id={titleId} className="text-[14px] font-semibold text-black">{title}</h2>
            {description && <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">{description}</p>}
          </div>
          <button ref={closeRef} type="button" onClick={onClose} disabled={busy} aria-label="Close" className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb]">
            <X className="size-5" strokeWidth={2} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-5 sm:px-6">{children}</div>
        <div className="flex justify-end gap-[10px] border-t border-[#f0f1f3] bg-[#fcfcfc] px-4 py-4 sm:px-[22px]">{footer}</div>
      </div>
    </div>
  );
}
