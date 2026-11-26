import { Suspense, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  CalendarDays,
  CircleX,
  Download,
  Eye,
  FileText,
  LayoutGrid,
  List,
  MessageCircle,
  Repeat,
  ShoppingCart,
  Trash2,
  UserRound,
} from "lucide-react";
import Seo from "../../../components/shared/Seo";
import Pagination from "../../../components/admin/Pagination";
import Dropdown, { DropdownDivider, DropdownItem } from "../../../components/admin/Dropdown";
import { CountTab, FilterButton, Pill, StatCard } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { relativeTime } from "../Customers/data";
import { deleteAdminWigRequest, exportAdminWigRequests, updateAdminWigRequest } from "../../../api/admin/customWig";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { useAssignees, useWigRequests } from "./hooks";
import { AssignDialog, BuildWigQuoteDialog } from "./WigDialogs";
import {
  BOARD_COLUMNS,
  BUDGETS,
  CANCELLABLE,
  DELETABLE,
  HAIR_PREFERENCES,
  LIST_ROUTE,
  PAGE_SIZE,
  QUOTABLE,
  WIG_ADVANCE,
  WIG_COLUMNS,
  WIG_TABS,
  dayLabel,
  downloadCsv,
  quoteSentNotice,
  specLine,
  whatsappLink,
  wigStatusLabel,
  wigStatusPill,
} from "./data";
import { Avatar, Banner, ConfirmDialog, RowMenuButton, SearchBox, SortHeader } from "./ui";

// The board shows the most recent requests across every stage in one call.
const BOARD_LIMIT = 200;

function WantsCell({ request }) {
  const spec = specLine(request);
  return (
    <div className="max-w-[170px] leading-[1.4]">
      <p className="text-black">{HAIR_PREFERENCES[request.hair_preference] ?? request.hair_preference}</p>
      {spec && <p className="text-[10px] font-medium text-[#828a9b] italic">{spec}</p>}
    </div>
  );
}

function BudgetCell({ request }) {
  const { formatShort: shortMoney } = useAdminMoney();
  return (
    <div className="whitespace-nowrap leading-[1.4]">
      <p className="text-black">{BUDGETS[request.budget_range] ?? request.budget_range}</p>
      {request.quote_amount_ngn && <p className="text-(--primary-color)">Quoted {shortMoney(request.quote_amount_ngn)}</p>}
    </div>
  );
}

// The row / card "More options" menu. Every action is optional per status.
function RequestMenu({ request, onAction }) {
  const navigate = useNavigate();
  const advance = WIG_ADVANCE[request.status];
  return (
    <Dropdown
      align="right"
      width={220}
      label={`Options for ${request.request_number}`}
      trigger={({ isOpen, toggle, ref }) => (
        <RowMenuButton isOpen={isOpen} toggle={toggle} buttonRef={ref} label={`More options for ${request.request_number}`} />
      )}
    >
      {(close) => {
        const run = (action) => () => {
          close();
          onAction(action, request);
        };
        return (
          <>
            <DropdownItem icon={Eye} onClick={() => { close(); navigate(`${LIST_ROUTE}/${request.id}`); }}>Open brief</DropdownItem>
            {QUOTABLE.has(request.status) && <DropdownItem icon={FileText} onClick={run("quote")}>{request.status === "quoted" ? "Revise quote" : "Build a quote"}</DropdownItem>}
            <DropdownItem icon={UserRound} onClick={run("assign")}>Assign to…</DropdownItem>
            {advance && <DropdownItem icon={ArrowRight} onClick={run("advance")}>{advance[1]}</DropdownItem>}
            <DropdownItem as="a" href={whatsappLink(request.whatsapp_number)} target="_blank" rel="noopener noreferrer" icon={MessageCircle} onClick={close}>
              Message the customer
            </DropdownItem>
            {(CANCELLABLE.has(request.status) || DELETABLE.has(request.status)) && <DropdownDivider />}
            {CANCELLABLE.has(request.status) && <DropdownItem tone="danger" icon={CircleX} onClick={run("decline")}>Decline request</DropdownItem>}
            {DELETABLE.has(request.status) && <DropdownItem tone="danger" icon={Trash2} onClick={run("delete")}>Delete request</DropdownItem>}
          </>
        );
      }}
    </Dropdown>
  );
}

function RequestTable({ items, isLoading, error, reload, sort, onSort, onAction }) {
  const colSpan = WIG_COLUMNS.length + 1;
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[960px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#f0f1f3] bg-[#fcfcfc]">
            {WIG_COLUMNS.map((column) => (
              <SortHeader key={column.key} column={column} sort={sort} onSort={onSort} />
            ))}
            <th scope="col" className="w-[50px]"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr><td colSpan={colSpan} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading requests…</td></tr>
          ) : error ? (
            <tr><td colSpan={colSpan} className="px-4 py-16 text-center text-[14px] text-[#cf251f]">{error} <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">Try again</button></td></tr>
          ) : items.length === 0 ? (
            <tr><td colSpan={colSpan} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">No requests match these filters.</td></tr>
          ) : (
            items.map((request) => (
              <tr key={request.id} className="border-b border-[#f0f1f3] align-top text-[12px] font-semibold leading-[1.4] text-[#575f71] hover:bg-[#fcfcfc]">
                <td className="px-3 py-3 whitespace-nowrap">
                  <Link to={`${LIST_ROUTE}/${request.id}`} className="font-mono text-black hover:text-(--primary-color) hover:underline">{request.request_number}</Link>
                  <p className="font-medium text-[#828a9b]">{relativeTime(request.created_at)}</p>
                </td>
                <td className="px-3 py-3">
                  <div className="flex min-w-[180px] items-center gap-[11px]">
                    <Avatar name={request.full_name} />
                    <div className="min-w-0">
                      <p className="max-w-[180px] truncate text-black">{request.full_name}</p>
                      <p className="max-w-[180px] truncate font-medium text-[#828a9b]">{request.customer_email || request.whatsapp_number}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3"><WantsCell request={request} /></td>
                <td className="px-3 py-3"><BudgetCell request={request} /></td>
                <td className="px-3 py-3 whitespace-nowrap">{dayLabel(request.wanted_by)}</td>
                <td className="px-3 py-3"><Pill {...wigStatusPill(request.status)} /></td>
                <td className="px-3 py-3 whitespace-nowrap">{request.assigned_to?.name ?? <span className="font-medium text-[#9fa5b2]">Unassigned</span>}</td>
                <td className="px-2 py-3 text-center"><RequestMenu request={request} onAction={onAction} /></td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function BoardCard({ request, onAction, onDragStart }) {
  const { formatShort: shortMoney } = useAdminMoney();
  return (
    <article
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", request.id);
        event.dataTransfer.effectAllowed = "move";
        onDragStart(request);
      }}
      className="cursor-grab rounded-[4px] border border-[#f0f1f3] bg-white p-3 text-[12px] leading-[1.4] shadow-[0px_1px_1px_rgba(16,24,40,0.05)] active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#f0f1f3] pb-2">
        <Link to={`${LIST_ROUTE}/${request.id}`} className="font-mono font-semibold text-[#667085] hover:text-(--primary-color)">{request.request_number}</Link>
        <RequestMenu request={request} onAction={onAction} />
      </div>
      <p className="pt-2 font-semibold text-black">{request.full_name}</p>
      <p className="font-medium text-[#667085]">{HAIR_PREFERENCES[request.hair_preference] ?? request.hair_preference}</p>
      {specLine(request) && <p className="font-medium text-[#828a9b]">{specLine(request)}</p>}
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-[14px] font-bold text-(--primary-color)">
          {request.quote_amount_ngn ? shortMoney(request.quote_amount_ngn) : BUDGETS[request.budget_range]}
        </p>
        {request.assigned_to && (
          <span title={request.assigned_to.name}><Avatar name={request.assigned_to.name} size="size-6" /></span>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-[#828a9b]">
        <span className="flex items-center gap-1"><CalendarDays className="size-3.5" strokeWidth={1.75} />{request.wanted_by ? dayLabel(request.wanted_by) : "No deadline"}</span>
        <span>{relativeTime(request.created_at)}</span>
      </div>
    </article>
  );
}

// Kanban view. Dropping a card on a column moves it there when the state
// machine allows it; dropping on "Quote sent" opens the quote builder.
function Board({ items, isLoading, error, reload, onAction, onMove }) {
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState("");
  if (isLoading) return <p className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading requests…</p>;
  if (error) {
    return (
      <p className="px-4 py-16 text-center text-[14px] text-[#cf251f]">
        {error} <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">Try again</button>
      </p>
    );
  }
  const declined = items.filter((r) => r.status === "cancelled");
  const canDrop = (column) => {
    if (!dragging || column.statuses.includes(dragging.status)) return false;
    if (column.key === "quote_sent") return QUOTABLE.has(dragging.status);
    return Boolean(column.drop) && dragging.allowed_transitions.includes(column.drop);
  };
  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
        {BOARD_COLUMNS.map((column) => {
          const cards = items.filter((r) => column.statuses.includes(r.status));
          const droppable = canDrop(column);
          return (
            <section
              key={column.key}
              aria-label={column.label}
              onDragOver={(event) => {
                if (!droppable) return;
                event.preventDefault();
                setOver(column.key);
              }}
              onDragLeave={() => setOver((key) => (key === column.key ? "" : key))}
              onDrop={(event) => {
                event.preventDefault();
                setOver("");
                if (droppable) onMove(dragging, column);
                setDragging(null);
              }}
              className={`flex w-[260px] shrink-0 flex-col gap-2 rounded-[4px] border p-2 transition-colors ${
                over === column.key ? "border-(--primary-color) bg-[#faf4eb]" : droppable ? "border-dashed border-[#dadde2] bg-[#fcfcfc]" : "border-[#f0f1f3] bg-[#fcfcfc]"
              }`}
            >
              <h3 className="flex items-center gap-2 px-1 py-1 text-[12px] font-semibold text-black">
                <span className="size-2 rounded-full" style={{ backgroundColor: column.dot }} />
                {column.label}
                <span className="font-medium text-[#828a9b]">{cards.length}</span>
              </h3>
              {cards.length === 0 ? (
                <p className="py-6 text-center text-[12px] font-medium text-[#828a9b]">Nothing here</p>
              ) : (
                cards.map((request) => (
                  <BoardCard key={request.id} request={request} onAction={onAction} onDragStart={setDragging} />
                ))
              )}
            </section>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[4px] border border-[#f0f1f3] px-4 py-3 text-[12px]">
        <span className="font-semibold text-black">Declined</span>
        <span className="font-medium text-[#828a9b]">{declined.length} request{declined.length === 1 ? "" : "s"} not proceeding</span>
        {declined.slice(0, 8).map((r) => (
          <Link key={r.id} to={`${LIST_ROUTE}/${r.id}`} className="font-mono font-semibold text-[#667085] hover:text-(--primary-color)">{r.request_number}</Link>
        ))}
      </div>
    </div>
  );
}

function WigRequests() {
  const { formatShort: shortMoney } = useAdminMoney();
  const { accessToken } = useAdminAuth();
  const staff = useAssignees();
  const [view, setView] = useState("table");
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [assignee, setAssignee] = useState("");
  const [sort, setSort] = useState({ key: "request", direction: "desc" });
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState(null);
  const [dialog, setDialog] = useState(null); // { kind, request }
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const sortParam = `${sort.direction === "desc" ? "-" : ""}${sort.key}`;
  const isBoard = view === "board";
  const filters = {
    q: query.trim() || undefined,
    assignee: assignee || undefined,
    tab: isBoard || tab === "all" ? undefined : tab,
    sort: isBoard ? "-request" : sortParam,
  };
  const { items, total, tab_counts: counts, summary, isLoading, error, reload } = useWigRequests({
    ...filters,
    limit: isBoard ? BOARD_LIMIT : PAGE_SIZE,
    offset: isBoard ? 0 : (page - 1) * PAGE_SIZE,
  });

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const [knownPageCount, setKnownPageCount] = useState(pageCount);
  if (!isLoading && !isBoard && pageCount !== knownPageCount) {
    setKnownPageCount(pageCount);
    if (page > pageCount) setPage(pageCount);
  }

  const resetPage = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const applySort = (key) => {
    setSort((previous) =>
      previous.key === key ? { key, direction: previous.direction === "asc" ? "desc" : "asc" } : { key, direction: ["customer", "assignee", "deadline"].includes(key) ? "asc" : "desc" },
    );
    setPage(1);
  };

  const flash = (value) => {
    setNotice(value);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const fail = (err) => flash({ tone: "error", message: err.message });
  const closeDialog = () => {
    setDialog(null);
    setDialogError("");
    setBusy(false);
  };

  const setStatus = async (request, status) => {
    try {
      await updateAdminWigRequest(request.id, { status }, accessToken);
      flash({ message: `${request.request_number} moved to ${wigStatusLabel(status)}.` });
      reload();
    } catch (err) {
      fail(err);
    }
  };

  const onAction = (action, request) => {
    if (action === "advance") return setStatus(request, WIG_ADVANCE[request.status][0]);
    setDialog({ kind: action, request });
  };

  const onMove = (request, column) => {
    if (column.key === "quote_sent") return setDialog({ kind: "quote", request });
    return setStatus(request, column.drop);
  };

  const confirm = async () => {
    const { kind, request } = dialog;
    setBusy(true);
    setDialogError("");
    try {
      if (kind === "decline") await updateAdminWigRequest(request.id, { status: "cancelled" }, accessToken);
      else await deleteAdminWigRequest(request.id, accessToken);
      flash({ message: `${request.request_number} has been ${kind === "decline" ? "declined" : "deleted"}.` });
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
      downloadCsv(await exportAdminWigRequests({ ...filters, tab: isBoard ? undefined : filters.tab }, accessToken), "zeedara-custom-wig-requests.csv");
    } catch (err) {
      fail(err);
    } finally {
      setIsExporting(false);
    }
  };

  const assigneeLabel =
    assignee === "" ? "All assignees" : assignee === "unassigned" ? "Unassigned" : staff.find((s) => s.id === assignee)?.name ?? "Assignee";
  const toggleCls = (active) =>
    `flex h-8 cursor-pointer items-center gap-1.5 rounded-[2px] px-2.5 text-[12px] font-semibold transition-colors ${
      active ? "bg-white text-black shadow-[0px_1px_2px_rgba(16,24,40,0.08)]" : "text-[#828a9b] hover:text-black"
    }`;

  return (
    <>
      <Seo title="Custom Wig Requests" description="Zeedara admin custom hair requests." noindex />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 leading-[1.4]">
          <h1 className="text-[24px] font-bold text-[#262626]">Custom Wig Request</h1>
          <p className="text-[12px] font-medium text-[#667085]">
            {summary.open_briefs} open brief{summary.open_briefs === 1 ? "" : "s"} · {summary.awaiting_response} need{summary.awaiting_response === 1 ? "s" : ""} a first response
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="View" className="flex rounded-[2px] border border-[#f0f1f3] bg-[#f9fafb] p-1">
            <button type="button" aria-pressed={!isBoard} onClick={() => setView("table")} className={toggleCls(!isBoard)}>
              Table <List className="size-4" strokeWidth={1.75} />
            </button>
            <button type="button" aria-pressed={isBoard} onClick={() => setView("board")} className={toggleCls(isBoard)}>
              Board <LayoutGrid className="size-4" strokeWidth={1.75} />
            </button>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={isExporting}
            className="flex h-10 cursor-pointer items-center justify-center gap-[7px] rounded-[2px] border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-black shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className="size-[17px]" strokeWidth={2} />
            {isExporting ? "Exporting…" : "Export CSV"}
          </button>
        </div>
      </div>

      <Banner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Open pipeline value" value={shortMoney(summary.open_pipeline_ngn)} note={`${summary.open_briefs} active brief${summary.open_briefs === 1 ? "" : "s"}`} icon={Banknote} iconBg="rgba(255,105,0,0.1)" iconColor="#ff6900" />
        <StatCard label="Awaiting response" value={summary.awaiting_response} note="Target: reply within 48 hours" icon={ShoppingCart} iconBg="#eff8ff" iconColor="#2e90fa" />
        <StatCard label="In production" value={summary.in_production} note={`${summary.ready} ready to collect`} icon={Repeat} iconBg="#f4f3ff" iconColor="#7a5af8" />
      </div>

      {!isBoard && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {WIG_TABS.map((option) => (
            <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === tab} onClick={() => resetPage(setTab)(option.key)} />
          ))}
        </div>
      )}

      <div className="min-w-0 border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#f0f1f3] p-4 sm:gap-6">
          <SearchBox value={query} onChange={resetPage(setQuery)} label="Search requests" placeholder="Search by customer, ID or note…" />
          <Dropdown
            label="Assigned to"
            width={220}
            trigger={({ isOpen, toggle, ref }) => <FilterButton label={assigneeLabel} isOpen={isOpen} toggle={toggle} buttonRef={ref} className="min-w-[150px]" />}
          >
            {(close) =>
              [{ id: "", name: "All assignees" }, { id: "unassigned", name: "Unassigned" }, ...staff].map((person) => (
                <DropdownItem key={person.id || "all"} tone="strong" selected={person.id === assignee} onClick={() => { resetPage(setAssignee)(person.id); close(); }}>
                  {person.name}
                </DropdownItem>
              ))
            }
          </Dropdown>
          {isBoard && <p className="ml-auto text-[12px] font-medium text-[#828a9b]">Drag a card between columns to change its stage</p>}
        </div>

        {isBoard ? (
          <Board items={items} isLoading={isLoading} error={error} reload={reload} onAction={onAction} onMove={onMove} />
        ) : (
          <>
            <RequestTable items={items} isLoading={isLoading} error={error} reload={reload} sort={sort} onSort={applySort} onAction={onAction} />
            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
              <p className="text-[12px] font-medium text-[#828a9b]">
                Showing <span className="font-semibold text-black">{total === 0 ? 0 : start + 1}–{Math.min(start + PAGE_SIZE, total)}</span> of{" "}
                <span className="font-semibold text-black">{total}</span>
              </p>
              <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
            </div>
          </>
        )}
      </div>

      {/* Request panel (child route :requestId). It reloads this list and
          raises the page banner through the outlet context. */}
      <Suspense fallback={null}>
        <Outlet context={{ reload, flash }} />
      </Suspense>

      {dialog?.kind === "quote" && (
        <BuildWigQuoteDialog
          request={dialog.request}
          onClose={closeDialog}
          onSaved={(updated, sent) => {
            closeDialog();
            flash(sent ? quoteSentNotice(updated) : { message: `Draft quote saved for ${updated.request_number}.` });
            reload();
          }}
        />
      )}
      {dialog?.kind === "assign" && (
        <AssignDialog
          request={dialog.request}
          staff={staff}
          onClose={closeDialog}
          onSaved={(updated) => {
            closeDialog();
            flash({ message: `${updated.request_number} ${updated.assigned_to ? `assigned to ${updated.assigned_to.name}` : "is now unassigned"}.` });
            reload();
          }}
        />
      )}
      {(dialog?.kind === "decline" || dialog?.kind === "delete") && (
        <ConfirmDialog
          title={dialog.kind === "decline" ? "Decline this request?" : "Delete this request?"}
          body={
            dialog.kind === "decline"
              ? `${dialog.request.request_number} for ${dialog.request.full_name} will move to Declined. The customer sees it as cancelled.`
              : `${dialog.request.request_number} for ${dialog.request.full_name} will be removed permanently, for staff and the customer.`
          }
          confirmLabel={dialog.kind === "decline" ? "Decline request" : "Delete request"}
          busy={busy}
          error={dialogError}
          onClose={closeDialog}
          onConfirm={confirm}
        />
      )}
    </>
  );
}

export default WigRequests;
