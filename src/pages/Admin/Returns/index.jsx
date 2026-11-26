import { Suspense, lazy, useState } from "react";
import { Link, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Banknote, CircleCheck, CircleX, Clock, PackageOpen, RotateCcw, TriangleAlert } from "lucide-react";
import Seo from "../../../components/shared/Seo";
import { CountTab, Pill, StatCard } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { toAmount } from "../../../utils/formatCurrency";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import MoneyNote from "../../../components/admin/MoneyNote";
import { formatDate, relativeTime } from "../Customers/data";
import { downloadText } from "../Orders/printDocuments";
import { exportAdminRefunds, exportAdminReturns, listAdminRefundTable, listAdminReturnTable } from "../../../api/admin/returns";
import { CustomerCell, ExportButton, Notice, PeriodMenu, RowOpen, TableCard } from "./common";
import { PAGE_SIZE, useListState, useTableData } from "./listing";
import {
  REFUNDS_EMPTY,
  REFUND_COLUMNS,
  REFUND_TABS,
  RETURNS_EMPTY,
  RETURN_COLUMNS,
  RETURN_TABS,
  refundPill,
  returnPill,
} from "./data";

const ReturnPanel = lazy(() => import("./ReturnPanel"));
const RefundPanel = lazy(() => import("./RefundPanel"));

const DAY = 24 * 60 * 60 * 1000;
const dateLabel = (value) => (Date.now() - new Date(value).getTime() < 2 * DAY ? relativeTime(value) : formatDate(value));
const METHODS = { manual: "Manual", paystack: "Paystack" };

// Page title + the Returns / Refunds switch + period and export.
function Header({ subtitle, period, onPeriod, onExport, isExporting }) {
  const onRefunds = useLocation().pathname.startsWith("/admin/returns/refunds");
  const tabCls = (isActive) =>
    `-mb-px border-b-2 px-1 pb-2.5 text-[14px] font-semibold transition-colors ${
      isActive ? "border-(--primary-color) text-(--primary-color)" : "border-transparent text-[#667085] hover:text-black"
    }`;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 leading-[1.4]">
          <h1 className="text-[24px] font-bold text-[#262626]">Returns &amp; Refunds</h1>
          <p className="text-[12px] font-medium text-[#667085]">{subtitle}</p>
          <MoneyNote className="pt-1" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PeriodMenu period={period} onChange={onPeriod} />
          <ExportButton onClick={onExport} busy={isExporting} />
        </div>
      </div>
      <nav aria-label="Returns and refunds" className="flex gap-6 border-b border-[#eaecf0]">
        <Link to="/admin/returns" aria-current={onRefunds ? undefined : "page"} className={tabCls(!onRefunds)}>Returns</Link>
        <Link to="/admin/returns/refunds" aria-current={onRefunds ? "page" : undefined} className={tabCls(onRefunds)}>Refunds</Link>
      </nav>
    </>
  );
}

function useExport(exporter, filters, filename) {
  const { accessToken } = useAdminAuth();
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");
  const run = async () => {
    setIsExporting(true);
    setError("");
    try {
      downloadText(await exporter(filters, accessToken), filename);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsExporting(false);
    }
  };
  return { run, isExporting, error };
}

function ReturnsView() {
  const { format: formatAmount, formatShort } = useAdminMoney();
  const list = useListState({ key: "requested", direction: "desc" }, ["order", "customer", "reason"]);
  const { items, total, summary, tab_counts: counts, isLoading, error, reload } = useTableData(
    listAdminReturnTable,
    { ...list.filters, limit: PAGE_SIZE, offset: (list.page - 1) * PAGE_SIZE },
    RETURNS_EMPTY,
  );
  const exporter = useExport(exportAdminReturns, list.filters, "zeedara-returns.csv");

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Returns" description="Zeedara admin returns and refunds." noindex />
      <Header
        subtitle={`${counts.all.toLocaleString("en-NG")} return request${counts.all === 1 ? "" : "s"} in view · ${summary.pending} awaiting a decision`}
        period={list.period}
        onPeriod={list.setPeriod}
        onExport={exporter.run}
        isExporting={exporter.isExporting}
      />
      <Notice error={exporter.error} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Awaiting decision" value={summary.pending} note="New return requests" icon={Clock} iconBg="#fffaeb" iconColor="#f79009" />
        <StatCard label="Approved" value={summary.approved} note={`${summary.awaiting_refund} still to refund`} icon={CircleCheck} iconBg="#eefeec" iconColor="#0f9959" />
        <StatCard label="Rejected" value={summary.rejected} note="Declined requests" icon={CircleX} iconBg="#fef3f2" iconColor="#cf251f" />
        <StatCard label="Returned value" value={formatShort(summary.value_ngn)} note={`${formatShort(summary.refunded_ngn)} refunded`} icon={PackageOpen} iconBg="rgba(255,105,0,0.1)" iconColor="#ff6900" />
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {RETURN_TABS.map((option) => (
          <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === list.tab} onClick={() => list.setTab(option.key)} />
        ))}
      </div>

      <TableCard
        searchLabel="Search returns"
        placeholder="Order number, customer or reason…"
        query={list.query}
        onQuery={list.setQuery}
        columns={RETURN_COLUMNS}
        sort={list.sort}
        onSort={list.applySort}
        rows={items}
        isLoading={isLoading}
        error={error}
        reload={reload}
        noun="returns"
        total={total}
        page={list.page}
        onPage={list.setPage}
        renderRow={(row) => (
          <tr key={row.id} className="border-b border-[#f0f1f3] text-[12px] font-semibold leading-[1.4] text-[#575f71] hover:bg-[#fcfcfc]">
            <td className="py-3 pr-3 pl-4 whitespace-nowrap">
              <Link to={`/admin/returns/${row.id}`} className="text-black hover:text-(--primary-color) hover:underline">{row.order_number}</Link>
              <p className="font-medium text-[#828a9b]">
                <Link to={`/admin/orders/${row.order_id}`} className="hover:underline">View order</Link>
              </p>
            </td>
            <td className="px-3 py-3"><CustomerCell name={row.customer_name} sub={row.customer_email} /></td>
            <td className="px-3 py-3 whitespace-nowrap">{row.units} unit{row.units === 1 ? "" : "s"}</td>
            <td className="px-3 py-3 text-right whitespace-nowrap text-black">
              {formatAmount(row.value_ngn)}
              {toAmount(row.refunded_ngn) > 0 && <p className="font-medium text-[#0f9959]">{formatAmount(row.refunded_ngn)} refunded</p>}
            </td>
            <td className="px-3 py-3"><p className="max-w-[200px] truncate" title={row.reason}>{row.reason}</p></td>
            <td className="px-3 py-3"><Pill {...returnPill(row.status)} /></td>
            <td className="px-3 py-3 whitespace-nowrap">{dateLabel(row.created_at)}</td>
            <td className="px-2 py-3 text-center"><RowOpen to={`/admin/returns/${row.id}`} label={`Open return for ${row.order_number}`} /></td>
          </tr>
        )}
      />

      <Suspense fallback={null}>
        <Outlet context={{ reload }} />
      </Suspense>
    </div>
  );
}

function RefundsView() {
  const { format: formatAmount, formatShort } = useAdminMoney();
  const list = useListState({ key: "created", direction: "desc" }, ["order", "customer", "method", "reason"]);
  const { items, total, summary, tab_counts: counts, isLoading, error, reload } = useTableData(
    listAdminRefundTable,
    { ...list.filters, limit: PAGE_SIZE, offset: (list.page - 1) * PAGE_SIZE },
    REFUNDS_EMPTY,
  );
  const exporter = useExport(exportAdminRefunds, list.filters, "zeedara-refunds.csv");

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Refunds" description="Zeedara admin returns and refunds." noindex />
      <Header
        subtitle={`${counts.all.toLocaleString("en-NG")} refund${counts.all === 1 ? "" : "s"} in view · ${summary.pending} pending`}
        period={list.period}
        onPeriod={list.setPeriod}
        onExport={exporter.run}
        isExporting={exporter.isExporting}
      />
      <Notice error={exporter.error} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Refunded" value={formatShort(summary.refunded_ngn)} note={`${summary.completed} completed`} icon={Banknote} iconBg="rgba(255,105,0,0.1)" iconColor="#ff6900" />
        <StatCard label="Pending amount" value={formatShort(summary.pending_ngn)} note="Raised, not yet paid out" icon={RotateCcw} iconBg="#eff8ff" iconColor="#2e90fa" />
        <StatCard label="Pending" value={summary.pending} note="Awaiting completion" icon={Clock} iconBg="#fffaeb" iconColor="#f79009" />
        <StatCard label="Failed" value={summary.failed} note="Need another attempt" icon={TriangleAlert} iconBg="#fef3f2" iconColor="#cf251f" />
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {REFUND_TABS.map((option) => (
          <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === list.tab} onClick={() => list.setTab(option.key)} />
        ))}
      </div>

      <TableCard
        searchLabel="Search refunds"
        placeholder="Order number, customer or payment ref…"
        query={list.query}
        onQuery={list.setQuery}
        columns={REFUND_COLUMNS}
        sort={list.sort}
        onSort={list.applySort}
        rows={items}
        isLoading={isLoading}
        error={error}
        reload={reload}
        noun="refunds"
        total={total}
        page={list.page}
        onPage={list.setPage}
        renderRow={(row) => (
          <tr key={row.id} className="border-b border-[#f0f1f3] text-[12px] font-semibold leading-[1.4] text-[#575f71] hover:bg-[#fcfcfc]">
            <td className="py-3 pr-3 pl-4 whitespace-nowrap">
              <Link to={`/admin/returns/refunds/${row.id}`} className="text-black hover:text-(--primary-color) hover:underline">{row.order_number}</Link>
              <p className="font-medium text-[#828a9b]">
                <Link to={`/admin/orders/${row.order_id}`} className="hover:underline">View order</Link>
                {row.return_request_id && (
                  <>
                    {" · "}
                    <Link to={`/admin/returns/${row.return_request_id}`} className="hover:underline">Return</Link>
                  </>
                )}
              </p>
            </td>
            <td className="px-3 py-3"><CustomerCell name={row.customer_name} sub={row.customer_email} /></td>
            <td className="px-3 py-3 text-right whitespace-nowrap text-black">{formatAmount(row.amount_ngn)}</td>
            <td className="px-3 py-3 whitespace-nowrap">{METHODS[row.method] ?? row.method}</td>
            <td className="px-3 py-3"><p className="max-w-[200px] truncate" title={row.reason}>{row.reason}</p></td>
            <td className="px-3 py-3"><Pill {...refundPill(row.status)} /></td>
            <td className="px-3 py-3 whitespace-nowrap">{dateLabel(row.created_at)}</td>
            <td className="px-2 py-3 text-center"><RowOpen to={`/admin/returns/refunds/${row.id}`} label={`Open refund for ${row.order_number}`} /></td>
          </tr>
        )}
      />

      <Suspense fallback={null}>
        <Outlet context={{ reload }} />
      </Suspense>
    </div>
  );
}

// /admin/returns(/:returnId) and /admin/returns/refunds(/:refundId). Each
// list stays mounted while its panel slides over it.
function AdminReturns() {
  return (
    <Routes>
      <Route path="refunds" element={<RefundsView />}>
        <Route index element={null} />
        <Route path=":refundId" element={<RefundPanel />} />
      </Route>
      <Route element={<ReturnsView />}>
        <Route index element={null} />
        <Route path=":returnId" element={<ReturnPanel />} />
      </Route>
    </Routes>
  );
}

export default AdminReturns;
