import { useState } from "react";
import { Link, Route, Routes, useNavigate, useSearchParams } from "react-router-dom";
import {
  ChartLine,
  ChevronDown,
  Copy,
  Download,
  Gift,
  HandCoins,
  MoreVertical,
  Pause,
  PencilLine,
  Percent,
  Play,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import Seo from "../../../components/shared/Seo";
import Pagination from "../../../components/admin/Pagination";
import Dropdown, { DropdownDivider, DropdownItem } from "../../../components/admin/Dropdown";
import { CountTab, Pill, StatCard } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import MoneyNote from "../../../components/admin/MoneyNote";
import { deleteAdminCoupon, exportAdminCoupons, updateAdminCoupon } from "../../../api/admin/coupons";
import { downloadText } from "../Orders/printDocuments";
import CouponFormPanel from "./CouponFormPanel";
import CouponOrdersPanel from "./CouponOrdersPanel";
import { DeleteCouponDialog } from "./DeleteCouponDialog";
import { useCouponsData } from "./useCouponsData";
import {
  COLUMNS,
  PAGE_SIZE,
  TABS,
  appliesToLabel,
  formatCount,
  minSpendLabel,
  rewardLabel,
  runsLabel,
  shortDate,
  statusNote,
  statusPill,
} from "./data";

// The dashed monospace chip a code is shown in, here and in the edit panel.
function CodeChip({ code }) {
  return (
    <span className="inline-block rounded-[4px] border border-dashed border-[#dadde2] bg-[#f0f1f3] px-2 py-[3px] font-mono text-[12px] font-semibold leading-[18px] whitespace-nowrap text-[#48505e]">
      {code}
    </span>
  );
}

function UsageBar({ used, max, height = 5 }) {
  const percent = max ? Math.min(100, (used / max) * 100) : 0;
  return (
    <div className="w-full overflow-hidden rounded-full bg-[#f0f1f3]" style={{ height }}>
      <div className="h-full rounded-full bg-(--primary-color)" style={{ width: `${percent}%` }} />
    </div>
  );
}

function RowMenu({ coupon, onCopy, onToggle, onDelete }) {
  const navigate = useNavigate();
  return (
    <Dropdown
      align="right"
      width={212}
      label={`Options for ${coupon.code}`}
      trigger={({ isOpen, toggle, ref }) => (
        <button ref={ref} type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={isOpen} aria-label={`More options for ${coupon.code}`} className="flex size-8 cursor-pointer items-center justify-center rounded text-[#48505e] transition-colors hover:bg-[#f0f1f3] hover:text-black">
          <MoreVertical className="size-5" strokeWidth={2} />
        </button>
      )}
    >
      {(close) => (
        <>
          <DropdownItem as={Link} to={`/admin/coupons/${coupon.id}/edit`} icon={PencilLine} onClick={close}>Edit discount</DropdownItem>
          <DropdownItem icon={Copy} onClick={() => { close(); onCopy(coupon); }}>Copy code</DropdownItem>
          <DropdownItem icon={ShoppingCart} onClick={() => { close(); navigate(`/admin/coupons/${coupon.id}/orders`); }}>View orders using it</DropdownItem>
          <DropdownItem icon={coupon.is_active ? Pause : Play} onClick={() => { close(); onToggle(coupon); }}>
            {coupon.is_active ? "Pause code" : "Switch back on"}
          </DropdownItem>
          <DropdownDivider />
          <DropdownItem tone="danger" icon={Trash2} onClick={() => { close(); onDelete(coupon); }}>Delete coupon</DropdownItem>
        </>
      )}
    </Dropdown>
  );
}

// "Redemptions by code" / "Usage against limit" cards under the table.
function InsightCard({ title, subtitle, rows, empty, renderValue, barFor, valueWidth }) {
  return (
    <section className="flex min-w-0 flex-1 flex-col rounded-[12px] border-[0.667px] border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
      <header className="border-b-[0.667px] border-[#f0f1f3] px-[18px] py-4 leading-[1.4]">
        <h3 className="text-[14px] font-semibold text-black">{title}</h3>
        {subtitle && <p className="text-[12px] font-medium text-[#667085]">{subtitle}</p>}
      </header>
      <div className="p-[18px]">
        {rows.length === 0 ? (
          <p className="py-6 text-center text-[12px] font-medium text-[#828a9b]">{empty}</p>
        ) : (
          rows.map((row) => (
            <div key={row.id} className="grid items-center gap-[11px] py-[7px]" style={{ gridTemplateColumns: `minmax(0,118px) minmax(0,1.5fr) ${valueWidth}px` }}>
              <Link to={`/admin/coupons/${row.id}/edit`} className="min-w-0 truncate hover:opacity-80"><CodeChip code={row.code} /></Link>
              <UsageBar {...barFor(row)} height={7} />
              <div className="flex items-center justify-end gap-1 text-[12px] font-semibold whitespace-nowrap">{renderValue(row)}</div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function CouponsList() {
  const { accessToken } = useAdminAuth();
  const { format: formatAmount } = useAdminMoney();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState("all");
  // `?q=` (e.g. from the topbar search) seeds the search box.
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [sort, setSort] = useState({ key: "created", direction: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(() => new Set());
  const [deleting, setDeleting] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const sortParam = `${sort.direction === "desc" ? "-" : ""}${sort.key}`;
  const filters = { q: query.trim(), tab, sort: sortParam };
  const {
    items, total, summary, tab_counts: counts, top_redemptions: topRedemptions,
    usage_against_limit: usageAgainstLimit, isLoading, error, reload,
  } = useCouponsData({ ...filters, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });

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
        : { key, direction: key === "code" || key === "status" ? "asc" : "desc" },
    );
    setPage(1);
  };

  const flash = (message, isError = false) => {
    setNotice(isError ? "" : message);
    setActionError(isError ? message : "");
  };

  const allVisibleSelected = items.length > 0 && items.every((row) => selected.has(row.id));
  const toggleAll = () =>
    setSelected((previous) => {
      const next = new Set(previous);
      items.forEach((row) => (allVisibleSelected ? next.delete(row.id) : next.add(row.id)));
      return next;
    });
  const toggleOne = (id) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const copyCode = async (coupon) => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      flash(`${coupon.code} copied to the clipboard.`);
    } catch {
      flash("Couldn't reach the clipboard — select the code and copy it instead.", true);
    }
  };

  const setActive = async (ids, isActive) => {
    try {
      await Promise.all(ids.map((id) => updateAdminCoupon(id, { is_active: isActive }, accessToken)));
      flash(`${ids.length} code${ids.length === 1 ? "" : "s"} ${isActive ? "switched on" : "paused"}.`);
      setSelected(new Set());
    } catch (err) {
      flash(err.message, true);
    } finally {
      reload();
    }
  };

  const confirmDelete = async () => {
    await deleteAdminCoupon(deleting.id, accessToken);
    flash(`${deleting.code} deleted.`);
    setSelected((previous) => {
      const next = new Set(previous);
      next.delete(deleting.id);
      return next;
    });
    setDeleting(null);
    reload();
  };

  const exportCsv = async () => {
    setIsExporting(true);
    try {
      const csv = await exportAdminCoupons(
        { q: filters.q || undefined, tab: tab === "all" ? undefined : tab, sort: sortParam },
        accessToken,
      );
      downloadText(csv, "zeedara-coupons.csv");
    } catch (err) {
      flash(err.message, true);
    } finally {
      setIsExporting(false);
    }
  };

  const onPanelSaved = (message) => {
    flash(message);
    reload();
  };

  const subtitle = `${formatCount(summary.active_codes)} active code${summary.active_codes === 1 ? "" : "s"} · ${formatCount(summary.total_redemptions)} total redemption${summary.total_redemptions === 1 ? "" : "s"}`;
  const maxRedeemed = Math.max(1, ...topRedemptions.map((row) => row.used_count));

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Coupons" description="Zeedara admin coupons." noindex />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 leading-[1.4]">
          <h1 className="text-[24px] font-bold text-[#262626]">Coupons</h1>
          <p className="text-[12px] font-medium text-[#667085]">{subtitle}</p>
          <MoneyNote className="pt-1" />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            disabled={isExporting}
            className="flex h-10 cursor-pointer items-center justify-center gap-[7px] rounded-[2px] border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-black shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className="size-[17px]" strokeWidth={2} />
            {isExporting ? "Exporting…" : "Export CSV"}
          </button>
          <Link
            to="/admin/coupons/new"
            className="flex h-10 items-center justify-center gap-2 rounded-[2px] bg-(--primary-color) px-3 text-[14px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Plus className="size-5" strokeWidth={2} />
            Create coupon
          </Link>
        </div>
      </div>

      {(notice || actionError) && (
        <p role={actionError ? "alert" : "status"} className={`px-4 py-3 text-[13px] font-medium ${actionError ? "bg-[#fae9e9] text-[#cf251f]" : "bg-[#eefeec] text-[#0f9959]"}`}>
          {actionError || notice}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Active codes" value={formatCount(summary.active_codes)} icon={Percent} iconBg="rgba(255,105,0,0.1)" iconColor="#ff6900" />
        <StatCard label="Total redemptions" value={formatCount(summary.total_redemptions)} note="across all campaigns" icon={Gift} iconBg="#eff8ff" iconColor="#2e90fa" />
        <StatCard label="Discounts" value={formatAmount(summary.discount_total)} note="from recorded orders" icon={HandCoins} iconBg="#f4f3ff" iconColor="#7a5af8" />
        <StatCard label="Average discount" value={formatAmount(summary.average_discount)} note="per redemption" icon={ChartLine} iconBg="#eefeec" iconColor="#0f9959" />
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {TABS.map((option) => (
          <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === tab} onClick={() => resetPage(setTab)(option.key)} />
        ))}
      </div>

      <div className="min-w-0 border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#f0f1f3] p-4 sm:gap-6">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 border border-[#dadde2] px-[13px] focus-within:border-(--primary-color) sm:max-w-[254px]">
            <Search className="size-5 shrink-0 text-[#9fa5b2]" strokeWidth={1.75} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search coupons"
              placeholder="Search code or description…"
              value={query}
              onChange={(event) => resetPage(setQuery)(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-[12px] font-medium text-black placeholder:text-[#9fa5b2] focus:outline-none"
            />
          </label>
          {selected.size > 0 && (
            <div className="ml-auto flex flex-wrap items-center gap-3 text-[12px] font-semibold">
              <span className="text-[#865c18]">{selected.size} selected</span>
              <button type="button" onClick={() => setActive([...selected], false)} className="cursor-pointer text-[#48505e] underline hover:text-black">Pause</button>
              <button type="button" onClick={() => setActive([...selected], true)} className="cursor-pointer text-[#48505e] underline hover:text-black">Switch on</button>
              <button type="button" onClick={() => setSelected(new Set())} className="cursor-pointer text-[#828a9b] underline">clear</button>
            </div>
          )}
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#f0f1f3] bg-[#fcfcfc]">
                <th scope="col" className="w-[32px] py-[11px] pl-2 text-center">
                  <input type="checkbox" aria-label="Select all coupons on this page" checked={allVisibleSelected} onChange={toggleAll} className="size-4 cursor-pointer align-middle accent-(--primary-color)" />
                </th>
                {COLUMNS.map((column) => {
                  const align = column.align === "right" ? "text-right" : "";
                  if (column.sortable === false) {
                    return (
                      <th key={column.key} scope="col" className={`px-4 py-[11px] text-[12px] font-semibold leading-[1.4] whitespace-nowrap text-[#667085] ${align}`}>
                        {column.label}
                      </th>
                    );
                  }
                  const isSorted = sort.key === column.key;
                  return (
                    <th key={column.key} scope="col" aria-sort={isSorted ? (sort.direction === "asc" ? "ascending" : "descending") : undefined} className={`px-4 py-[11px] ${align}`}>
                      <button type="button" onClick={() => applySort(column.key)} className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[12px] font-semibold leading-[1.4] hover:text-[#262626] ${isSorted ? "text-[#262626]" : "text-[#667085]"}`}>
                        {column.label}
                        <ChevronDown className={`size-4 transition-transform ${isSorted && sort.direction === "asc" ? "rotate-180" : ""}`} strokeWidth={1.75} />
                      </button>
                    </th>
                  );
                })}
                <th scope="col" className="w-[48px]"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={COLUMNS.length + 2} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading coupons…</td></tr>
              ) : error ? (
                <tr><td colSpan={COLUMNS.length + 2} className="px-4 py-16 text-center text-[14px] text-[#cf251f]">{error} <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">Try again</button></td></tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length + 2} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">
                    {counts.all === 0 && !filters.q ? (
                      <>No coupons yet. <Link to="/admin/coupons/new" className="font-semibold text-(--primary-color) underline">Create the first one</Link></>
                    ) : (
                      "No coupons match these filters."
                    )}
                  </td>
                </tr>
              ) : (
                items.map((coupon) => {
                  const isSelected = selected.has(coupon.id);
                  const minSpend = minSpendLabel(coupon);
                  return (
                    <tr key={coupon.id} className={`border-b border-[#f0f1f3] text-[12px] font-semibold leading-[1.4] text-[#575f71] ${isSelected ? "bg-[#faf4eb]" : "hover:bg-[#fcfcfc]"}`}>
                      <td className="py-3 pl-2 text-center">
                        <input type="checkbox" aria-label={`Select ${coupon.code}`} checked={isSelected} onChange={() => toggleOne(coupon.id)} className="size-4 cursor-pointer align-middle accent-(--primary-color)" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-2">
                            <Link to={`/admin/coupons/${coupon.id}/edit`} className="hover:opacity-80"><CodeChip code={coupon.code} /></Link>
                            <button type="button" onClick={() => copyCode(coupon)} aria-label={`Copy ${coupon.code}`} title="Copy code" className="flex size-5 cursor-pointer items-center justify-center text-[#9fa5b2] transition-colors hover:text-(--primary-color)">
                              <Copy className="size-4" strokeWidth={1.75} />
                            </button>
                          </div>
                          {coupon.description && <p className="max-w-[220px] truncate font-medium text-[#828a9b]">{coupon.description}</p>}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{rewardLabel(coupon)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex h-[25px] items-center rounded-lg border border-[#f0f1f3] bg-[#fcfcfc] px-[9px] whitespace-nowrap text-[#667085]">{appliesToLabel(coupon)}</span>
                          {minSpend && <span className="text-[10px] text-[#575f71]">{minSpend}</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="ml-auto flex w-[109px] min-w-[96px] flex-col items-stretch">
                          <p className="text-right whitespace-nowrap">
                            <span className="text-black">{formatCount(coupon.used_count)}</span>{" "}
                            <span className="text-[#667085]">/ {coupon.max_uses ? formatCount(coupon.max_uses) : "∞"}</span>
                          </p>
                          {coupon.max_uses ? <div className="pt-[5px]"><UsageBar used={coupon.used_count} max={coupon.max_uses} /></div> : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-black">
                        {shortDate(coupon.starts_at)}
                        <p className="font-medium text-[#828a9b]">{coupon.ends_at ? `to ${shortDate(coupon.ends_at, true)}` : "no end date"}</p>
                      </td>
                      <td className="px-4 py-3" title={runsLabel(coupon)}>
                        <div className="flex flex-col items-start gap-1">
                          <Pill {...statusPill(coupon.status)} />
                          <span className="text-[10px] font-medium whitespace-nowrap text-[#667085]">{statusNote(coupon)}</span>
                        </div>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <RowMenu coupon={coupon} onCopy={copyCode} onToggle={(row) => setActive([row.id], !row.is_active)} onDelete={setDeleting} />
                      </td>
                    </tr>
                  );
                })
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

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <InsightCard
          title="Redemptions by code"
          rows={topRedemptions}
          empty="No code has been redeemed yet."
          valueWidth={40}
          barFor={(row) => ({ used: row.used_count, max: maxRedeemed })}
          renderValue={(row) => <span className="text-[14px] text-black">{formatCount(row.used_count)}</span>}
        />
        <InsightCard
          title="Usage against limit"
          subtitle="How close each capped code is to exhausting"
          rows={usageAgainstLimit}
          empty="No live code has a usage limit."
          valueWidth={84}
          barFor={(row) => ({ used: row.used_count, max: row.max_uses })}
          renderValue={(row) => (
            <>
              <span className="text-black">{formatCount(row.used_count)}</span>
              <span className="text-[#667085]">/ {formatCount(row.max_uses)}</span>
            </>
          )}
        />
      </div>

      {deleting && <DeleteCouponDialog coupon={deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} />}

      {/* Panels over the list: /admin/coupons/new, /:id/edit, /:id/orders. */}
      <Routes>
        <Route path="new" element={<CouponFormPanel onSaved={onPanelSaved} />} />
        <Route path=":couponId/edit" element={<CouponFormPanel onSaved={onPanelSaved} />} />
        <Route path=":couponId/orders" element={<CouponOrdersPanel />} />
        <Route path="*" element={null} />
      </Routes>
    </div>
  );
}

export default CouponsList;
