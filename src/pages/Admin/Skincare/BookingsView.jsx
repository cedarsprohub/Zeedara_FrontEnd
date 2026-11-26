import { useState } from "react";
import { Link, Outlet, useNavigate, useOutletContext } from "react-router-dom";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import Pagination from "../../../components/admin/Pagination";
import { CountTab } from "../../../components/admin/AdminUi";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { Avatar, Tag } from "./ClinicUi";
import { useBookingsTable } from "./useClinicData";
import {
  BASE_PATH,
  COLUMNS,
  PAGE_SIZE,
  STATUS_TABS,
  formatClock,
  formatDay,
  paymentTag,
  skinTypeLabel,
  statusTag,
} from "./data";

// The All bookings tab: every consultation request, with status tabs,
// search, server-side sorting on every column and paging. A row opens the
// booking panel at bookings/:id over the table.
function BookingsView() {
  const { format: formatAmount } = useAdminMoney();
  const context = useOutletContext();
  const { version, tableFilters, setTableFilters } = context;
  const { q: query, status, sort } = tableFilters;
  const navigate = useNavigate();
  const [page, setPage] = useState(1);

  const setFilter = (patch) => {
    setTableFilters((previous) => ({ ...previous, ...patch }));
    setPage(1);
  };
  const applySort = (key) =>
    setFilter({
      sort:
        sort.key === key
          ? { key, direction: sort.direction === "asc" ? "desc" : "asc" }
          : { key, direction: ["customer", "skin_type", "service", "therapist"].includes(key) ? "asc" : "desc" },
    });

  const { items, total, tab_counts: counts, isLoading, error } = useBookingsTable(
    {
      q: query.trim(),
      status,
      sort: `${sort.direction === "desc" ? "-" : ""}${sort.key}`,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    },
    version,
  );

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const [knownPageCount, setKnownPageCount] = useState(pageCount);
  if (!isLoading && pageCount !== knownPageCount) {
    setKnownPageCount(pageCount);
    if (page > pageCount) setPage(pageCount);
  }

  const open = (id) => navigate(`${BASE_PATH}/bookings/${id}`);

  return (
    <>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {STATUS_TABS.map((option) => (
          <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === status} onClick={() => setFilter({ status: option.key })} />
        ))}
      </div>

      <div className="min-w-0 border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#f0f1f3] p-4">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 border border-[#dadde2] px-[13px] focus-within:border-(--primary-color) sm:max-w-[312px]">
            <Search className="size-5 shrink-0 text-[#9fa5b2]" strokeWidth={1.75} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search bookings"
              placeholder="Name, email, phone or SC number…"
              value={query}
              onChange={(event) => setFilter({ q: event.target.value })}
              className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
            />
          </label>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[1220px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#f0f1f3] bg-[#fcfcfc]">
                {COLUMNS.map((column) => {
                  const isSorted = sort.key === column.key;
                  return (
                    <th key={column.key} scope="col" aria-sort={isSorted ? (sort.direction === "asc" ? "ascending" : "descending") : undefined} className={`px-3 py-[11px] first:pl-4 ${column.align === "right" ? "text-right" : ""}`}>
                      <button type="button" onClick={() => applySort(column.key)} className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[12px] font-semibold leading-[1.4] hover:text-[#262626] ${isSorted ? "text-[#262626]" : "text-[#667085]"}`}>
                        {column.label}
                        <ChevronDown className={`size-4 transition-transform ${isSorted && sort.direction === "asc" ? "rotate-180" : ""}`} strokeWidth={1.75} />
                      </button>
                    </th>
                  );
                })}
                <th scope="col" className="w-[44px]"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading bookings…</td></tr>
              ) : error ? (
                <tr><td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-[14px] text-[#cf251f]">{error}</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={COLUMNS.length + 1} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">No bookings match these filters.</td></tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id} onClick={() => open(row.id)} className="cursor-pointer border-b border-[#f0f1f3] text-[12px] font-semibold leading-[1.4] text-[#575f71] hover:bg-[#fcfcfc]">
                    <td className="py-3 pr-3 pl-4 whitespace-nowrap">
                      <Link to={`${BASE_PATH}/bookings/${row.id}`} onClick={(event) => event.stopPropagation()} className="text-black hover:text-(--primary-color) hover:underline">
                        {row.consultation_number}
                      </Link>
                      <p className="font-medium text-[#828a9b]">{row.concerns.length} concern{row.concerns.length === 1 ? "" : "s"}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex min-w-[180px] items-center gap-[11px]">
                        <Avatar name={row.full_name} />
                        <div className="min-w-0">
                          <p className="max-w-[190px] truncate text-black">{row.full_name}</p>
                          <p className="max-w-[190px] truncate font-medium text-[#828a9b]">{row.customer_email || row.phone_number}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {row.scheduled_date ? (
                        <>
                          <p className="text-black">{formatDay(row.scheduled_date)}</p>
                          <p className="font-medium text-[#828a9b]">{formatClock(row.scheduled_time) || "No time set"}</p>
                        </>
                      ) : (
                        <span className="font-medium text-[#9fa5b2]">Not scheduled</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span className="flex max-w-[180px] items-center gap-1.5">
                        {row.service_colour && <span className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: row.service_colour }} aria-hidden="true" />}
                        <span className="truncate text-black">{row.service_name || "—"}</span>
                      </span>
                      <p className="font-medium text-[#828a9b]">{row.duration_minutes ? `${row.duration_minutes} min` : ""}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {row.therapist_name || <span className="font-medium text-[#9fa5b2]">Unassigned</span>}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">{skinTypeLabel(row.skin_type)}</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap text-black">{formatAmount(row.fee_ngn)}</td>
                    <td className="px-3 py-3"><Tag {...paymentTag(row)} /></td>
                    <td className="px-3 py-3"><Tag {...statusTag(row.status)} /></td>
                    <td className="px-3 py-3 whitespace-nowrap">{formatDay(row.created_at)}</td>
                    <td className="px-2 py-3 text-center text-[#9fa5b2]"><ChevronRight className="inline size-4" strokeWidth={2} /></td>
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

      <Outlet context={context} />
    </>
  );
}

export default BookingsView;
