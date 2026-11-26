import { useEffect, useId, useState } from "react";
import { FileText, Save, Send, X } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { toAmount } from "../../../utils/formatCurrency";
import { listAdminCustomers } from "../../../api/admin/customers";
import { buildQuoteEnquiryQuote, createQuoteEnquiry } from "../../../api/admin/quoteEnquiries";
import { ENQUIRY_TYPES, VALIDITY_OPTIONS, VAT_RATE, dayLabel, money, toInput } from "./data";
import {
  BudgetCallout,
  Dialog,
  DialogHeader,
  ErrorNote,
  MoneyInput,
  PercentInput,
  dialogFooterCls,
  inputCls,
  labelCls,
  outlineBtn,
  primaryBtn,
} from "./ui";

const Required = () => <span className="text-[#cf251f]"> *</span>;

// Type-and-Enter tag input for "Products of interest".
function TagInput({ id, tags, onChange }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const tag = draft.trim();
    if (tag && !tags.some((t) => t.toLowerCase() === tag.toLowerCase())) onChange([...tags, tag]);
    setDraft("");
  };
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 border border-[#dadde2] bg-white px-2 py-1.5 focus-within:border-(--primary-color)">
      {tags.map((tag) => (
        <span key={tag} className="flex items-center gap-1 rounded-[2px] border border-[#fedf89] bg-[#fffaeb] px-2 py-0.5 text-[11px] font-semibold text-[#b54708]">
          {tag}
          <button type="button" onClick={() => onChange(tags.filter((t) => t !== tag))} aria-label={`Remove ${tag}`} className="cursor-pointer">
            <X className="size-3" strokeWidth={2.5} />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            add();
          } else if (event.key === "Backspace" && !draft && tags.length) {
            onChange(tags.slice(0, -1));
          }
        }}
        onBlur={add}
        placeholder={tags.length ? "" : "e.g. Bare Lace 13x6 Wig"}
        className="min-w-[120px] flex-1 bg-transparent px-1 text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
      />
    </div>
  );
}

// Searches registered customers for the "Existing customer" picker.
function useCustomerSearch(query) {
  const { accessToken } = useAdminAuth();
  const [result, setResult] = useState({ query: "", rows: [] });
  const term = query.trim();
  useEffect(() => {
    if (!accessToken || term.length < 2) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      listAdminCustomers({ q: term, limit: 8 }, accessToken)
        .then((data) => active && setResult({ query: term, rows: data.items ?? [] }))
        .catch(() => active && setResult({ query: term, rows: [] }));
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term, accessToken]);
  return term.length < 2 ? [] : result.query === term ? result.rows : [];
}

const customerName = (c) => [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email;

const EMPTY_ENQUIRY = {
  customer: null,
  contact_name: "",
  company: "",
  email: "",
  phone: "",
  enquiry_type: "wholesale_bulk",
  currency: "NGN",
  budget_amount: "",
  products_of_interest: [],
  quantity_min: "",
  quantity_max: "",
  needed_by: "",
  message: "",
};

// "Log an enquiry": a wholesale or partnership enquiry taken by phone or DM.
export function LogEnquiryDialog({ onClose, onCreated }) {
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const [form, setForm] = useState(EMPTY_ENQUIRY);
  const [customerQuery, setCustomerQuery] = useState("");
  const matches = useCustomerSearch(form.customer ? "" : customerQuery);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const onInput = (key) => (event) => set(key)(event.target.value);

  const pickCustomer = (customer) => {
    setForm((f) => ({
      ...f,
      customer,
      contact_name: customerName(customer),
      email: customer.email,
      phone: customer.phone_number || f.phone,
    }));
    setCustomerQuery("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.contact_name.trim()) return setError("Contact name is required.");
    if (!form.email.trim()) return setError("Email is required.");
    if (!form.message.trim()) return setError("Add the customer's message.");
    setBusy(true);
    try {
      const created = await createQuoteEnquiry(
        {
          customer_id: form.customer?.id ?? null,
          contact_name: form.contact_name.trim(),
          company: form.company.trim() || null,
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          enquiry_type: form.enquiry_type,
          currency: form.currency,
          budget_amount: form.budget_amount || null,
          products_of_interest: form.products_of_interest,
          quantity_min: form.quantity_min === "" ? null : Number(form.quantity_min),
          quantity_max: form.quantity_max === "" ? null : Number(form.quantity_max),
          needed_by: form.needed_by || null,
          message: form.message.trim(),
        },
        accessToken,
      );
      onCreated(created);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const symbol = form.currency === "USD" ? "$" : "₦";
  return (
    <Dialog titleId={titleId} busy={busy} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col">
        <DialogHeader titleId={titleId} title="Log an enquiry" subtitle="Record a wholesale or partnership enquiry taken by phone or DM." onClose={onClose} busy={busy} />
        <div className="grid gap-x-3 gap-y-4 px-5 pb-5 sm:grid-cols-2">
          <div className="relative sm:col-span-2">
            <label htmlFor={`${titleId}-customer`} className={labelCls}>Existing customer</label>
            {form.customer ? (
              <div className="flex h-10 items-center justify-between gap-2 border border-[#dadde2] px-[13px] text-[14px] font-medium">
                <span className="truncate">{customerName(form.customer)} · <span className="text-[#828a9b]">{form.customer.email}</span></span>
                <button type="button" onClick={() => setForm((f) => ({ ...f, customer: null }))} className="cursor-pointer text-[12px] font-semibold text-(--primary-color) hover:underline">Change</button>
              </div>
            ) : (
              <>
                <input
                  id={`${titleId}-customer`}
                  value={customerQuery}
                  onChange={(event) => setCustomerQuery(event.target.value)}
                  placeholder="New contact — enter details below, or search customers by name or email"
                  autoComplete="off"
                  className={inputCls}
                />
                {matches.length > 0 && (
                  <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-60 overflow-y-auto rounded-[4px] border border-[#f0f1f3] bg-white py-1 shadow-[0px_12px_24px_rgba(16,24,40,0.12)]">
                    {matches.map((customer) => (
                      <li key={customer.id}>
                        <button type="button" onClick={() => pickCustomer(customer)} className="w-full cursor-pointer px-3 py-2 text-left text-[13px] hover:bg-[#fcfcfc]">
                          <span className="font-semibold text-black">{customerName(customer)}</span>{" "}
                          <span className="font-medium text-[#828a9b]">{customer.email}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
          <div>
            <label htmlFor={`${titleId}-name`} className={labelCls}>Contact name<Required /></label>
            <input id={`${titleId}-name`} value={form.contact_name} onChange={onInput("contact_name")} maxLength={200} className={inputCls} />
          </div>
          <div>
            <label htmlFor={`${titleId}-company`} className={labelCls}>Company</label>
            <input id={`${titleId}-company`} value={form.company} onChange={onInput("company")} maxLength={200} placeholder="Leave blank for individuals" className={inputCls} />
          </div>
          <div>
            <label htmlFor={`${titleId}-email`} className={labelCls}>Email<Required /></label>
            <input id={`${titleId}-email`} type="email" value={form.email} onChange={onInput("email")} className={inputCls} />
          </div>
          <div>
            <label htmlFor={`${titleId}-phone`} className={labelCls}>Phone number</label>
            <input id={`${titleId}-phone`} type="tel" value={form.phone} onChange={onInput("phone")} maxLength={32} className={inputCls} />
          </div>
          <div>
            <label htmlFor={`${titleId}-type`} className={labelCls}>Enquiry type</label>
            <select id={`${titleId}-type`} value={form.enquiry_type} onChange={onInput("enquiry_type")} className={`${inputCls} cursor-pointer`}>
              {ENQUIRY_TYPES.map((type) => (
                <option key={type.key} value={type.key}>{type.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${titleId}-currency`} className={labelCls}>Currency</label>
            <select id={`${titleId}-currency`} value={form.currency} onChange={onInput("currency")} className={`${inputCls} cursor-pointer`}>
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <div>
            <label htmlFor={`${titleId}-budget`} className={labelCls}>Stated budget</label>
            <MoneyInput id={`${titleId}-budget`} symbol={symbol} value={form.budget_amount} onChange={set("budget_amount")} />
          </div>
          <div>
            <label htmlFor={`${titleId}-products`} className={labelCls}>Products of interest</label>
            <TagInput id={`${titleId}-products`} tags={form.products_of_interest} onChange={set("products_of_interest")} />
            <p className="mt-1 text-[11px] font-medium text-[#828a9b]">Type a product name and press Enter</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${titleId}-qmin`} className={labelCls}>Quantity from</label>
              <input id={`${titleId}-qmin`} inputMode="numeric" value={form.quantity_min} onChange={(e) => set("quantity_min")(e.target.value.replace(/\D/g, ""))} className={inputCls} />
            </div>
            <div>
              <label htmlFor={`${titleId}-qmax`} className={labelCls}>to</label>
              <input id={`${titleId}-qmax`} inputMode="numeric" value={form.quantity_max} onChange={(e) => set("quantity_max")(e.target.value.replace(/\D/g, ""))} className={inputCls} />
            </div>
          </div>
          <div>
            <label htmlFor={`${titleId}-needed`} className={labelCls}>Needed by</label>
            <input id={`${titleId}-needed`} type="date" value={form.needed_by} onChange={onInput("needed_by")} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${titleId}-message`} className={labelCls}>Message<Required /></label>
            <textarea id={`${titleId}-message`} rows={5} maxLength={5000} value={form.message} onChange={onInput("message")} className="w-full resize-y border border-[#dadde2] px-[13px] py-3 text-[14px] font-medium text-black focus:border-(--primary-color) focus:outline-none" />
          </div>
          <div className="sm:col-span-2"><ErrorNote message={error} /></div>
        </div>
        <footer className={dialogFooterCls}>
          <button type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Cancel</button>
          <button type="submit" disabled={busy} className={primaryBtn}>
            <Save className="size-4" strokeWidth={1.75} /> {busy ? "Creating…" : "Create enquiry"}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}

// Mirrors the server's maths (VAT 7.5% on gross − discount + freight) for the
// live preview; the server recomputes on save.
function preview({ unit, qty, freight, discountPct, deposit }) {
  const quantity = Math.max(1, Math.floor(toAmount(qty)) || 1);
  const gross = toAmount(unit) * quantity;
  const discount = gross * (toAmount(discountPct) / 100);
  const taxable = gross - discount + toAmount(freight);
  const vat = taxable * VAT_RATE;
  const total = taxable + vat;
  const depositAmount = deposit === "" ? null : toAmount(deposit);
  const terms = depositAmount === null || depositAmount >= total || total === 0 ? "100% upfront" : `${Math.round((depositAmount / total) * 100)}% deposit, balance before dispatch`;
  return { quantity, gross, discount, vat, total, perUnit: total / quantity, terms };
}

const DEFAULT_NOTE =
  "Thank you for your interest in Zeedara. Please find our pricing below. Lead time is 10–14 working days from receipt of deposit.";

export function BuildEnquiryQuoteDialog({ enquiry, onClose, onSaved }) {
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const saved = enquiry.quote;
  const [form, setForm] = useState(() => ({
    unit: toInput(saved?.unit_price),
    qty: String(saved?.quantity ?? enquiry.quantity_max ?? enquiry.quantity_min ?? ""),
    freight: toInput(saved?.freight),
    discountPct: saved ? toInput(saved.volume_discount_pct) : "0",
    deposit: toInput(saved?.deposit),
    validity: saved?.validity_days ?? 14,
    note: saved?.note ?? DEFAULT_NOTE,
  }));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const q = preview(form);
  const currency = enquiry.currency;
  const symbol = currency === "USD" ? "$" : "₦";
  const fmt = (value) => money(value, currency);
  const budget = enquiry.budget_amount ? toAmount(enquiry.budget_amount) : null;
  const overBudget = budget !== null ? q.total - budget : null;

  const save = async (send) => {
    setError("");
    if (!form.qty || toAmount(form.qty) < 1) return setError("Quantity must be at least 1.");
    if (send && toAmount(form.unit) <= 0) return setError("Set a unit price before sending the quote.");
    if (form.deposit !== "" && toAmount(form.deposit) > q.total) return setError("The deposit can't be more than the quote total.");
    setBusy(send ? "send" : "draft");
    try {
      const updated = await buildQuoteEnquiryQuote(
        enquiry.id,
        {
          unit_price: form.unit || "0",
          quantity: q.quantity,
          freight: form.freight || "0",
          volume_discount_pct: form.discountPct || "0",
          deposit: form.deposit === "" ? null : form.deposit,
          validity_days: Number(form.validity),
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

  const summary = [
    [`Gross (${q.quantity} × ${fmt(toAmount(form.unit))})`, fmt(q.gross)],
    [`Volume discount (${toAmount(form.discountPct)}%)`, <span key="d" className="text-[#0f9959]">−{fmt(q.discount)}</span>],
    ["Freight & handling", fmt(toAmount(form.freight))],
    ["VAT 7.5%", fmt(q.vat)],
    ["Quote total", <span key="t" className="font-bold">{fmt(q.total)}</span>],
    ["Effective per unit", fmt(q.perUnit)],
  ];

  return (
    <Dialog titleId={titleId} busy={Boolean(busy)} onClose={onClose}>
      <DialogHeader
        titleId={titleId}
        icon={FileText}
        title="Build a quote"
        subtitle={`${enquiry.company || enquiry.contact_name} · ${q.quantity} unit${q.quantity === 1 ? "" : "s"}`}
        onClose={onClose}
        busy={Boolean(busy)}
      />
      <div className="flex flex-col gap-4 px-5 pb-5">
        <BudgetCallout
          title={budget !== null ? `Stated budget: ${fmt(budget)}` : "No budget stated"}
          detail={[
            enquiry.quantity_min || enquiry.quantity_max ? `${[enquiry.quantity_min, enquiry.quantity_max].filter((v) => v !== null).join("–")} units` : null,
            enquiry.needed_by ? `needed by ${dayLabel(enquiry.needed_by)}` : null,
          ].filter(Boolean).join(" · ") || null}
        />
        <div className="grid gap-x-3 gap-y-4 sm:grid-cols-3">
          <div>
            <label htmlFor={`${titleId}-unit`} className={labelCls}>Unit price</label>
            <MoneyInput id={`${titleId}-unit`} symbol={symbol} value={form.unit} onChange={set("unit")} />
          </div>
          <div>
            <label htmlFor={`${titleId}-qty`} className={labelCls}>Quantity</label>
            <input id={`${titleId}-qty`} inputMode="numeric" value={form.qty} onChange={(e) => set("qty")(e.target.value.replace(/\D/g, ""))} className={inputCls} />
          </div>
          <div>
            <label htmlFor={`${titleId}-freight`} className={labelCls}>Freight & handling</label>
            <MoneyInput id={`${titleId}-freight`} symbol={symbol} value={form.freight} onChange={set("freight")} />
          </div>
        </div>
        <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${titleId}-discount`} className={labelCls}>Volume discount</label>
            <PercentInput id={`${titleId}-discount`} value={form.discountPct} onChange={(v) => set("discountPct")(toAmount(v) > 100 ? "100" : v)} />
          </div>
          <div>
            <label htmlFor={`${titleId}-deposit`} className={labelCls}>Deposit required</label>
            <MoneyInput id={`${titleId}-deposit`} symbol={symbol} value={form.deposit} onChange={set("deposit")} />
          </div>
          <div>
            <label htmlFor={`${titleId}-terms`} className={labelCls}>Terms</label>
            <input id={`${titleId}-terms`} value={q.terms} disabled className={inputCls} />
          </div>
          <div>
            <label htmlFor={`${titleId}-validity`} className={labelCls}>Quote validity<Required /></label>
            <select id={`${titleId}-validity`} value={form.validity} onChange={(e) => set("validity")(Number(e.target.value))} className={`${inputCls} cursor-pointer`}>
              {VALIDITY_OPTIONS.map((days) => (
                <option key={days} value={days}>{days} days</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor={`${titleId}-note`} className={labelCls}>Note to the customer</label>
          <textarea id={`${titleId}-note`} rows={4} maxLength={4000} value={form.note} onChange={(e) => set("note")(e.target.value)} className="w-full resize-y border border-[#dadde2] px-[13px] py-3 text-[14px] font-medium text-black focus:border-(--primary-color) focus:outline-none" />
        </div>
        <dl className="rounded-[4px] border border-[#f0f1f3] px-4 py-2 sm:max-w-[560px]">
          {summary.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-4 border-b border-[#f0f1f3] py-2.5 text-[12px] last:border-0">
              <dt className="font-medium text-[#48505e]">{label}</dt>
              <dd className="font-semibold text-black">{value}</dd>
            </div>
          ))}
          {overBudget !== null && budget > 0 && (
            <div className="flex items-center justify-between gap-4 py-2.5 text-[12px]">
              <dt className="font-medium text-[#48505e]">Against their budget</dt>
              <dd className="flex gap-2">
                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${overBudget > 0 ? "border-[#fedf89] bg-[#fffaeb] text-[#b54708]" : "border-[#c5e7d7] bg-[#eefeec] text-[#0f9959]"}`}>
                  {fmt(Math.abs(overBudget))} {overBudget > 0 ? "above" : "within"} budget
                </span>
                <span className="rounded-full border border-[#f0f1f3] bg-[#fcfcfc] px-2 py-0.5 text-[11px] font-semibold text-[#667085]">
                  {overBudget > 0 ? "+" : ""}{((overBudget / budget) * 100).toFixed(1)}%
                </span>
              </dd>
            </div>
          )}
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
