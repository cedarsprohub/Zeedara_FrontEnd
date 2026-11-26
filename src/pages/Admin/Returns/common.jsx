import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronRight, Download, Mail, RotateCcw, Search, TriangleAlert, X } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { PAGE_SIZE, dangerBtn, headCls, cardCls, fieldCls, initials, labelCls, outlineBtn, primaryBtn, useModal } from "./listing";
import Pagination from "../../../components/admin/Pagination";
import Dropdown, { DropdownItem } from "../../../components/admin/Dropdown";
import { FilterButton } from "../../../components/admin/AdminUi";
import { PERIODS } from "../Customers/data";
import { formatAmount, toAmount } from "../../../utils/formatCurrency";
import { createAdminRefund } from "../../../api/admin/returns";

// Pieces the Payments and Returns & Refunds pages share. They mirror the
// Orders page (KPI cards, count tabs, search bar, sortable table, slide-over).

export function Notice({ notice, error }) {
  if (!notice && !error) return null;
  return (
    <p role={error ? "alert" : "status"} className={`px-4 py-3 text-[13px] font-medium ${error ? "bg-[#fae9e9] text-[#cf251f]" : "bg-[#eefeec] text-[#0f9959]"}`}>
      {error || notice}
    </p>
  );
}

export function PeriodMenu({ period, onChange, label = "Period" }) {
  const current = PERIODS.find((option) => option.key === period)?.label;
  return (
    <Dropdown
      align="right"
      label={label}
      trigger={({ isOpen, toggle, ref }) => <FilterButton label={current} isOpen={isOpen} toggle={toggle} buttonRef={ref} className="min-w-[130px]" />}
    >
      {(close) =>
        PERIODS.map((option) => (
          <DropdownItem key={option.key} selected={option.key === period} onClick={() => { onChange(option.key); close(); }}>
            {option.label}
          </DropdownItem>
        ))
      }
    </Dropdown>
  );
}

export function ExportButton({ onClick, busy }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="flex h-10 cursor-pointer items-center justify-center gap-[7px] rounded-[2px] border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-black shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Download className="size-[17px]" strokeWidth={2} />
      {busy ? "Exporting…" : "Export CSV"}
    </button>
  );
}

export function CustomerCell({ name, sub }) {
  return (
    <div className="flex min-w-[170px] items-center gap-[11px]">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[2px] text-[12px] font-bold text-white" style={{ backgroundImage: "linear-gradient(145deg, #cb9b4a 6%, #a66f17 94%)" }}>
        {initials(name)}
      </span>
      <div className="min-w-0">
        <p className="max-w-[180px] truncate text-black">{name}</p>
        {sub && <p className="max-w-[180px] truncate font-medium text-[#828a9b]">{sub}</p>}
      </div>
    </div>
  );
}

// Search bar + sortable table + "Showing x–y of n" + pagination.
export function TableCard({
  searchLabel, placeholder, query, onQuery, toolbar, columns, sort, onSort, rows, renderRow,
  isLoading, error, reload, noun, total, page, onPage,
}) {
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const [knownPageCount, setKnownPageCount] = useState(pageCount);
  if (!isLoading && pageCount !== knownPageCount) {
    setKnownPageCount(pageCount);
    if (page > pageCount) onPage(pageCount);
  }
  const span = columns.length + 1;
  return (
    <div className="min-w-0 border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
      <div className="flex flex-wrap items-center gap-3 border-b border-[#f0f1f3] p-4 sm:gap-6">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 border border-[#dadde2] px-[13px] focus-within:border-(--primary-color) sm:max-w-[340px]">
          <Search className="size-5 shrink-0 text-[#9fa5b2]" strokeWidth={1.75} aria-hidden="true" />
          <input
            type="search"
            aria-label={searchLabel}
            placeholder={placeholder}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
          />
        </label>
        {toolbar}
      </div>

      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#f0f1f3] bg-[#fcfcfc]">
              {columns.map((column) => {
                const isSorted = sort.key === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={isSorted ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                    className={`py-[11px] first:pl-4 ${column.align === "right" ? "px-3 text-right" : "px-3"}`}
                  >
                    <button
                      type="button"
                      onClick={() => onSort(column.key)}
                      className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[12px] font-semibold leading-[1.4] hover:text-[#262626] ${isSorted ? "text-[#262626]" : "text-[#667085]"}`}
                    >
                      {column.label}
                      <ChevronDown className={`size-4 transition-transform ${isSorted && sort.direction === "asc" ? "rotate-180" : ""}`} strokeWidth={1.75} />
                    </button>
                  </th>
                );
              })}
              <th scope="col" className="w-[50px]"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={span} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading {noun}…</td></tr>
            ) : error ? (
              <tr><td colSpan={span} className="px-4 py-16 text-center text-[14px] text-[#cf251f]">{error} <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">Try again</button></td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={span} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">No {noun} match these filters.</td></tr>
            ) : (
              rows.map(renderRow)
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
        <p className="text-[12px] font-medium text-[#828a9b]">
          Showing <span className="font-semibold text-black">{total === 0 ? 0 : start + 1}–{Math.min(start + PAGE_SIZE, total)}</span> of{" "}
          <span className="font-semibold text-black">{total}</span>
        </p>
        <Pagination page={page} pageCount={pageCount} onPageChange={onPage} />
      </div>
    </div>
  );
}

// The chevron link at the end of a row that opens its panel.
export function RowOpen({ to, label }) {
  return (
    <Link to={to} aria-label={label} className="flex size-8 items-center justify-center rounded text-[#48505e] transition-colors hover:bg-[#f0f1f3] hover:text-black">
      <ChevronRight className="size-5" strokeWidth={2} />
    </Link>
  );
}

// ---- panel building blocks --------------------------------------------------

export function Section({ title, aside, children }) {
  return (
    <section className={cardCls}>
      <h3 className={headCls}>
        {title}
        {aside}
      </h3>
      {children}
    </section>
  );
}

// Two-column term/value list.
export function Facts({ rows }) {
  return (
    <dl className="grid grid-cols-[minmax(110px,0.7fr)_minmax(0,1fr)] px-4 pb-1">
      {rows.filter(Boolean).map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="border-b border-[#eaecf0] py-[10px] text-[12px] font-semibold text-[#667085]">{term}</dt>
          <dd className="min-w-0 break-words border-b border-[#eaecf0] py-[10px] text-[12px] font-medium text-[#3a404c]">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CustomerSection({ customer, subject }) {
  return (
    <Section
      title="Customer"
      aside={
        customer.user_id && (
          <Link to={`/admin/customers/${customer.user_id}`} className="flex items-center gap-1 font-medium text-[#575f71] hover:text-(--primary-color)">
            Profile <ChevronRight className="size-4" strokeWidth={2} />
          </Link>
        )
      }
    >
      <div className="flex flex-col gap-3 p-4">
        <CustomerCell name={customer.name} sub={customer.email} />
        <p className="text-[12px] font-medium text-[#575f71]">
          {customer.phone}
          {!customer.user_id && " · Guest checkout"}
        </p>
        <a href={`mailto:${customer.email}?subject=${encodeURIComponent(subject)}`} className={`${outlineBtn} h-9 text-[12px] font-medium`}>
          <Mail className="size-4" strokeWidth={1.75} /> Email customer
        </a>
      </div>
    </Section>
  );
}

// Panel header: title + subtitle + pills + close button.
export function PanelHeader({ titleId, title, subtitle, pills, closeRef, onClose, closeLabel }) {
  return (
    <header className="flex flex-wrap items-start gap-3 border-b border-[#f0f1f3] px-4 py-5 sm:px-6">
      <div className="min-w-0 flex-1 leading-[1.4]">
        <h2 id={titleId} className="break-all text-[14px] font-semibold text-black">{title}</h2>
        {subtitle && <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">{subtitle}</p>}
      </div>
      {pills && <div className="flex flex-wrap items-center gap-2">{pills}</div>}
      <button ref={closeRef} type="button" onClick={onClose} aria-label={closeLabel} className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb] hover:text-black">
        <X className="size-5" strokeWidth={2} />
      </button>
    </header>
  );
}

// ---- dialogs (z-[55], above the slide-over) ---------------------------------

function DialogShell({ titleId, onClose, busy, children, role = "dialog" }) {
  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/30 sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div role={role} aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()} className="w-full max-w-[520px] overflow-hidden rounded-t-[4px] bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)] sm:rounded-[4px]">
        {children}
      </div>
    </div>
  );
}

// Confirm an action, optionally collecting a reason/note.
export function ConfirmDialog({
  title, body, confirmLabel, busyLabel, danger = false, reasonLabel, reasonRequired = false,
  reasonPlaceholder, maxLength = 500, onClose, onConfirm,
}) {
  const titleId = useId();
  const cancelRef = useModal(onClose);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const blocked = reasonRequired && !reason.trim();
  const confirm = async (event) => {
    event.preventDefault();
    if (blocked) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm(reason.trim());
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setBusy(false);
    }
  };
  return (
    <DialogShell titleId={titleId} onClose={onClose} busy={busy} role="alertdialog">
      <form onSubmit={confirm}>
        <div className="flex items-start gap-3 border-b border-[#f0f1f3] px-[22px] py-7">
          <span className={`flex size-[42px] shrink-0 items-center justify-center rounded-[4px] ${danger ? "bg-[#fef3f2] text-[#cf251f]" : "bg-[#fffaeb] text-[#b54708]"}`}>
            <TriangleAlert className="size-[21px]" strokeWidth={2} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <p id={titleId} className="text-[14px] font-semibold text-black">{title}</p>
              {body && <p className="text-[12px] font-medium text-[#828a9b]">{body}</p>}
            </div>
            {reasonLabel && (
              <label className={labelCls}>
                {reasonLabel}{reasonRequired ? " *" : " (optional)"}
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={3}
                  maxLength={maxLength}
                  placeholder={reasonPlaceholder}
                  disabled={busy}
                  className="w-full resize-y border border-[#dadde2] px-[13px] py-2.5 text-[14px] font-medium text-black focus:border-(--primary-color) focus:outline-none"
                />
              </label>
            )}
            {error && <p role="alert" className="bg-[#fae9e9] px-3 py-2 text-[12px] font-medium text-[#cf251f]">{error}</p>}
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2.5 bg-[#f0f1f3] px-[22px] py-4 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Back</button>
          <button type="submit" disabled={busy || blocked} className={danger ? dangerBtn : primaryBtn}>
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </form>
    </DialogShell>
  );
}

// Raise a refund against an order (POST /admin/refunds). `maxAmount` is the
// order's refundable balance; the server enforces it too.
export function RefundDialog({ orderNumber, maxAmount, defaultAmount, returnRequestId, defaultReason = "", onClose, onDone }) {
  const titleId = useId();
  const { accessToken } = useAdminAuth();
  const max = toAmount(maxAmount);
  const [amount, setAmount] = useState(() => String(toAmount(defaultAmount ?? maxAmount) || ""));
  const [reason, setReason] = useState(defaultReason);
  const [method, setMethod] = useState("manual");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closeRef = useModal(onClose);

  const value = Number.parseFloat(amount);
  const invalid = !Number.isFinite(value) || value <= 0 || value > max + 1e-9 || !reason.trim();

  const submit = async (event) => {
    event.preventDefault();
    if (invalid) return;
    setBusy(true);
    setError("");
    try {
      const refund = await createAdminRefund(
        {
          order_number: orderNumber,
          amount_ngn: value.toFixed(2),
          reason: reason.trim(),
          method,
          notes: notes.trim() || undefined,
          return_request_id: returnRequestId || undefined,
        },
        accessToken,
      );
      await onDone(refund);
    } catch (err) {
      setError(err.message || "Couldn't raise the refund.");
      setBusy(false);
    }
  };

  return (
    <DialogShell titleId={titleId} onClose={onClose} busy={busy}>
      <form onSubmit={submit}>
        <div className="flex items-center justify-between gap-3 border-b border-[#f0f1f3] px-[22px] py-5">
          <div className="flex items-center gap-3">
            <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[4px] bg-[rgba(255,105,0,0.1)] text-[#ff6900]">
              <RotateCcw className="size-[21px]" strokeWidth={2} />
            </span>
            <div className="leading-[1.4]">
              <p id={titleId} className="text-[14px] font-semibold text-black">Issue refund · {orderNumber}</p>
              <p className="text-[12px] font-medium text-[#828a9b]">Refundable balance {formatAmount(maxAmount)}</p>
            </div>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} disabled={busy} aria-label="Close" className="flex size-[34px] cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb]">
            <X className="size-5" strokeWidth={2} />
          </button>
        </div>
        <div className="flex flex-col gap-4 px-[22px] py-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelCls}>
              Amount (₦)
              <input type="number" inputMode="decimal" min="0.01" step="0.01" max={max} value={amount} onChange={(event) => setAmount(event.target.value)} disabled={busy} className={fieldCls} required />
            </label>
            <label className={labelCls}>
              Method
              <span className="relative">
                <select value={method} onChange={(event) => setMethod(event.target.value)} disabled={busy} className={`${fieldCls} cursor-pointer appearance-none pr-10`}>
                  <option value="manual">Manual (bank transfer / cash)</option>
                  <option value="paystack">Paystack (back to the card)</option>
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-[#48505e]" />
              </span>
            </label>
          </div>
          <label className={labelCls}>
            Reason *
            <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={255} disabled={busy} placeholder="e.g. Damaged item returned" className={fieldCls} required />
          </label>
          <label className={labelCls}>
            Internal notes (optional)
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} maxLength={2000} disabled={busy} className="w-full resize-y border border-[#dadde2] px-[13px] py-2.5 text-[14px] font-medium text-black focus:border-(--primary-color) focus:outline-none" />
          </label>
          {Number.isFinite(value) && value > max + 1e-9 && (
            <p className="text-[12px] font-medium text-[#cf251f]">That's more than the refundable balance of {formatAmount(maxAmount)}.</p>
          )}
          <p className="text-[12px] font-medium text-[#828a9b]">
            The refund is recorded as pending and the customer is notified. Mark it completed once the money has left.
          </p>
          {error && <p role="alert" className="bg-[#fae9e9] px-3 py-2 text-[12px] font-medium text-[#cf251f]">{error}</p>}
        </div>
        <div className="flex flex-col-reverse gap-2.5 bg-[#f0f1f3] px-[22px] py-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Cancel</button>
          <button type="submit" disabled={busy || invalid} className={primaryBtn}>
            {busy ? "Raising refund…" : `Refund ${Number.isFinite(value) && value > 0 ? formatAmount(value) : ""}`}
          </button>
        </div>
      </form>
    </DialogShell>
  );
}
