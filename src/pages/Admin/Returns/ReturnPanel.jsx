import { useCallback, useId, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { Check, ChevronRight, ExternalLink, RotateCcw, X } from "lucide-react";
import { Pill } from "../../../components/admin/AdminUi";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { toAmount } from "../../../utils/formatCurrency";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { decideAdminReturn, getAdminReturnDetail } from "../../../api/admin/returns";
import { statusPill } from "../Orders/data";
import { ConfirmDialog, CustomerSection, Facts, Notice, PanelHeader, RefundDialog, Section } from "./common";
import { dateTime, primaryBtn, useModal, usePanelData } from "./listing";
import { refundPill, returnPill } from "./data";

const METHODS = { manual: "Manual", paystack: "Paystack" };

function ItemsSection({ detail }) {
  const { format: formatAmount } = useAdminMoney();
  return (
    <Section title="Returned items" aside={<span className="font-medium text-[#575f71]">{detail.units} unit{detail.units === 1 ? "" : "s"} · {formatAmount(detail.value_ngn)}</span>}>
      <ul>
        {detail.items.map((item) => (
          <li key={item.order_item_id} className="flex gap-3 border-b border-[#f0f1f3] px-4 py-3 text-[12px] leading-[1.4] last:border-0">
            {item.image_url ? (
              <img src={item.image_url} alt="" className="size-12 shrink-0 rounded-[2px] border border-[#f0f1f3] object-cover" />
            ) : (
              <span className="size-12 shrink-0 rounded-[2px] bg-[#f0f1f3]" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-black">{item.product_name}</p>
              <p className="font-medium text-[#828a9b]">{item.variant_name} · {item.sku}</p>
              {item.reason && <p className="mt-1 font-medium text-[#575f71]">“{item.reason}”</p>}
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold text-black">{formatAmount(item.value_ngn)}</p>
              <p className="font-medium text-[#828a9b]">
                {item.quantity} of {item.ordered_quantity} × {formatAmount(item.unit_price_ngn)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// The return panel at /admin/returns/:returnId: approve/reject with a reason,
// then raise the refund.
function ReturnPanel() {
  const { format: formatAmount } = useAdminMoney();
  const { returnId } = useParams();
  const navigate = useNavigate();
  const { reload: reloadList } = useOutletContext() ?? {};
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const { data: detail, error, refresh } = usePanelData(getAdminReturnDetail, returnId, "This return request doesn't exist.");
  const [dialog, setDialog] = useState(null); // "approve" | "reject" | "refund"
  const [notice, setNotice] = useState("");

  const onClosed = useCallback(() => navigate("/admin/returns"), [navigate]);
  const { isShown, close } = useSlideOver(onClosed);
  const closeRef = useModal(close, !dialog);

  const changed = (message) => {
    setDialog(null);
    setNotice(message);
    refresh();
    reloadList?.();
  };

  const decide = (decision) => async (reason) => {
    await decideAdminReturn(detail.id, decision, reason, accessToken);
    changed(decision === "approve" ? "Return approved. The customer has been notified." : "Return rejected. The customer has been notified.");
  };

  return (
    <>
      <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={680}>
        <PanelHeader
          titleId={titleId}
          title={detail ? `Return · ${detail.order.order_number}` : error ? "Return" : "Loading…"}
          subtitle={detail && `Requested ${dateTime(detail.created_at)}`}
          pills={detail && <Pill {...returnPill(detail.status)} />}
          closeRef={closeRef}
          onClose={close}
          closeLabel="Close return"
        />

        <div className="flex flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
          {!detail ? (
            <p role={error ? "alert" : undefined} className={`py-16 text-center text-[14px] ${error ? "text-[#cf251f]" : "text-[#828a9b]"}`}>
              {error || "Loading return…"}
            </p>
          ) : (
            <>
              <Notice notice={notice} />
              <Section title="Request">
                <div className="flex flex-col gap-2 px-4 pt-3 text-[12px] leading-[1.5]">
                  <p className="text-[14px] font-semibold text-black">{detail.reason}</p>
                  {detail.details && <p className="font-medium whitespace-pre-line text-[#575f71]">{detail.details}</p>}
                  {detail.evidence_url && (
                    <a href={detail.evidence_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 self-start font-semibold text-(--primary-color) hover:underline">
                      View evidence <ExternalLink className="size-3.5" strokeWidth={2} />
                    </a>
                  )}
                </div>
                <Facts
                  rows={[
                    ["Requested", dateTime(detail.created_at)],
                    detail.decided_at ? [detail.status === "approved" ? "Approved" : "Rejected", dateTime(detail.decided_at)] : null,
                    detail.decision_reason ? ["Decision note", detail.decision_reason] : null,
                    ["Return window", `${detail.return_window_days} days from delivery`],
                  ]}
                />
              </Section>

              <ItemsSection detail={detail} />

              <Section
                title="Order"
                aside={
                  <Link to={`/admin/orders/${detail.order.id}`} className="flex items-center gap-1 font-medium text-[#575f71] hover:text-(--primary-color)">
                    View order <ChevronRight className="size-4" strokeWidth={2} />
                  </Link>
                }
              >
                <Facts
                  rows={[
                    ["Order", detail.order.order_number],
                    ["Status", <Pill key="status" {...statusPill(detail.order.status)} />],
                    ["Order total", formatAmount(detail.order.total_ngn)],
                    ["Delivered", dateTime(detail.order.delivered_at)],
                    [
                      "Payment",
                      detail.order.payment_id ? (
                        <Link key="pay" to={`/admin/payments/${detail.order.payment_id}`} className="font-mono text-[11px] text-black hover:text-(--primary-color) hover:underline">
                          {detail.order.payment_reference}
                        </Link>
                      ) : (
                        "—"
                      ),
                    ],
                  ]}
                />
              </Section>

              <CustomerSection customer={detail.customer} subject={`Your Zeedara return for order ${detail.order.order_number}`} />

              <Section
                title="Refunds"
                aside={<span className="font-medium text-[#575f71]">{formatAmount(detail.refunded_ngn)} refunded · {formatAmount(detail.refundable_ngn)} refundable on order</span>}
              >
                {detail.refunds.length === 0 ? (
                  <p className="px-4 py-4 text-[12px] font-medium text-[#828a9b]">No refund raised for this return yet.</p>
                ) : (
                  <ul>
                    {detail.refunds.map((refund) => (
                      <li key={refund.id} className="flex items-center justify-between gap-3 border-b border-[#f0f1f3] px-4 py-3 text-[12px] last:border-0">
                        <div className="min-w-0">
                          <Link to={`/admin/returns/refunds/${refund.id}`} className="font-semibold text-black hover:text-(--primary-color) hover:underline">
                            {formatAmount(refund.amount_ngn)} · {METHODS[refund.method] ?? refund.method}
                          </Link>
                          <p className="truncate font-medium text-[#828a9b]">{refund.reason} · {dateTime(refund.created_at)}</p>
                        </div>
                        <Pill {...refundPill(refund.status)} />
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            </>
          )}
        </div>

        {detail && (
          <footer className="sticky bottom-0 mt-auto flex flex-wrap items-center justify-end gap-2.5 border-t-[0.667px] border-[#f0f1f3] bg-[#fcfcfc] px-4 py-4 sm:px-[22px]">
            {detail.can_decide ? (
              <>
                <button type="button" onClick={() => setDialog("reject")} className="mr-auto flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#fae9e9] bg-white px-3 text-[14px] font-semibold text-[#cf251f] transition-colors hover:border-[#cf251f]">
                  <X className="size-5" strokeWidth={1.75} /> Reject
                </button>
                <button type="button" onClick={() => setDialog("approve")} className={primaryBtn}>
                  <Check className="size-5" strokeWidth={1.75} /> Approve return
                </button>
              </>
            ) : detail.can_refund ? (
              <button type="button" onClick={() => setDialog("refund")} className={primaryBtn}>
                <RotateCcw className="size-5" strokeWidth={1.5} /> Issue refund
              </button>
            ) : (
              <span className="text-[12px] font-medium text-[#828a9b]">
                {detail.status === "rejected"
                  ? "This return was rejected."
                  : toAmount(detail.refundable_ngn) <= 0
                    ? "Nothing left to refund on this order."
                    : null}
              </span>
            )}
          </footer>
        )}
      </SlideOver>

      {dialog === "approve" && detail && (
        <ConfirmDialog
          title={`Approve the return for ${detail.order.order_number}?`}
          body="The customer is told to send the items back. You can issue the refund from this panel afterwards."
          confirmLabel="Approve return"
          busyLabel="Approving…"
          reasonLabel="Note to the customer"
          reasonPlaceholder="e.g. Please ship the items back with the original packaging."
          onClose={() => setDialog(null)}
          onConfirm={decide("approve")}
        />
      )}
      {dialog === "reject" && detail && (
        <ConfirmDialog
          title={`Reject the return for ${detail.order.order_number}?`}
          body="The customer is notified with your reason. This can't be undone."
          confirmLabel="Reject return"
          busyLabel="Rejecting…"
          danger
          reasonLabel="Reason"
          reasonRequired
          reasonPlaceholder="e.g. The item has been used and can't be resold."
          onClose={() => setDialog(null)}
          onConfirm={decide("reject")}
        />
      )}
      {dialog === "refund" && detail && (
        <RefundDialog
          orderNumber={detail.order.order_number}
          maxAmount={detail.refundable_ngn}
          defaultAmount={toAmount(detail.suggested_refund_ngn) > 0 ? detail.suggested_refund_ngn : detail.refundable_ngn}
          returnRequestId={detail.id}
          defaultReason={`Return: ${detail.reason}`.slice(0, 255)}
          onClose={() => setDialog(null)}
          onDone={(refund) => changed(`Refund of ${formatAmount(refund.amount_ngn)} raised as pending. Mark it completed once paid out.`)}
        />
      )}
    </>
  );
}

export default ReturnPanel;
