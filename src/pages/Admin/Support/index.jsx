import { Suspense, lazy, useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { CheckCircle2, ChevronDown, Inbox, LifeBuoy, Search, TriangleAlert, UserX } from "lucide-react";
import Seo from "../../../components/shared/Seo";
import Pagination from "../../../components/admin/Pagination";
import Dropdown, { DropdownItem } from "../../../components/admin/Dropdown";
import { CountTab, FilterButton, Pill, StatCard } from "../../../components/admin/AdminUi";
import { formatDate, relativeTime } from "../Customers/data";
import { useSupportData } from "./useSupportData";
import {
  ASSIGNEE_FILTERS,
  COLUMNS,
  ISSUE_TYPES,
  PAGE_SIZE,
  PRIORITY_OPTIONS,
  TABS,
  initials,
  issueLabel,
  priorityPill,
  statusPill,
} from "./data";

const TicketPanel = lazy(() => import("./TicketPanel"));

const DAY = 24 * 60 * 60 * 1000;
const activityLabel = (value) => (Date.now() - new Date(value).getTime() < 2 * DAY ? relativeTime(value) : formatDate(value));

// Text sorts start A→Z; everything else newest/highest first.
const ASCENDING_FIRST = new Set(["reference", "customer", "subject"]);

function Support() {
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("");
  const [issueType, setIssueType] = useState("");
  const [assignee, setAssignee] = useState("");
  const [sort, setSort] = useState({ key: "updated", direction: "desc" });
  const [page, setPage] = useState(1);

  const sortParam = `${sort.direction === "desc" ? "-" : ""}${sort.key}`;
  const { items, total, summary, tab_counts: counts, isLoading, error, reload } = useSupportData({
    q: query.trim(),
    tab,
    priority,
    issueType,
    assignee,
    sort: sortParam,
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
      previous.key === key
        ? { key, direction: previous.direction === "asc" ? "desc" : "asc" }
        : { key, direction: ASCENDING_FIRST.has(key) ? "asc" : "desc" },
    );
    setPage(1);
  };

  const active = summary.open + summary.in_progress;
  const subtitle = `${active} active ticket${active === 1 ? "" : "s"} · ${summary.unassigned} unassigned`;
  const priorityLabel = PRIORITY_OPTIONS.find((option) => option.key === priority)?.label;
  const issueText = ISSUE_TYPES.find((option) => option.key === issueType)?.label;
  const assigneeText = ASSIGNEE_FILTERS.find((option) => option.key === assignee)?.label;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Support" description="Zeedara admin support tickets." noindex />

      <div className="min-w-0 leading-[1.4]">
        <h1 className="text-[24px] font-bold text-[#262626]">Support</h1>
        <p className="text-[12px] font-medium text-[#667085]">{subtitle}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Open" value={summary.open} note={`${summary.in_progress} in progress`} icon={Inbox} iconBg="#fffaeb" iconColor="#f79009" />
        <StatCard label="Unassigned" value={summary.unassigned} note="Open or in progress" icon={UserX} iconBg="#eff8ff" iconColor="#2e90fa" />
        <StatCard label="High priority" value={summary.high_priority} note="High or urgent, still active" icon={TriangleAlert} iconBg="#fef3f2" iconColor="#cf251f" />
        <StatCard label="Resolved" value={summary.resolved_7d} note="Last 7 days" icon={CheckCircle2} iconBg="#e7f5ee" iconColor="#0f9959" />
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {TABS.map((option) => (
          <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === tab} onClick={() => resetPage(setTab)(option.key)} />
        ))}
      </div>

      <div className="min-w-0 border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#f0f1f3] p-4">
          <label className="flex h-10 min-w-0 flex-1 basis-[220px] items-center gap-2 border border-[#dadde2] px-[13px] focus-within:border-(--primary-color) sm:max-w-[312px]">
            <Search className="size-5 shrink-0 text-[#9fa5b2]" strokeWidth={1.75} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search tickets"
              placeholder="Ticket, customer, subject or order…"
              value={query}
              onChange={(event) => resetPage(setQuery)(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
            />
          </label>
          <Dropdown label="Priority" trigger={({ isOpen, toggle, ref }) => <FilterButton label={priority ? `Priority: ${priorityLabel}` : "All priorities"} isOpen={isOpen} toggle={toggle} buttonRef={ref} className="min-w-[128px]" />}>
            {(close) =>
              [{ key: "", label: "All" }, ...PRIORITY_OPTIONS].map((option) => (
                <DropdownItem key={option.key || "all"} tone="strong" selected={option.key === priority} onClick={() => { resetPage(setPriority)(option.key); close(); }}>
                  {option.label}
                </DropdownItem>
              ))
            }
          </Dropdown>
          <Dropdown label="Issue type" width={212} trigger={({ isOpen, toggle, ref }) => <FilterButton label={issueType ? issueText : "All issues"} isOpen={isOpen} toggle={toggle} buttonRef={ref} className="min-w-[128px]" />}>
            {(close) =>
              [{ key: "", label: "All issues" }, ...ISSUE_TYPES].map((option) => (
                <DropdownItem key={option.key || "all"} tone="strong" selected={option.key === issueType} onClick={() => { resetPage(setIssueType)(option.key); close(); }}>
                  {option.label}
                </DropdownItem>
              ))
            }
          </Dropdown>
          <Dropdown label="Assignee" trigger={({ isOpen, toggle, ref }) => <FilterButton label={assigneeText} isOpen={isOpen} toggle={toggle} buttonRef={ref} className="min-w-[128px]" />}>
            {(close) =>
              ASSIGNEE_FILTERS.map((option) => (
                <DropdownItem key={option.key || "any"} tone="strong" selected={option.key === assignee} onClick={() => { resetPage(setAssignee)(option.key); close(); }}>
                  {option.label}
                </DropdownItem>
              ))
            }
          </Dropdown>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#f0f1f3] bg-[#fcfcfc]">
                {COLUMNS.map((column) => {
                  const isSorted = sort.key === column.key;
                  return (
                    <th key={column.key} scope="col" aria-sort={isSorted ? (sort.direction === "asc" ? "ascending" : "descending") : undefined} className="px-3 py-[11px] first:pl-4">
                      <button type="button" onClick={() => applySort(column.key)} className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[12px] font-semibold leading-[1.4] hover:text-[#262626] ${isSorted ? "text-[#262626]" : "text-[#667085]"}`}>
                        {column.label}
                        <ChevronDown className={`size-4 transition-transform ${isSorted && sort.direction === "asc" ? "rotate-180" : ""}`} strokeWidth={1.75} />
                      </button>
                    </th>
                  );
                })}
                <th scope="col" className="px-3 py-[11px] text-[12px] font-semibold whitespace-nowrap text-[#667085]">Assignee</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading tickets…</td></tr>
              ) : error ? (
                <tr><td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-[14px] text-[#cf251f]">{error} <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">Try again</button></td></tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">
                    <LifeBuoy className="mx-auto mb-2 size-8 text-[#c4c8d0]" strokeWidth={1.5} aria-hidden="true" />
                    No tickets match these filters.
                  </td>
                </tr>
              ) : (
                items.map((ticket) => (
                  <tr key={ticket.id} className="border-b border-[#f0f1f3] text-[12px] font-semibold leading-[1.4] text-[#575f71] hover:bg-[#fcfcfc]">
                    <td className="py-3 pr-3 pl-4 whitespace-nowrap">
                      <Link to={`/admin/support/${ticket.id}`} className="text-black hover:text-(--primary-color) hover:underline">{ticket.reference}</Link>
                      <p className="font-medium text-[#828a9b]">{ticket.order_number ?? issueLabel(ticket.issue_type)}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex min-w-[170px] items-center gap-[11px]">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-[2px] text-[12px] font-bold text-white" style={{ backgroundImage: "linear-gradient(145deg, #cb9b4a 6%, #a66f17 94%)" }}>
                          {initials(ticket.customer_name)}
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-[180px] truncate text-black">{ticket.customer_name}</p>
                          <p className="max-w-[180px] truncate font-medium text-[#828a9b]">{ticket.customer_email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <Link to={`/admin/support/${ticket.id}`} className="block max-w-[240px] truncate text-black hover:text-(--primary-color)">{ticket.subject}</Link>
                      <p className="font-medium text-[#828a9b]">
                        {issueLabel(ticket.issue_type)}
                        {ticket.note_count > 0 && ` · ${ticket.note_count} message${ticket.note_count === 1 ? "" : "s"}`}
                      </p>
                    </td>
                    <td className="px-3 py-3"><Pill {...priorityPill(ticket.priority)} /></td>
                    <td className="px-3 py-3"><Pill {...statusPill(ticket.status)} /></td>
                    <td className="px-3 py-3 whitespace-nowrap">{activityLabel(ticket.updated_at)}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {ticket.assignee ? <span className="text-black">{ticket.assignee.name}</span> : <span className="font-medium text-[#9fa5b2] italic">Unassigned</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
          <p className="text-[12px] font-medium text-[#828a9b]">
            Showing <span className="font-semibold text-black">{total === 0 ? 0 : start + 1}–{Math.min(start + PAGE_SIZE, total)}</span> of{" "}
            <span className="font-semibold text-black">{total}</span>
          </p>
          <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
        </div>
      </div>

      {/* Ticket panel at /admin/support/:ticketId, over the list, which stays
          mounted; it reloads the list after a change. */}
      <Suspense fallback={null}>
        <Routes>
          <Route path=":ticketId" element={<TicketPanel onChanged={reload} />} />
        </Routes>
      </Suspense>
    </div>
  );
}

export default Support;
