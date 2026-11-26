import { Suspense, lazy, useState } from "react";
import { Link, Outlet, Route, Routes } from "react-router-dom";
import { Banknote, CircleCheck, Clock, RotateCcw } from "lucide-react";
import Seo from "../../../components/shared/Seo";
import { CountTab, Pill, StatCard } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { toAmount } from "../../../utils/formatCurrency";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import MoneyNote from "../../../components/admin/MoneyNote";
import { relativeTime, formatDate } from "../Customers/data";
import { downloadText } from "../Orders/printDocuments";
import { exportAdminPayments, listAdminPayments } from "../../../api/admin/payments";
import { CustomerCell, ExportButton, Notice, PeriodMenu, RowOpen, TableCard } from "../Returns/common";
import { PAGE_SIZE, useListState, useTableData } from "../Returns/listing";
import { COLUMNS, EMPTY, TABS, channelLabel, methodLabel, paymentPill } from "./data";

const PaymentPanel = lazy(() => import("./PaymentPanel"));

const DAY = 24 * 60 * 60 * 1000;
const dateLabel = (value) => (Date.now() - new Date(value).getTime() < 2 * DAY ? relativeTime(value) : formatDate(value));

function PaymentsList() {
  const { format: formatAmount, formatShort } = useAdminMoney();
  const { accessToken } = useAdminAuth();
  const list = useListState({ key: "date", direction: "desc" }, ["reference", "order", "customer", "method"]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const { items, total, summary, tab_counts: counts, isLoading, error, reload } = useTableData(
    listAdminPayments,
    { ...list.filters, limit: PAGE_SIZE, offset: (list.page - 1) * PAGE_SIZE },
    EMPTY,
  );

  const exportCsv = async () => {
    setIsExporting(true);
    setExportError("");
    try {
      downloadText(await exportAdminPayments(list.filters, accessToken), "zeedara-payments.csv");
    } catch (err) {
      setExportError(err.message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Payments" description="Zeedara admin payments." noindex />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 leading-[1.4]">
          <h1 className="text-[24px] font-bold text-[#262626]">Payments</h1>
          <p className="text-[12px] font-medium text-[#667085]">
            {counts.all.toLocaleString("en-NG")} transaction{counts.all === 1 ? "" : "s"} in view · {summary.success_rate}% success rate
          </p>
          <MoneyNote className="pt-1" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PeriodMenu period={list.period} onChange={list.setPeriod} label="Created" />
          <ExportButton onClick={exportCsv} busy={isExporting} />
        </div>
      </div>

      <Notice error={exportError} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Collected" value={formatShort(summary.collected_ngn)} note="Successful payments" icon={Banknote} iconBg="rgba(255,105,0,0.1)" iconColor="#ff6900" />
        <StatCard label="Successful" value={summary.successful.toLocaleString("en-NG")} note={`${summary.success_rate}% of settled`} icon={CircleCheck} iconBg="#eefeec" iconColor="#0f9959" />
        <StatCard label="Pending / failed" value={`${summary.pending} / ${summary.failed}`} note="Awaiting or not completed" icon={Clock} iconBg="#fffaeb" iconColor="#f79009" />
        <StatCard label="Refunded" value={formatShort(summary.refunded_ngn)} note="Pending + completed refunds" icon={RotateCcw} iconBg="#fef3f2" iconColor="#cf251f" />
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {TABS.map((option) => (
          <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === list.tab} onClick={() => list.setTab(option.key)} />
        ))}
      </div>

      <TableCard
        searchLabel="Search payments"
        placeholder="Reference, order number or customer…"
        query={list.query}
        onQuery={list.setQuery}
        columns={COLUMNS}
        sort={list.sort}
        onSort={list.applySort}
        rows={items}
        isLoading={isLoading}
        error={error}
        reload={reload}
        noun="payments"
        total={total}
        page={list.page}
        onPage={list.setPage}
        renderRow={(payment) => {
          const channel = channelLabel(payment.channel);
          return (
            <tr key={payment.id} className="border-b border-[#f0f1f3] text-[12px] font-semibold leading-[1.4] text-[#575f71] hover:bg-[#fcfcfc]">
              <td className="py-3 pr-3 pl-4">
                <Link to={`/admin/payments/${payment.id}`} className="block max-w-[200px] truncate font-mono text-[11px] text-black hover:text-(--primary-color) hover:underline" title={payment.reference}>
                  {payment.reference}
                </Link>
              </td>
              <td className="px-3 py-3 whitespace-nowrap">
                <Link to={`/admin/orders/${payment.order_id}`} className="text-black hover:text-(--primary-color) hover:underline">{payment.order_number}</Link>
              </td>
              <td className="px-3 py-3"><CustomerCell name={payment.customer_name} sub={payment.customer_email} /></td>
              <td className="px-3 py-3 text-right whitespace-nowrap text-black">
                {formatAmount(payment.amount_ngn)}
                {toAmount(payment.refunded_ngn) > 0 && <p className="font-medium text-[#b54708]">−{formatAmount(payment.refunded_ngn)} refunded</p>}
              </td>
              <td className="px-3 py-3 whitespace-nowrap">
                {methodLabel(payment.provider)}
                {channel && <p className="font-medium text-[#828a9b]">{channel}</p>}
              </td>
              <td className="px-3 py-3"><Pill {...paymentPill(payment.status)} /></td>
              <td className="px-3 py-3 whitespace-nowrap">{dateLabel(payment.created_at)}</td>
              <td className="px-2 py-3 text-center"><RowOpen to={`/admin/payments/${payment.id}`} label={`Open payment ${payment.reference}`} /></td>
            </tr>
          );
        }}
      />

      <Suspense fallback={null}>
        <Outlet context={{ reload }} />
      </Suspense>
    </div>
  );
}

// /admin/payments and /admin/payments/:paymentId (the panel over the list).
function AdminPayments() {
  return (
    <Routes>
      <Route element={<PaymentsList />}>
        <Route index element={null} />
        <Route path=":paymentId" element={<PaymentPanel />} />
      </Route>
    </Routes>
  );
}

export default AdminPayments;
