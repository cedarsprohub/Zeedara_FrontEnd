import { useState } from "react";
import { Download, Search } from "lucide-react";
import Pagination from "../../../components/admin/Pagination";
import Dropdown, { DropdownItem } from "../../../components/admin/Dropdown";
import { FilterButton } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { exportAdminActivity } from "../../../api/admin/staff";
import {
  ACTIVITY_CATEGORY_STYLES,
  ACTIVITY_PAGE_SIZE,
  ACTIVITY_PERIODS,
  downloadCsv,
  formatDateTime,
  fullName,
  relativeTime,
} from "./data";

function CategoryPill({ category }) {
  const style = ACTIVITY_CATEGORY_STYLES[category] ?? ACTIVITY_CATEGORY_STYLES.Other;
  return (
    <span
      className="shrink-0 rounded-full border px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap"
      style={{ backgroundColor: style.bg, borderColor: style.border, color: style.text }}
    >
      {category}
    </span>
  );
}

// A single-choice filter menu: "All" plus one item per option.
function FilterMenu({ label, allLabel, value, options, onChange }) {
  const current = options.find((option) => option.value === value);
  return (
    <Dropdown
      label={label}
      width={220}
      trigger={({ isOpen, toggle, ref }) => (
        <FilterButton
          label={current ? current.label : allLabel}
          isOpen={isOpen}
          toggle={toggle}
          buttonRef={ref}
          className="min-w-[140px] max-w-full"
        />
      )}
    >
      {(close) => (
        <>
          <DropdownItem
            selected={!value}
            onClick={() => {
              onChange("");
              close();
            }}
          >
            {allLabel}
          </DropdownItem>
          {options.map((option) => (
            <DropdownItem
              key={option.value}
              selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                close();
              }}
            >
              {option.label}
            </DropdownItem>
          ))}
        </>
      )}
    </Dropdown>
  );
}

// Filters live in the parent (the tab badge shows the filtered total), so
// this renders the list it's given and reports filter changes upward.
function ActivityLogTab({ data, filters, onFiltersChange, page, onPageChange, exportParams }) {
  const { accessToken } = useAdminAuth();
  const { items, total, categories, actors, isLoading, error, reload } = data;
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const pageCount = Math.max(1, Math.ceil(total / ACTIVITY_PAGE_SIZE));
  const start = (page - 1) * ACTIVITY_PAGE_SIZE;
  const change = (patch) => onFiltersChange({ ...filters, ...patch });

  const exportLog = async () => {
    setIsExporting(true);
    setExportError("");
    try {
      const csv = await exportAdminActivity(exportParams, accessToken);
      downloadCsv(csv, "zeedara-staff-activity-log.csv");
    } catch (err) {
      setExportError(err.message || "Couldn't export the log.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-w-0 border border-[#f0f1f3] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0f1f3] p-4">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
          <div className="flex h-[39px] w-full max-w-[245px] items-center gap-2 border border-[#f0f1f3] bg-white px-3 focus-within:border-[#dadde2]">
            <Search className="size-4 shrink-0 text-[#9fa5b2]" strokeWidth={2} />
            <input
              type="search"
              aria-label="Search by name, email or action"
              placeholder="Search by name or email"
              value={filters.q}
              onChange={(event) => change({ q: event.target.value })}
              className="min-w-0 flex-1 bg-transparent text-[14px] text-[#262626] placeholder:text-[#9fa5b2] focus:outline-none"
            />
          </div>
          <FilterMenu
            label="Category"
            allLabel="All categories"
            value={filters.category}
            options={categories.map((c) => ({ value: c.key, label: `${c.key} (${c.count})` }))}
            onChange={(category) => change({ category })}
          />
          <FilterMenu
            label="Staff member"
            allLabel="All members"
            value={filters.actorId}
            options={actors.map((a) => ({ value: a.id, label: `${fullName(a)} (${a.count})` }))}
            onChange={(actorId) => change({ actorId })}
          />
          <FilterMenu
            label="Period"
            allLabel="All time"
            value={filters.period === "all" ? "" : filters.period}
            options={ACTIVITY_PERIODS.filter((p) => p.days).map((p) => ({ value: p.key, label: p.label }))}
            onChange={(period) => change({ period: period || "all" })}
          />
        </div>

        <button
          type="button"
          onClick={exportLog}
          disabled={isExporting || total === 0}
          className="flex h-10 cursor-pointer items-center gap-2 border border-[#f0f1f3] bg-white px-4 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#dadde2] hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download className="size-4" strokeWidth={2} />
          {isExporting ? "Exporting…" : "Export log"}
        </button>
      </div>

      {exportError && (
        <p role="alert" className="bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">
          {exportError}
        </p>
      )}

      {isLoading ? (
        <p className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading activity…</p>
      ) : error ? (
        <p className="px-4 py-16 text-center text-[14px] text-[#cf251f]">
          {error}{" "}
          <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">
            Try again
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className="px-4 py-16 text-center text-[14px] text-[#828a9b]">
          No activity matches these filters.
        </p>
      ) : (
        <ul>
          {items.map((entry, index) => (
            <li
              key={entry.id}
              className="flex items-start gap-2.5 border-b border-[#f0f1f3] px-6 py-3 last:border-0"
            >
              <span
                className={`mt-1.5 size-1.5 shrink-0 rounded-full ${
                  index === 0 && page === 1 ? "bg-(--primary-color)" : "bg-[#0f9959]"
                }`}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14px] font-semibold text-[#262626]">
                    {fullName(entry.actor)} {entry.summary}
                  </p>
                  <CategoryPill category={entry.category} />
                </div>
                <p className="text-[12px] font-medium text-[#828a9b]">
                  {formatDateTime(entry.created_at)} · {relativeTime(entry.created_at)}
                  {entry.ip_address && (
                    <>
                      {" "}· <span className="font-mono">{entry.ip_address}</span>
                    </>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#f0f1f3] px-4 py-4">
        <p className="text-[14px] text-[#667085]">
          Showing{" "}
          <span className="font-semibold text-[#262626]">
            {total === 0 ? 0 : start + 1}–{Math.min(start + ACTIVITY_PAGE_SIZE, total)}
          </span>{" "}
          of <span className="font-semibold text-[#262626]">{total}</span>
        </p>

        <Pagination page={page} pageCount={pageCount} onPageChange={onPageChange} />
      </div>
    </div>
  );
}

export default ActivityLogTab;
