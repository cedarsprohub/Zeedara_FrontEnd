import { useEffect, useId, useRef, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { initials } from "./data";

// Small pieces the Skincare Clinic views share.

// Square status tag from the design ("Confirmed", "Completed", …). Pass the
// colours from a tone ({ bg, border, text }).
export function Tag({ label, bg, border, text }) {
  return (
    <span
      className="inline-flex h-[25px] shrink-0 items-center whitespace-nowrap rounded-[4px] border px-[9px] text-[12px] font-semibold leading-[1.4]"
      style={{ backgroundColor: bg, borderColor: border, color: text }}
    >
      {label}
    </span>
  );
}

// Gold initials tile.
export function Avatar({ name }) {
  return (
    <span
      className="flex size-8 shrink-0 items-center justify-center rounded-[2px] text-[12px] font-bold text-white"
      style={{ backgroundImage: "linear-gradient(145deg, #cb9b4a 6%, #a66f17 94%)" }}
    >
      {initials(name)}
    </span>
  );
}

// Form styles shared by the Services and Therapists panels (same as the
// booking panel's update card).
export const fieldCls =
  "h-[47px] w-full border border-[#dadde2] bg-white px-[17px] text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:border-(--primary-color) focus:outline-none disabled:cursor-not-allowed disabled:bg-[#fcfcfc] disabled:text-[#9fa5b2]";
export const labelCls = "flex min-w-0 flex-1 flex-col gap-2 text-[12px] font-semibold leading-[1.4] text-[#48505e]";
export const outlineBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#dadde2] bg-white px-3 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black disabled:cursor-not-allowed disabled:opacity-60";
export const primaryBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-(--primary-color) px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";
export const cardCls = "min-w-0 rounded-[4px] border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]";

// On/off switch. `label` is read by screen readers.
export function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onChange(!checked);
      }}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        checked ? "bg-(--primary-color)" : "bg-[#dadde2]"
      }`}
    >
      <span className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-[18px]" : "translate-x-0.5"}`} />
    </button>
  );
}

// Destructive confirmation (archive / delete), styled like the booking
// panel's cancel dialog. `onConfirm` may throw; its message is shown.
export function ConfirmDialog({ title, body, confirmLabel, busyLabel, keepLabel = "Keep it", onClose, onConfirm }) {
  const titleId = useId();
  const keepRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Latest onClose without re-running the focus effect on every render.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    keepRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/30 sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()} className="w-full max-w-[520px] overflow-hidden rounded-t-[4px] bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)] sm:rounded-[4px]">
        <div className="flex items-start gap-3 border-b border-[#f0f1f3] px-[22px] py-7">
          <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[4px] bg-[#fef3f2] text-[#cf251f]">
            <TriangleAlert className="size-[21px]" strokeWidth={2} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p id={titleId} className="text-[14px] font-semibold text-black">{title}</p>
            <p className="text-[12px] font-medium text-[#828a9b]">{body}</p>
            {error && <p role="alert" className="bg-[#fae9e9] px-3 py-2 text-[12px] font-medium text-[#cf251f]">{error}</p>}
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2.5 bg-[#f0f1f3] px-[22px] py-4 sm:flex-row sm:justify-end">
          <button ref={keepRef} type="button" onClick={onClose} disabled={busy} className={outlineBtn}>{keepLabel}</button>
          <button type="button" onClick={confirm} disabled={busy} className="flex h-10 cursor-pointer items-center justify-center rounded-[2px] bg-[#cf251f] px-3 text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// Panel header + footer chrome shared by the service and therapist panels.
export function PanelMessage({ message }) {
  if (!message.text) return null;
  return (
    <p role={message.isError ? "alert" : "status"} className={`px-4 py-3 text-[13px] font-medium ${message.isError ? "bg-[#fae9e9] text-[#cf251f]" : "bg-[#eefeec] text-[#0f9959]"}`}>
      {message.text}
    </p>
  );
}
