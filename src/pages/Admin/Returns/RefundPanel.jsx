import { useCallback, useId, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { Check, ChevronRight, X } from "lucide-react";
import { Pill } from "../../../components/admin/AdminUi";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { getAdminRefundDetail, updateAdminRefundStatus } from "../../../api/admin/returns";
import { statusPill } from "../Orders/data";
import { ConfirmDialog, CustomerSection, Facts, Notice, PanelHeader, Section } from "./common";
import { dateTime, primaryBtn, useModal, usePanelData } from "./listing";
import { refundPill, returnPill } from "./data";

const METHODS = { manual: "Manual", paystack: "Paystack" };

// The refund panel at /admin/returns/refunds/:refundId: mark a pending refund
// completed (order → refunded, stock restored for a return) or failed.
function RefundPanel() {
  const { format: formatAmount } = useAdminMoney();
  const { refundId } = useParams();
  const navigate = useNavigate();
  const { reload: reloadList } = useOutletContext() ?? {};
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const { data: refund, error, refresh } = usePanelData(getAdminRefundDetail, refundId, "This refund doesn't exist.");
  const [dialog, setDialog] = useState(null); // "completed" | "failed"
  const [notice, setNotice] = useState("");

  const onClosed = useCallback(() => navigate("/admin/returns/refunds"), [navigate]);
  const { isShown, close } = useSlideOver(onClosed);
  const closeRef = useModal(close, !dialog);

  const finalise = (status) => async (notes) => {
    await updateAdminRefundStatus(refund.id, status, notes, accessToken);
    setDialog(null);
    setNotice(status === "completed" ? "Refund marked completed. The customer has been notified." : "Refund marked failed.");
    refresh();
    reloadList?.();
  };

  return (
    <>
      <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={640}>
        <PanelHeader
          titleId={titleId}
          title={refund ? `Refund ${formatAmount(refund.amount_ngn)}` : error ? "Refund" : "Loading…"}
          subtitle={refund && `${refund.order.order_number} · raised ${dateTime(refund.created_at)}`}
          pills={refund && <Pill {...refundPill(refund.status)} />}
          closeRef={closeRef}
          onClose={close}
          closeLabel="Close refund"
        />

        <div className="flex flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
          {!refund ? (
            <p role={error ? "alert" : undefined} className={`py-16 text-center text-[14px] ${error ? "text-[#cf251f]" : "text-[#828a9b]"}`}>
              {error || "Loading refund…"}
            </p>
          ) : (
            <>
              <Notice notice={notice} />
              <Section title="Refund">
                <Facts
                  rows={[
                    ["Amount", formatAmount(refund.amount_ngn)],
                    ["Reason", refund.reason],
                    ["Method", METHODS[refund.method] ?? refund.method],
                    refund.provider_reference ? ["Provider ref", refund.provider_reference] : null,
                    [
                      "Payment",
                      refund.payment_id ? (
                        <Link key="pay" to={`/admin/payments/${refund.payment_id}`} className="font-mono text-[11px] text-black hover:text-(--primary-color) hover:underline">
                          {refund.payment_reference}
                        </Link>
                      ) : (
                        "—"
                      ),
                    ],
                    ["Raised by", refund.actor_name ?? "—"],
                    ["Raised", dateTime(refund.created_at)],
                    refund.status !== "pending" ? ["Finalised", dateTime(refund.updated_at)] : null,
                    refund.notes ? ["Notes", <span key="notes" className="whitespace-pre-line">{refund.notes}</span>] : null,
                  ]}
                />
              </Section>

              {refund.return_request && (
                <Section
                  title="Return request"
                  aside={
                    <Link to={`/admin/returns/${refund.return_request.id}`} className="flex items-center gap-1 font-medium text-[#575f71] hover:text-(--primary-color)">
                      Open return <ChevronRight className="size-4" strokeWidth={2} />
                    </Link>
                  }
                >
                  <Facts
                    rows={[
                      ["Reason", refund.return_request.reason],
                      ["Status", <Pill key="rs" {...returnPill(refund.return_request.status)} />],
                    ]}
                  />
                </Section>
              )}

              <Section
                title="Order"
                aside={
                  <Link to={`/admin/orders/${refund.order.id}`} className="flex items-center gap-1 font-medium text-[#575f71] hover:text-(--primary-color)">
                    View order <ChevronRight className="size-4" strokeWidth={2} />
                  </Link>
                }
              >
                <Facts
                  rows={[
                    ["Order", refund.order.order_number],
                    ["Status", <Pill key="os" {...statusPill(refund.order.status)} />],
                    ["Order total", formatAmount(refund.order.total_ngn)],
                    ["Refunded on order", formatAmount(refund.order_refunded_ngn)],
                    ["Paid", dateTime(refund.order.paid_at)],
                  ]}
                />
              </Section>

              <CustomerSection customer={refund.customer} subject={`Your Zeedara refund for order ${refund.order.order_number}`} />
            </>
          )}
        </div>

        {refund && (
          <footer className="sticky bottom-0 mt-auto flex flex-wrap items-center justify-end gap-2.5 border-t-[0.667px] border-[#f0f1f3] bg-[#fcfcfc] px-4 py-4 sm:px-[22px]">
            {refund.can_finalise ? (
              <>
                <button type="button" onClick={() => setDialog("failed")} className="mr-auto flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#fae9e9] bg-white px-3 text-[14px] font-semibold text-[#cf251f] transition-colors hover:border-[#cf251f]">
                  <X className="size-5" strokeWidth={1.75} /> Mark failed
                </button>
                <button type="button" onClick={() => setDialog("completed")} className={primaryBtn}>
                  <Check className="size-5" strokeWidth={1.75} /> Mark completed
                </button>
              </>
            ) : (
              <span className="text-[12px] font-medium text-[#828a9b]">This refund is {refund.status}.</span>
            )}
          </footer>
        )}
      </SlideOver>

      {dialog === "completed" && refund && (
        <ConfirmDialog
          title={`Mark the ${formatAmount(refund.amount_ngn)} refund as completed?`}
          body="Confirm the money has reached the customer. The order moves to Refunded, returned stock is restocked and the customer is notified."
          confirmLabel="Mark completed"
          busyLabel="Saving…"
          reasonLabel="Notes"
          reasonPlaceholder="e.g. Bank transfer ref 0012345"
          maxLength={2000}
          onClose={() => setDialog(null)}
          onConfirm={finalise("completed")}
        />
      )}
      {dialog === "failed" && refund && (
        <ConfirmDialog
          title={`Mark the ${formatAmount(refund.amount_ngn)} refund as failed?`}
          body="The amount goes back into the order's refundable balance so you can raise a new refund."
          confirmLabel="Mark failed"
          busyLabel="Saving…"
          danger
          reasonLabel="What went wrong"
          reasonRequired
          maxLength={2000}
          onClose={() => setDialog(null)}
          onConfirm={finalise("failed")}
        />
      )}
    </>
  );
}

export default RefundPanel;
