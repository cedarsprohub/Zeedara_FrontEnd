import { useEffect, useId, useRef, useState } from "react";
import { Globe, Save, Trash2, Truck, X } from "lucide-react";
import { toAmount } from "../../../utils/formatCurrency";
import { ErrorNote, Modal, Toggle, hintCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from "./ui";

function Required() {
  return <span className="text-[12px] text-[#cf251f]" aria-hidden="true">*</span>;
}

// Runs `action`; on failure shows its message and re-enables the form.
function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message || "Couldn't save. Please try again.");
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}

// "Add a shipping zone" / "Edit zone": name, regions (type + Enter), active.
export function ZoneDialog({ zone, onClose, onSave }) {
  const titleId = useId();
  const nameRef = useRef(null);
  const [name, setName] = useState(zone?.name ?? "");
  const [regions, setRegions] = useState(zone?.regions ?? []);
  const [draft, setDraft] = useState("");
  const [isActive, setIsActive] = useState(zone?.is_active ?? true);
  const { busy, error, setError, run } = useSubmit();

  useEffect(() => nameRef.current?.focus(), []);

  const addRegions = (text) => {
    const incoming = text.split(",").map((part) => part.trim()).filter(Boolean);
    if (!incoming.length) return;
    setRegions((previous) => {
      const seen = new Set(previous.map((region) => region.toLowerCase()));
      const next = [...previous];
      incoming.forEach((region) => {
        if (!seen.has(region.toLowerCase())) {
          seen.add(region.toLowerCase());
          next.push(region);
        }
      });
      return next;
    });
    setDraft("");
  };

  const onRegionKey = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addRegions(draft);
    } else if (event.key === "Backspace" && !draft && regions.length) {
      setRegions((previous) => previous.slice(0, -1));
    }
  };

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Give the zone a name.");
      return;
    }
    // A region typed but not yet committed with Enter still counts.
    const pending = draft.split(",").map((part) => part.trim()).filter(Boolean);
    const allRegions = [...regions, ...pending.filter((r) => !regions.some((x) => x.toLowerCase() === r.toLowerCase()))];
    run(() => onSave({ name: name.trim(), regions: allRegions, is_active: isActive }));
  };

  return (
    <Modal
      titleId={titleId}
      icon={Globe}
      title={zone ? "Edit shipping zone" : "Add a shipping zone"}
      subtitle="Group regions that share delivery rates"
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={secondaryBtnCls}>Cancel</button>
          <button type="submit" form={`${titleId}-form`} disabled={busy} className={primaryBtnCls}>
            <Save className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {busy ? "Saving…" : zone ? "Save zone" : "Add zone"}
          </button>
        </>
      }
    >
      <form id={`${titleId}-form`} onSubmit={submit} noValidate className="flex flex-col gap-4">
        <ErrorNote message={error} />
        <label className="flex flex-col gap-2">
          <span className="flex gap-2"><span className={labelCls}>Zone name</span><Required /></span>
          <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} disabled={busy} maxLength={120} placeholder="e.g. Nigeria — Nationwide" className={inputCls} />
        </label>
        <div className="flex flex-col gap-1">
          <label className="flex flex-col gap-2">
            <span className={labelCls}>Regions covered</span>
            <div className="flex min-h-[46px] flex-wrap items-center gap-2 border border-[#dadde2] px-[13px] py-2 focus-within:border-(--primary-color)">
              {regions.map((region) => (
                <span key={region} className="inline-flex items-center gap-1 rounded-[2px] bg-[#faf4eb] py-0.5 pr-1 pl-2 text-[12px] font-semibold text-[#865c18]">
                  {region}
                  <button
                    type="button"
                    onClick={() => setRegions((previous) => previous.filter((r) => r !== region))}
                    disabled={busy}
                    aria-label={`Remove ${region}`}
                    className="flex size-4 cursor-pointer items-center justify-center rounded-[2px] hover:bg-[#f0e2c8]"
                  >
                    <X className="size-3" strokeWidth={2.5} />
                  </button>
                </span>
              ))}
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onRegionKey}
                onBlur={() => addRegions(draft)}
                disabled={busy}
                placeholder={regions.length ? "" : "e.g. Lagos, Rivers, All other states"}
                className="h-7 min-w-[140px] flex-1 bg-transparent px-1 text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
              />
            </div>
          </label>
          <p className={hintCls}>Type a state, province or country and press Enter</p>
        </div>
        <div className="flex items-center gap-3 py-2.5">
          <Toggle checked={isActive} onChange={setIsActive} disabled={busy} label="Zone is active" />
          <span className="text-[14px] font-semibold text-black">Zone is active and accepts orders</span>
        </div>
      </form>
    </Modal>
  );
}

function MoneyField({ label, value, onChange, hint, disabled }) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="flex flex-col gap-2">
        <span className={labelCls}>{label}</span>
        <span className="flex h-[46px] items-stretch border border-[#dadde2] focus-within:border-(--primary-color)">
          <span className="flex w-[46px] shrink-0 items-center justify-center border-r border-[#dadde2] bg-[#fcfcfc] text-[14px] font-bold text-[#828a9b]">₦</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className="min-w-0 flex-1 bg-transparent px-3 text-[14px] font-medium text-black focus:outline-none disabled:bg-[#f9fafb]"
          />
        </span>
      </span>
      <span className={hintCls}>{hint}</span>
    </label>
  );
}

const moneyInput = (value) => (value === null || value === undefined ? "0" : String(toAmount(value)));

// "Add a delivery rate" / "Edit delivery rate" for one zone.
export function RateDialog({ zone, rate, onClose, onSave }) {
  const titleId = useId();
  const nameRef = useRef(null);
  const [form, setForm] = useState({
    name: rate?.name ?? "",
    fee: rate ? moneyInput(rate.fee_ngn) : "",
    freeOver: rate ? moneyInput(rate.free_over_ngn) : "0",
    eta: rate?.estimated_delivery ?? "",
    isActive: rate?.is_active ?? true,
  });
  const { busy, error, setError, run } = useSubmit();
  const set = (key) => (value) => setForm((previous) => ({ ...previous, [key]: value }));

  useEffect(() => nameRef.current?.focus(), []);

  const submit = (event) => {
    event.preventDefault();
    const fee = Number(form.fee || 0);
    const freeOver = Number(form.freeOver || 0);
    if (!form.name.trim()) return setError("Give the delivery option a name.");
    if (!Number.isFinite(fee) || fee < 0) return setError("Enter a delivery fee of 0 or more.");
    if (!Number.isFinite(freeOver) || freeOver < 0) return setError("Enter a free-over amount of 0 or more.");
    run(() =>
      onSave({
        name: form.name.trim(),
        fee_ngn: fee.toFixed(2),
        free_over_ngn: freeOver.toFixed(2),
        estimated_delivery: form.eta.trim() || null,
        is_active: form.isActive,
      }),
    );
  };

  return (
    <Modal
      titleId={titleId}
      icon={Truck}
      title={rate ? "Edit delivery rate" : "Add a delivery rate"}
      subtitle={zone.name}
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={secondaryBtnCls}>Cancel</button>
          <button type="submit" form={`${titleId}-form`} disabled={busy} className={primaryBtnCls}>
            <Save className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {busy ? "Saving…" : rate ? "Save rate" : "Add rate"}
          </button>
        </>
      }
    >
      <form id={`${titleId}-form`} onSubmit={submit} noValidate className="flex flex-col gap-4">
        <ErrorNote message={error} />
        <label className="flex flex-col gap-2">
          <span className="flex gap-2"><span className={labelCls}>Option name</span><Required /></span>
          <input ref={nameRef} value={form.name} onChange={(e) => set("name")(e.target.value)} disabled={busy} maxLength={120} placeholder="e.g. GIG Logistics Standard" className={inputCls} />
        </label>
        <div className="flex flex-col gap-4 sm:flex-row">
          <MoneyField label="Delivery fee" value={form.fee} onChange={set("fee")} disabled={busy} hint="Set to 0 for a free option" />
          <MoneyField label="Free over" value={form.freeOver} onChange={set("freeOver")} disabled={busy} hint="Waive the fee above this basket value — 0 to disable" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="flex flex-col gap-2">
            <span className={labelCls}>Estimated delivery time</span>
            <input value={form.eta} onChange={(e) => set("eta")(e.target.value)} disabled={busy} maxLength={60} placeholder="e.g. 2–4 days" className={inputCls} />
          </label>
          <p className={hintCls}>Shown to shoppers at checkout, e.g. “Same day” or “2–4 days”</p>
        </div>
        <div className="flex items-center gap-3 py-2.5">
          <Toggle checked={form.isActive} onChange={set("isActive")} disabled={busy} label="Rate is active" />
          <span className="text-[14px] font-semibold text-black">Rate is active and offered at checkout</span>
        </div>
      </form>
    </Modal>
  );
}

// Delete confirmation for a zone or a rate.
export function ConfirmDeleteDialog({ title, message, confirmLabel, onClose, onConfirm }) {
  const titleId = useId();
  const { busy, error, run } = useSubmit();
  return (
    <Modal
      titleId={titleId}
      icon={Trash2}
      title={title}
      busy={busy}
      onClose={onClose}
      width={520}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className={secondaryBtnCls}>Cancel</button>
          <button
            type="button"
            onClick={() => run(onConfirm)}
            disabled={busy}
            className="flex h-10 cursor-pointer items-center justify-center rounded-[2px] bg-[#cf251f] px-3 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Deleting…" : confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <ErrorNote message={error} />
        <p className="text-[14px] font-medium leading-[1.5] text-[#48505e]">{message}</p>
      </div>
    </Modal>
  );
}
