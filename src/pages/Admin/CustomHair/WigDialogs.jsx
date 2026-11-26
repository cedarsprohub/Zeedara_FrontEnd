import { useId, useState } from "react";
import { FileText, Save, Send, UserRound } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { toAmount } from "../../../utils/formatCurrency";
import { buildAdminWigQuote, updateAdminWigRequest } from "../../../api/admin/customWig";
import { BUDGETS_LONG, QUOTE_LINES, money, specLine, toInput } from "./data";
import {
  BudgetCallout,
  Dialog,
  DialogHeader,
  ErrorNote,
  MoneyInput,
  PercentInput,
  dialogFooterCls,
  labelCls,
  outlineBtn,
  primaryBtn,
} from "./ui";

// Starting values: the saved draft if there is one, else empty lines.
function initialQuote(request) {
  const saved = request.quote_breakdown;
  const lines = Object.fromEntries(QUOTE_LINES.map(({ key }) => [key, toInput(saved?.lines?.[key])]));
  return {
    lines,
    margin: saved ? toInput(saved.margin_pct) : "",
    deposit: toInput(saved?.deposit_ngn ?? request.quote_deposit_ngn),
    note: saved?.note ?? request.quote_note ?? "",
  };
}

// "Build a quote": six cost lines, a margin on top, an optional deposit and a
// note. Totals are previewed here; the server recomputes them on save.
export function BuildWigQuoteDialog({ request, onClose, onSaved }) {
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const [form, setForm] = useState(() => initialQuote(request));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const subtotal = QUOTE_LINES.reduce((sum, { key }) => sum + toAmount(form.lines[key]), 0);
  const total = Math.round(subtotal * (1 + toAmount(form.margin) / 100) * 100) / 100;
  const deposit = form.deposit === "" ? null : toAmount(form.deposit);

  const setLine = (key) => (value) => setForm((f) => ({ ...f, lines: { ...f.lines, [key]: value } }));

  const save = async (send) => {
    setError("");
    if (send && total <= 0) return setError("Add at least one cost before sending the quote.");
    if (deposit !== null && deposit > total) return setError("The deposit can't be more than the quote total.");
    setBusy(send ? "send" : "draft");
    try {
      const updated = await buildAdminWigQuote(
        request.id,
        {
          lines: Object.fromEntries(QUOTE_LINES.map(({ key }) => [key, form.lines[key] || "0"])),
          margin_pct: form.margin || "0",
          deposit_ngn: form.deposit === "" ? null : form.deposit,
          note: form.note.trim() || null,
          send,
        },
        accessToken,
      );
      onSaved(updated, send);
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };

  const spec = specLine(request);
  return (
    <Dialog titleId={titleId} busy={Boolean(busy)} onClose={onClose}>
      <DialogHeader
        titleId={titleId}
        icon={FileText}
        title="Build a quote"
        subtitle={`${request.request_number} · ${request.full_name}`}
        onClose={onClose}
        busy={Boolean(busy)}
      />
      <div className="flex flex-col gap-5 px-5 pb-5">
        <BudgetCallout
          title={`Customer budget: ${BUDGETS_LONG[request.budget_range] ?? request.budget_range}`}
          detail={spec || (request.minimum_spend_ngn ? `Minimum spend ${money(request.minimum_spend_ngn)}` : null)}
        />
        <div className="grid gap-x-3 gap-y-4 sm:grid-cols-3">
          {QUOTE_LINES.map(({ key, label, hint }) => (
            <div key={key} className="min-w-0">
              <label htmlFor={`${titleId}-${key}`} className={labelCls}>{label}</label>
              <MoneyInput id={`${titleId}-${key}`} value={form.lines[key]} onChange={setLine(key)} />
              {hint && <p className="mt-1 text-[11px] font-medium text-[#828a9b]">{hint}</p>}
            </div>
          ))}
        </div>
        <hr className="border-[#f0f1f3]" />
        <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${titleId}-margin`} className={labelCls}>Margin</label>
            <PercentInput id={`${titleId}-margin`} value={form.margin} onChange={(margin) => setForm((f) => ({ ...f, margin }))} />
          </div>
          <div>
            <label htmlFor={`${titleId}-deposit`} className={labelCls}>Deposit required</label>
            <MoneyInput id={`${titleId}-deposit`} value={form.deposit} onChange={(value) => setForm((f) => ({ ...f, deposit: value }))} />
            <p className="mt-1 text-[11px] font-medium text-[#828a9b]">Leave blank to take full payment at checkout</p>
          </div>
        </div>
        <div>
          <label htmlFor={`${titleId}-note`} className={labelCls}>Note to customer</label>
          <textarea
            id={`${titleId}-note`}
            rows={4}
            maxLength={2000}
            value={form.note}
            onChange={(event) => setForm((f) => ({ ...f, note: event.target.value }))}
            placeholder="What is included, the production timeline, and how to pay the deposit."
            className="w-full resize-y border border-[#dadde2] px-[13px] py-3 text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:border-(--primary-color) focus:outline-none"
          />
        </div>
        <dl className="grid grid-cols-2 gap-y-2 rounded-[4px] border border-[#f0f1f3] bg-[#fcfcfc] px-4 py-3 text-[12px] sm:grid-cols-4">
          <dt className="font-medium text-[#667085]">Costs</dt>
          <dd className="font-semibold text-black">{money(subtotal)}</dd>
          <dt className="font-medium text-[#667085]">Quote total</dt>
          <dd className="font-semibold text-(--primary-color)">{money(total)}</dd>
        </dl>
        <ErrorNote message={error} />
      </div>
      <footer className={dialogFooterCls}>
        <button type="button" onClick={onClose} disabled={Boolean(busy)} className={outlineBtn}>Cancel</button>
        <button type="button" onClick={() => save(false)} disabled={Boolean(busy)} className={outlineBtn}>
          <Save className="size-4" strokeWidth={1.75} /> {busy === "draft" ? "Saving…" : "Save as draft"}
        </button>
        <button type="button" onClick={() => save(true)} disabled={Boolean(busy)} className={primaryBtn}>
          <Send className="size-4" strokeWidth={1.75} /> {busy === "send" ? "Sending…" : "Send quote"}
        </button>
      </footer>
    </Dialog>
  );
}

// "Assign to…" from the row menu.
export function AssignDialog({ request, staff, onClose, onSaved }) {
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const [choice, setChoice] = useState(request.assigned_to?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      onSaved(await updateAdminWigRequest(request.id, { assigned_to_id: choice || null }, accessToken));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Dialog titleId={titleId} busy={busy} onClose={onClose} maxWidth={440}>
      <DialogHeader titleId={titleId} icon={UserRound} title="Assign request" subtitle={`${request.request_number} · ${request.full_name}`} onClose={onClose} busy={busy} />
      <div className="flex flex-col gap-2 px-5 pb-5">
        {[{ id: "", name: "Unassigned", email: "" }, ...staff].map((person) => (
          <label key={person.id || "none"} className={`flex cursor-pointer items-center gap-3 rounded-[4px] border px-3 py-2.5 ${choice === person.id ? "border-(--primary-color) bg-[#faf4eb]" : "border-[#f0f1f3] hover:border-[#dadde2]"}`}>
            <input type="radio" name={titleId} checked={choice === person.id} onChange={() => setChoice(person.id)} className="accent-(--primary-color)" />
            <span className="min-w-0 text-[13px] leading-[1.4]">
              <span className="block font-semibold text-black">{person.name}</span>
              {person.email && <span className="block truncate font-medium text-[#828a9b]">{person.email}</span>}
            </span>
          </label>
        ))}
        <ErrorNote message={error} />
      </div>
      <footer className={dialogFooterCls}>
        <button type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Cancel</button>
        <button type="button" onClick={save} disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Assign"}</button>
      </footer>
    </Dialog>
  );
}
