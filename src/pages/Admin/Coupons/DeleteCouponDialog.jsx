import { useEffect, useId, useState } from "react";
import { TriangleAlert, X } from "lucide-react";

// "Delete BLACKFR40?" confirm. Sits at z-[55] so it also works on top of the
// edit panel (SlideOver is z-50). Escape / scrim close unless deleting.
export function DeleteCouponDialog({ coupon, onClose, onConfirm }) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [busy, onClose]);

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message || "Couldn't delete this coupon.");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/30 sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="flex w-full flex-col rounded-t-[4px] bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)] sm:max-w-[520px] sm:rounded-[4px]"
      >
        <div className="flex items-start gap-3 border-b border-[#f0f1f3] px-[22px] py-7">
          <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[4px] bg-[#fef3f2] text-[#cf251f]">
            <TriangleAlert className="size-[21px]" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p id={titleId} className="truncate text-[14px] font-semibold leading-[1.4] text-black">
              Delete {coupon.code}?
            </p>
            <p className="pt-[3px] text-[12px] font-medium leading-[1.4] text-[#828a9b]">
              The code stops working immediately. Orders that already used it keep their discount.
            </p>
            {error && <p role="alert" className="text-[12px] font-medium text-[#cf251f]">{error}</p>}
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
        <div className="flex flex-col-reverse gap-2.5 rounded-b-[16px] bg-[#f0f1f3] px-[22px] py-4 sm:flex-row sm:justify-end">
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
            className="flex h-10 cursor-pointer items-center justify-center rounded-[2px] bg-[#cf251f] px-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#b42318] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {busy ? "Deleting…" : "Delete discount"}
          </button>
        </div>
      </div>
    </div>
  );
}
