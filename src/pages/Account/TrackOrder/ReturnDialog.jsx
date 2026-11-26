import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { requestReturn } from "../../../api/returns";
import { formatAmount } from "../../../utils/formatCurrency";

const REASONS = [
  "Damaged on arrival",
  "Wrong item sent",
  "Not as described",
  "Item is faulty",
  "Other",
];

// "Request a return" for a delivered order: pick the items (and how many of
// each), say why, and send it for the store to review. The server re-checks
// ownership, the return window and the quantities.
function ReturnDialog({ order, deadline, accessToken, onClose, onDone }) {
  const titleId = useId();
  const closeRef = useRef(null);
  const returnable = order.items.filter((item) => item.id);
  // id -> quantity being returned (absent = not selected).
  const [chosen, setChosen] = useState(() =>
    returnable.length === 1 ? { [returnable[0].id]: returnable[0].quantity } : {},
  );
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [busy, onClose]);

  const toggle = (item) =>
    setChosen((previous) => {
      const next = { ...previous };
      if (next[item.id]) delete next[item.id];
      else next[item.id] = item.quantity;
      return next;
    });

  const items = Object.entries(chosen).map(([id, quantity]) => ({ order_item_id: id, quantity }));
  const needsDetails = reason === "Other";
  const canSubmit = items.length > 0 && reason && (!needsDetails || details.trim()) && !busy;

  const submit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError("");
    try {
      await requestReturn(
        { orderNumber: order.order_number, reason, details: details.trim(), items },
        accessToken,
      );
      onDone();
    } catch (err) {
      setError(err.message || "We couldn't send your return request. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onClick={() => !busy && onClose()}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={submit}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[560px] flex-col overflow-hidden bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)]"
      >
        <header className="flex items-start gap-3 border-b border-[#f0f1f3] px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[16px] font-semibold text-black">
              Request a return
            </h2>
            <p className="text-[13px] font-medium text-[#667085]">
              Order {order.order_number} · returns accepted until {deadline}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center text-[#48505e] hover:text-black disabled:cursor-wait"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex flex-col gap-5 overflow-y-auto px-5 py-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-semibold text-black">Which items?</legend>
            {returnable.map((item) => {
              const isChosen = Boolean(chosen[item.id]);
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 border p-3 ${
                    isChosen ? "border-(--primary-color) bg-[#fdfaf5]" : "border-[#eaecf0]"
                  }`}
                >
                  <input
                    type="checkbox"
                    id={`return-${item.id}`}
                    checked={isChosen}
                    onChange={() => toggle(item)}
                    className="size-4 cursor-pointer accent-(--primary-color)"
                  />
                  <label htmlFor={`return-${item.id}`} className="min-w-0 flex-1 cursor-pointer">
                    <span className="block truncate text-[14px] font-medium text-black">
                      {item.product_name}
                    </span>
                    <span className="block text-[12px] text-[#667085]">
                      {item.variant_name} · {formatAmount(item.unit_price_ngn)} each
                    </span>
                  </label>
                  {isChosen && item.quantity > 1 && (
                    <label className="flex items-center gap-2 text-[12px] text-[#48505e]">
                      Qty
                      <select
                        value={chosen[item.id]}
                        onChange={(event) =>
                          setChosen((previous) => ({ ...previous, [item.id]: Number(event.target.value) }))
                        }
                        className="h-8 border border-[#dadde2] bg-white px-2 text-[13px]"
                      >
                        {Array.from({ length: item.quantity }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              );
            })}
          </fieldset>

          <label className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-black">Reason</span>
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              className="h-11 border border-[#dadde2] bg-white px-3 text-[14px] focus:border-(--primary-color) focus:outline-none"
            >
              <option value="" disabled>
                Choose a reason
              </option>
              {REASONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-black">
              Tell us more {needsDetails ? "" : <span className="font-medium text-[#667085]">(optional)</span>}
            </span>
            <textarea
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              maxLength={2000}
              rows={4}
              required={needsDetails}
              placeholder="What's wrong with the item? Photos can be shared when we contact you."
              className="border border-[#dadde2] p-3 text-[14px] placeholder:text-[#9fa5b2] focus:border-(--primary-color) focus:outline-none"
            />
          </label>

          {error && (
            <p role="alert" className="text-[13px] font-medium text-[#cf251f]">
              {error}
            </p>
          )}
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-[#f0f1f3] bg-[#fcfcfc] px-5 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-10 cursor-pointer border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-[#48505e] hover:text-black disabled:cursor-wait"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="h-10 cursor-pointer bg-(--primary-color) px-5 text-[14px] font-semibold text-white hover:bg-[#a06e1c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send return request"}
          </button>
        </footer>
      </form>
    </div>
  );
}

export default ReturnDialog;
