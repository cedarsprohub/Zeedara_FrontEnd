import { useEffect, useId, useState } from "react";
import { TriangleAlert, X } from "lucide-react";

// Centred confirm prompt (deactivate / reactivate a member). Locks page
// scroll; Escape and the scrim close it unless the request is in flight.
// `onConfirm` returns a promise; a rejection is shown inside the dialog.
function ConfirmDialog({ title, body, confirmLabel, tone = "danger", onConfirm, onClose }) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center sm:p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="flex w-full flex-col rounded-t-[4px] bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)] sm:max-w-[480px] sm:rounded-[4px]"
      >
        <div className="flex items-start gap-3 px-[22px] pt-5 pb-4">
          {tone === "danger" && (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fef3f2]">
              <TriangleAlert className="size-5 text-[#cf251f]" strokeWidth={2} />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 id={titleId} className="text-[16px] font-bold text-[#262626]">
              {title}
            </h2>
            <p className="text-[13px] font-medium text-[#667085]">{body}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] transition-colors hover:bg-[#f9fafb] hover:text-black disabled:cursor-not-allowed"
          >
            <X className="size-5" strokeWidth={2} />
          </button>
        </div>
        {error && (
          <p role="alert" className="mx-[22px] mb-4 bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2.5 bg-[#f0f1f3] px-[22px] py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex h-10 cursor-pointer items-center justify-center rounded-[2px] border border-[#dadde2] bg-white px-3 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            className={`flex h-10 cursor-pointer items-center justify-center rounded-[2px] px-3 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 ${
              tone === "danger" ? "bg-[#cf251f]" : "bg-(--primary-color)"
            }`}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
