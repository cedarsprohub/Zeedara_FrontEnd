import { Suspense, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Banknote, CircleCheck, CircleX, Clock, Download, Eye, Layers, Mail, PencilLine, Plus, Target, Trash2 } from "lucide-react";
import Seo from "../../../components/shared/Seo";
import Pagination from "../../../components/admin/Pagination";
import Dropdown, { DropdownDivider, DropdownItem } from "../../../components/admin/Dropdown";
import { CountTab, FilterButton, Pill, StatCard } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { relativeTime } from "../Customers/data";
import { deleteQuoteEnquiry, exportQuoteEnquiries, updateQuoteEnquiry } from "../../../api/admin/quoteEnquiries";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { useQuoteEnquiries } from "./hooks";
import { BuildEnquiryQuoteDialog, LogEnquiryDialog } from "./EnquiryDialogs";
import {
  ENQUIRY_COLUMNS,
  ENQUIRY_TABS,
  ENQUIRY_TYPES,
  PAGE_SIZE,
  QUOTES_ROUTE,
  dayLabel,
  downloadCsv,
  enquirySentNotice,
  enquiryStatusPill,
  enquiryTypeLabel,
  shortCurrency,
} from "./data";
import { Banner, ConfirmDialog, EmptyState, RowMenuButton, SearchBox, SortHeader } from "./ui";

const MOVE_ICONS = { new: ArrowRight, in_review: ArrowLeft, won: CircleCheck, lost: CircleX };
const MOVE_LABELS = { new: "New", in_review: "In review", won: "Won", lost: "Lost" };

const quantityLabel = (e) => {
  if (e.quote?.quantity && e.status !== "new") return e.quote.quantity;
  if (e.quantity_min !== null && e.quantity_max !== null && e.quantity_min !== e.quantity_max) return `${e.quantity_min}–${e.quantity_max}`;
  return e.quantity_max ?? e.quantity_min ?? "—";
};

function EnquiryMenu({ enquiry, onAction }) {
  const navigate = useNavigate();
  return (
    <Dropdown
      align="right"
      width={200}
      label={`Options for ${enquiry.enquiry_number}`}
      trigger={({ isOpen, toggle, ref }) => <RowMenuButton isOpen={isOpen} toggle={toggle} buttonRef={ref} label={`More options for ${enquiry.enquiry_number}`} />}
    >
      {(close) => (
        <>
          <DropdownItem icon={Eye} onClick={() => { close(); navigate(`${QUOTES_ROUTE}/${enquiry.id}`); }}>Open enquiry</DropdownItem>
          {!["won", "lost"].includes(enquiry.status) && (
            <DropdownItem icon={PencilLine} onClick={() => { close(); onAction("quote", enquiry); }}>{enquiry.quote ? "Edit quote" : "Build a quote"}</DropdownItem>
          )}
          <DropdownItem as="a" href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Your Zeedara enquiry ${enquiry.enquiry_number}`)}`} icon={Mail} onClick={close}>Reply by email</DropdownItem>
          <DropdownDivider />
          <p className="px-2 pt-2 pb-1 text-[10px] font-semibold tracking-wide text-[#9fa5b2] uppercase">Move to</p>
          {Object.keys(MOVE_LABELS)
            .filter((status) => status !== enquiry.status)
            .map((status) => (
              <DropdownItem key={status} icon={MOVE_ICONS[status]} onClick={() => { close(); onAction("move", enquiry, status); }}>{MOVE_LABELS[status]}</DropdownItem>
            ))}
          <DropdownDivider />
          <DropdownItem tone="danger" icon={Trash2} onClick={() => { close(); onAction("delete", enquiry); }}>Delete enquiry</DropdownItem>
        </>
      )}
    </Dropdown>
  );
}

function TypeBars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  const ordered = ENQUIRY_TYPES.map((type) => ({ ...type, count: rows.find((r) => r.enquiry_type === type.key)?.count ?? 0 }));
  return (
    <section className="border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
      <h2 className="border-b border-[#f0f1f3] px-4 py-3 text-[12px] font-semibold text-black">Enquiries by type</h2>
      <ul className="flex flex-col gap-3 px-4 py-4">
        {ordered.map((row) => (
          <li key={row.key} className="grid grid-cols-[130px_minmax(0,1fr)_32px] items-center gap-3 text-[12px] sm:grid-cols-[160px_minmax(0,1fr)_40px]">
            <span className="truncate font-medium text-[#48505e]">{row.label}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-[#f0f1f3]">
              <span className="block h-full rounded-full bg-(--primary-color)" style={{ width: `${(row.count / max) * 100}%` }} />
            </span>
            <span className="text-right font-bold text-black">{row.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function QuoteRequests() {
  const { formatShort: shortMoney } = useAdminMoney();
  const { accessToken } = useAdminAuth();
  const [tab, setTab] = useState("all");
  const [type, setType] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "request", direction: "desc" });
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState(null);
  const [dialog, setDialog] = useState(null); // { kind, enquiry }
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const sortParam = `${sort.direction === "desc" ? "-" : ""}${sort.key}`;
  const filters = { q: query.trim() || undefined, tab: tab === "all" ? undefined : tab, type: type || undefined, sort: sortParam };
  const { items, total, tab_counts: counts, summary, by_type: byType, isLoading, error, reload } = useQuoteEnquiries({
    ...filters,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const [knownPageCount, setKnownPageCount] = useState(pageCount);
  if (!isLoading && pageCount !== knownPageCount) {
    setKnownPageCount(pageCount);
    if (page > pageCount) setPage(pageCount);
  }

  const resetPage = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const applySort = (key) => {
    setSort((previous) =>
      previous.key === key ? { key, direction: previous.direction === "asc" ? "desc" : "asc" } : { key, direction: ["customer", "type", "needed_by", "status"].includes(key) ? "asc" : "desc" },
    );
    setPage(1);
  };

  const flash = (value) => {
    setNotice(value);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const closeDialog = () => {
    setDialog(null);
    setDialogError("");
    setBusy(false);
  };

  const onAction = async (kind, enquiry, status) => {
    if (kind !== "move") return setDialog({ kind, enquiry });
    try {
      await updateQuoteEnquiry(enquiry.id, { status }, accessToken);
      flash({ message: `${enquiry.enquiry_number} moved to ${MOVE_LABELS[status]}.` });
      reload();
    } catch (err) {
      flash({ tone: "error", message: err.message });
    }
    return undefined;
  };

  const confirmDelete = async () => {
    setBusy(true);
    setDialogError("");
    try {
      await deleteQuoteEnquiry(dialog.enquiry.id, accessToken);
      flash({ message: `${dialog.enquiry.enquiry_number} has been deleted.` });
      closeDialog();
      reload();
    } catch (err) {
      setDialogError(err.message);
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    setIsExporting(true);
    try {
      downloadCsv(await exportQuoteEnquiries(filters, accessToken), "zeedara-quote-requests.csv");
    } catch (err) {
      flash({ tone: "error", message: err.message });
    } finally {
      setIsExporting(false);
    }
  };

  const typeLabel = type ? enquiryTypeLabel(type) : "All types";
  const colSpan = ENQUIRY_COLUMNS.length + 1;
  const winRate = summary.win_rate === null ? "—" : `${summary.win_rate}%`;

  return (
    <>
      <Seo title="Quote Requests" description="Zeedara admin quote requests." noindex />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 leading-[1.4]">
          <h1 className="text-[24px] font-bold text-[#262626]">Quote Requests</h1>
          <p className="text-[12px] font-medium text-[#667085]">
            {summary.open_count} open enquir{summary.open_count === 1 ? "y" : "ies"} · {summary.awaiting_response} awaiting a first response
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={exportCsv}
            disabled={isExporting}
            className="flex h-10 cursor-pointer items-center justify-center gap-[7px] rounded-[2px] border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-black shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className="size-[17px]" strokeWidth={2} />
            {isExporting ? "Exporting…" : "Export CSV"}
          </button>
          <button type="button" onClick={() => setDialog({ kind: "log" })} className="flex h-10 cursor-pointer items-center justify-center gap-[7px] rounded-[2px] bg-(--primary-color) px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90">
            <Plus className="size-[17px]" strokeWidth={2} /> Log an enquiry
          </button>
        </div>
      </div>

      <Banner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Open pipeline" value={shortMoney(summary.open_pipeline_ngn)} note={`${summary.open_count} active enquir${summary.open_count === 1 ? "y" : "ies"}`} icon={Banknote} iconBg="rgba(255,105,0,0.1)" iconColor="#ff6900" />
        <StatCard label="Won this period" value={shortMoney(summary.won_ngn)} note={`${summary.won_count} deal${summary.won_count === 1 ? "" : "s"} closed · last ${summary.period_days} days`} icon={CircleCheck} iconBg="#ecfdf3" iconColor="#12b76a" />
        <StatCard label="Win rate" value={winRate} note={`${summary.won_all} won / ${summary.lost_all} lost`} icon={Target} iconBg="#f4f3ff" iconColor="#7a5af8" />
        <StatCard label="Awaiting response" value={summary.awaiting_response} note="Reply within 2 working days" icon={Clock} iconBg="#fffaeb" iconColor="#f79009" />
      </div>

      <TypeBars rows={byType} />

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {ENQUIRY_TABS.map((option) => (
          <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === tab} onClick={() => resetPage(setTab)(option.key)} />
        ))}
      </div>

      <div className="min-w-0 border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#f0f1f3] p-4 sm:gap-6">
          <SearchBox value={query} onChange={resetPage(setQuery)} label="Search quote requests" placeholder="Search requests…" />
          <Dropdown label="Enquiry type" width={210} trigger={({ isOpen, toggle, ref }) => <FilterButton label={typeLabel} isOpen={isOpen} toggle={toggle} buttonRef={ref} className="min-w-[140px]" />}>
            {(close) =>
              [{ key: "", label: "All types" }, ...ENQUIRY_TYPES].map((option) => (
                <DropdownItem key={option.key || "all"} tone="strong" selected={option.key === type} onClick={() => { resetPage(setType)(option.key); close(); }}>
                  {option.label}
                </DropdownItem>
              ))
            }
          </Dropdown>
        </div>

        {!isLoading && !error && items.length === 0 ? (
          <EmptyState icon={Layers} title="No enquiries" body={query || type || tab !== "all" ? "Try a different status or search" : "Log the first one with “Log an enquiry”"} />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#f0f1f3] bg-[#fcfcfc]">
                  {ENQUIRY_COLUMNS.map((column) => (
                    <SortHeader key={column.key} column={column} sort={sort} onSort={applySort} />
                  ))}
                  <th scope="col" className="w-[50px]"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={colSpan} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading enquiries…</td></tr>
                ) : error ? (
                  <tr><td colSpan={colSpan} className="px-4 py-16 text-center text-[14px] text-[#cf251f]">{error} <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">Try again</button></td></tr>
                ) : (
                  items.map((enquiry) => (
                    <tr key={enquiry.id} className="border-b border-[#f0f1f3] text-[12px] font-semibold leading-[1.4] text-[#575f71] hover:bg-[#fcfcfc]">
                      <td className="px-3 py-3 whitespace-nowrap">
                        <Link to={`${QUOTES_ROUTE}/${enquiry.id}`} className="font-mono text-black hover:text-(--primary-color) hover:underline">{enquiry.enquiry_number}</Link>
                        <p className="font-medium text-[#828a9b]">{relativeTime(enquiry.created_at)}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="max-w-[200px] truncate text-black">{enquiry.company || enquiry.contact_name}</p>
                        <p className="max-w-[200px] truncate font-medium text-[#828a9b]">{enquiry.company ? enquiry.contact_name : enquiry.email}</p>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-block whitespace-nowrap rounded-[4px] border border-[#f0f1f3] bg-[#fcfcfc] px-2 py-1 font-medium text-[#48505e]">{enquiryTypeLabel(enquiry.enquiry_type)}</span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <p className="text-black">{quantityLabel(enquiry)}</p>
                        <p className="text-[10px] font-medium text-[#828a9b] italic">units</p>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <p className="text-black">{enquiry.budget_amount ? shortCurrency(enquiry.budget_amount, enquiry.currency) : "—"}</p>
                        {enquiry.quote_total && enquiry.quote_sent_at && <p className="text-(--primary-color)">Quoted {shortCurrency(enquiry.quote_total, enquiry.currency)}</p>}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">{dayLabel(enquiry.needed_by)}</td>
                      <td className="px-3 py-3"><Pill {...enquiryStatusPill(enquiry.status)} /></td>
                      <td className="px-2 py-3 text-center"><EnquiryMenu enquiry={enquiry} onAction={onAction} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
          <p className="text-[12px] font-medium text-[#828a9b]">
            Showing <span className="font-semibold text-black">{total === 0 ? 0 : start + 1}–{Math.min(start + PAGE_SIZE, total)}</span> of{" "}
            <span className="font-semibold text-black">{total}</span>
          </p>
          <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
        </div>
      </div>

      <Suspense fallback={null}>
        <Outlet context={{ reload, flash }} />
      </Suspense>

      {dialog?.kind === "log" && (
        <LogEnquiryDialog
          onClose={closeDialog}
          onCreated={(created) => {
            closeDialog();
            flash({ message: `${created.enquiry_number} logged for ${created.company || created.contact_name}.` });
            reload();
          }}
        />
      )}
      {dialog?.kind === "quote" && (
        <BuildEnquiryQuoteDialog
          enquiry={dialog.enquiry}
          onClose={closeDialog}
          onSaved={(updated, sent) => {
            closeDialog();
            flash(sent ? enquirySentNotice(updated) : { message: `Draft quote saved for ${updated.enquiry_number}.` });
            reload();
          }}
        />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Delete this enquiry?"
          body={`${dialog.enquiry.enquiry_number} from ${dialog.enquiry.company || dialog.enquiry.contact_name} and its notes will be removed permanently.`}
          confirmLabel="Delete enquiry"
          busy={busy}
          error={dialogError}
          onClose={closeDialog}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}

export default QuoteRequests;
