import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CircleCheck, ChevronDown, Info, MoreVertical, Search, X } from "lucide-react";
import { cleanNumber, groupDigits, initials } from "./data";

// Class strings and small pieces shared by the Custom Hair screens. They follow
// the Orders panel so the console reads as one product.
export const cardCls = "min-w-0 rounded-[4px] border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]";
export const headCls =
  "flex items-center justify-between gap-3 border-b border-[#f0f1f3] px-4 py-3 text-[12px] font-semibold leading-[1.4] text-black";
export const outlineBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#dadde2] bg-white px-3 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black disabled:cursor-not-allowed disabled:opacity-60";
export const primaryBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-(--primary-color) px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";
export const softBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-[#faf4eb] px-4 text-[14px] font-semibold text-(--primary-color) transition-colors hover:bg-[#f5e8d3] disabled:cursor-not-allowed disabled:opacity-60";
export const dangerBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#fae9e9] bg-[#fff4f4] px-4 text-[14px] font-semibold text-[#cf251f] transition-colors hover:border-[#f5c2c0] disabled:cursor-not-allowed disabled:opacity-60";
export const inputCls =
  "h-10 w-full min-w-0 border border-[#dadde2] bg-white px-[13px] text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:border-(--primary-color) focus:outline-none disabled:bg-[#f0f1f3] disabled:text-[#9fa5b2]";
export const labelCls = "mb-1.5 block text-[12px] font-semibold text-black";

const avatarStyle = { backgroundImage: "linear-gradient(145deg, #cb9b4a 6%, #a66f17 94%)" };

export function Avatar({ name, size = "size-8" }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-[2px] text-[12px] font-bold text-white`} style={avatarStyle}>
      {initials(name)}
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

// The page-level green "Quote sent successfully!" style banner, or a red error.
export function Banner({ notice, onDismiss }) {
  if (!notice) return null;
  const isError = notice.tone === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-[4px] border px-4 py-4 sm:px-5 ${
        isError ? "border-[#fae9e9] bg-[#fff4f4] text-[#cf251f]" : "border-[#0f9959]/40 bg-[#eefeec] text-[#0f9959]"
      }`}
    >
      {!isError && (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[2px] bg-white/70">
          <CircleCheck className="size-5" strokeWidth={2} />
        </span>
      )}
      <div className="min-w-0 flex-1 text-[13px] leading-[1.5]">
        {notice.title && <p className="text-[15px] font-semibold">{notice.title}</p>}
        <p className={isError ? "font-medium" : "font-medium text-[#3a404c]"}>{notice.message}</p>
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="cursor-pointer rounded p-1 opacity-70 hover:opacity-100">
        <X className="size-4" strokeWidth={2} />
      </button>
    </div>
  );
}

// Clickable table header: toggles asc/desc on the same column.
export function SortHeader({ column, sort, onSort }) {
  const isSorted = sort.key === column.key;
  return (
    <th scope="col" aria-sort={isSorted ? (sort.direction === "asc" ? "ascending" : "descending") : undefined} className="px-3 py-[11px]">
      <button
        type="button"
        onClick={() => onSort(column.key)}
        className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[12px] font-semibold leading-[1.4] hover:text-[#262626] ${
          isSorted ? "text-[#262626]" : "text-[#667085]"
        }`}
      >
        {column.label}
        <ChevronDown className={`size-4 transition-transform ${isSorted && sort.direction === "asc" ? "rotate-180" : ""}`} strokeWidth={1.75} />
      </button>
    </th>
  );
}

export function SearchBox({ value, onChange, placeholder, label }) {
  return (
    <label className="flex h-10 min-w-0 flex-1 items-center gap-2 border border-[#dadde2] px-[13px] focus-within:border-(--primary-color) sm:max-w-[312px]">
      <Search className="size-5 shrink-0 text-[#9fa5b2]" strokeWidth={1.75} aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
      />
    </label>
  );
}

export function RowMenuButton({ isOpen, toggle, buttonRef, label }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggle}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      aria-label={label}
      className="flex size-8 cursor-pointer items-center justify-center rounded text-[#48505e] transition-colors hover:bg-[#f0f1f3] hover:text-black"
    >
      <MoreVertical className="size-5" strokeWidth={2} />
    </button>
  );
}

// "₦ | 160,000" — a money field with the currency box on the left. Holds a plain
// numeric string ("160000"); shows it grouped.
export function MoneyInput({ value, onChange, symbol = "₦", id, placeholder = "0", disabled, ...rest }) {
  return (
    <div className="flex h-10 border border-[#dadde2] bg-white focus-within:border-(--primary-color)">
      <span className="flex w-10 shrink-0 items-center justify-center border-r border-[#dadde2] bg-[#fcfcfc] text-[13px] font-semibold text-[#828a9b]">
        {symbol}
      </span>
      <input
        id={id}
        inputMode="decimal"
        value={groupDigits(value)}
        onChange={(event) => onChange(cleanNumber(event.target.value))}
        placeholder={placeholder}
        disabled={disabled}
        className="min-w-0 flex-1 bg-transparent px-3 text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
        {...rest}
      />
    </div>
  );
}

export function PercentInput({ value, onChange, id }) {
  return (
    <div className="flex h-10 border border-[#dadde2] bg-white focus-within:border-(--primary-color)">
      <input
        id={id}
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(cleanNumber(event.target.value))}
        placeholder="0"
        className="min-w-0 flex-1 bg-transparent px-3 text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
      />
      <span className="flex w-10 shrink-0 items-center justify-center border-l border-[#dadde2] bg-[#fcfcfc] text-[13px] font-semibold text-[#828a9b]">%</span>
    </div>
  );
}

export function BudgetCallout({ title, detail }) {
  return (
    <div className="flex gap-2 rounded-[4px] border border-[#fedf89] bg-[#fffaeb] px-4 py-3 text-[12px] leading-[1.5] text-[#b54708]">
      <Info className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {detail && <p className="font-medium">{detail}</p>}
      </div>
    </div>
  );
}

// Centred modal over everything, including an open slide-over (z-[55]).
// Portalled to <body>: the slide-over's translate would otherwise become the
// containing block for this fixed layer. Escape and the scrim close it unless
// a request is in flight.
export function Dialog({ titleId, busy, onClose, maxWidth = 860, children }) {
  const panelRef = useRef(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !busy) {
        event.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [busy, onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        style={{ maxWidth }}
        className="flex max-h-[92vh] w-full flex-col overflow-y-auto rounded-t-[4px] bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)] focus:outline-none sm:rounded-[4px]"
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function DialogHeader({ titleId, title, subtitle, icon: Icon, onClose, busy }) {
  return (
    <header className="flex items-start gap-3 px-5 pt-5 pb-4">
      {Icon && (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[4px] bg-[#faf4eb] text-(--primary-color)">
          <Icon className="size-5" strokeWidth={1.5} />
        </span>
      )}
      <div className="min-w-0 flex-1 leading-[1.4]">
        <h2 id={titleId} className="text-[14px] font-semibold text-black">{title}</h2>
        {subtitle && <p className="text-[12px] font-medium text-[#828a9b]">{subtitle}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        disabled={busy}
        aria-label="Close"
        className="flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb] hover:text-black disabled:cursor-not-allowed"
      >
        <X className="size-5" strokeWidth={2} />
      </button>
    </header>
  );
}

export const dialogFooterCls =
  "sticky bottom-0 mt-auto flex flex-col-reverse gap-2.5 border-t border-[#f0f1f3] bg-[#fcfcfc] px-5 py-4 sm:flex-row sm:justify-end";

// Two-line confirm (decline / delete).
export function ConfirmDialog({ title, body, confirmLabel, tone = "danger", busy, error, onClose, onConfirm }) {
  const titleId = "custom-hair-confirm-title";
  return (
    <Dialog titleId={titleId} busy={busy} onClose={onClose} maxWidth={480}>
      <DialogHeader titleId={titleId} title={title} onClose={onClose} busy={busy} />
      <div className="flex flex-col gap-3 px-5 pb-5 text-[14px] font-medium leading-[1.5] text-[#48505e]">
        <p>{body}</p>
        <ErrorNote message={error} />
      </div>
      <footer className={dialogFooterCls}>
        <button type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Cancel</button>
        <button type="button" onClick={onConfirm} disabled={busy} className={tone === "danger" ? dangerBtn : primaryBtn}>
          {busy ? "Working…" : confirmLabel}
        </button>
      </footer>
    </Dialog>
  );
}

// Grey box with a centred icon and two lines, for empty tables.
export function EmptyState({ icon: Icon, title, body }) {
  return (
    <div className="m-4 flex flex-col items-center justify-center gap-1 rounded-[4px] border border-[#f0f1f3] px-4 py-16 text-center">
      <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-[#f0f1f3] text-[#667085]">
        <Icon className="size-5" strokeWidth={1.5} />
      </span>
      <p className="text-[13px] font-semibold text-black">{title}</p>
      <p className="text-[12px] font-medium text-[#828a9b]">{body}</p>
    </div>
  );
}
