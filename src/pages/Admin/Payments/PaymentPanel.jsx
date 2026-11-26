import { useCallback, useId, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { Check, ChevronRight, Copy, RotateCcw } from "lucide-react";
import { Pill } from "../../../components/admin/AdminUi";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { formatAmount as formatNgn, toAmount } from "../../../utils/formatCurrency";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { getAdminPayment } from "../../../api/admin/payments";
import { statusPill } from "../Orders/data";
import { CustomerSection, Facts, Notice, PanelHeader, RefundDialog, Section } from "../Returns/common";
import { dateTime, outlineBtn, primaryBtn, useModal, usePanelData } from "../Returns/listing";
import { channelLabel, methodLabel, paymentPill, refundPill } from "./data";

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked — nothing to do.
    }
  };
  return (
    <button type="button" onClick={copy} aria-label="Copy reference" className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#575f71] hover:text-(--primary-color)">
      {copied ? <Check className="size-4 text-[#0f9959]" strokeWidth={2} /> : <Copy className="size-4" strokeWidth={1.75} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

// The payment panel at /admin/payments/:paymentId, opened over the list.
function PaymentPanel() {
  const { format: formatAmount } = useAdminMoney();
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const { reload: reloadList } = useOutletContext() ?? {};
  const titleId = useId();
  const { data: payment, error, refresh } = usePanelData(getAdminPayment, paymentId, "This payment doesn't exist.");
  const [refunding, setRefunding] = useState(false);
  const [notice, setNotice] = useState("");

  const onClosed = useCallback(() => navigate("/admin/payments"), [navigate]);
  const { isShown, close } = useSlideOver(onClosed);
  const closeRef = useModal(close, !refunding);

  const refunded = async (refund) => {
    setRefunding(false);
    setNotice(`Refund of ${formatAmount(refund.amount_ngn)} raised. Track it under Returns & Refunds.`);
    refresh();
    reloadList?.();
  };

  const gateway = payment?.gateway;
  const card = gateway && [gateway.card_type, gateway.card_last4 && `•••• ${gateway.card_last4}`].filter(Boolean).join(" ");

  return (
    <>
      <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={640}>
        <PanelHeader
          titleId={titleId}
          title={payment ? formatAmount(payment.amount_ngn) : error ? "Payment" : "Loading…"}
          subtitle={payment && `${payment.reference} · ${dateTime(payment.created_at)}`}
          pills={payment && <Pill {...paymentPill(payment.status)} />}
          closeRef={closeRef}
          onClose={close}
          closeLabel="Close payment"
        />

        <div className="flex flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
          {!payment ? (
            <p role={error ? "alert" : undefined} className={`py-16 text-center text-[14px] ${error ? "text-[#cf251f]" : "text-[#828a9b]"}`}>
              {error || "Loading payment…"}
            </p>
          ) : (
            <>
              <Notice notice={notice} />
              <Section title="Transaction" aside={<CopyButton text={payment.reference} />}>
                <Facts
                  rows={[
                    ["Reference", <span key="ref" className="font-mono text-[11px]">{payment.reference}</span>],
                    ["Amount charged", `${formatNgn(payment.amount_ngn)} ${payment.currency}`],
                    ["Provider", methodLabel(payment.provider)],
                    ["Channel", channelLabel(gateway.channel) ?? "—"],
                    card ? ["Card", card] : null,
                    gateway.bank ? ["Bank", gateway.bank] : null,
                    gateway.fees_ngn !== null && gateway.fees_ngn !== undefined ? ["Gateway fees", formatAmount(gateway.fees_ngn)] : null,
                    ["Gateway response", gateway.gateway_response ?? "—"],
                    ["Initiated", dateTime(payment.created_at)],
                    ["Paid", payment.paid_at ? dateTime(payment.paid_at) : "—"],
                    gateway.ip_address ? ["Customer IP", gateway.ip_address] : null,
                  ]}
                />
              </Section>

              <Section
                title="Order"
                aside={
                  <Link to={`/admin/orders/${payment.order.id}`} className="flex items-center gap-1 font-medium text-[#575f71] hover:text-(--primary-color)">
                    View order <ChevronRight className="size-4" strokeWidth={2} />
                  </Link>
                }
              >
                <Facts
                  rows={[
                    ["Order", payment.order.order_number],
                    ["Status", <Pill key="status" {...statusPill(payment.order.status)} />],
                    ["Order total", formatAmount(payment.order.total_ngn)],
                    ["Placed", dateTime(payment.order.created_at)],
                  ]}
                />
              </Section>

              <CustomerSection customer={payment.customer} subject={`Your Zeedara payment for order ${payment.order.order_number}`} />

              <Section
                title="Refunds"
                aside={<span className="font-medium text-[#575f71]">{formatAmount(payment.refunded_ngn)} refunded · {formatAmount(payment.refundable_ngn)} refundable</span>}
              >
                {payment.refunds.length === 0 ? (
                  <p className="px-4 py-4 text-[12px] font-medium text-[#828a9b]">No refunds against this payment.</p>
                ) : (
                  <ul>
                    {payment.refunds.map((refund) => (
                      <li key={refund.id} className="flex items-center justify-between gap-3 border-b border-[#f0f1f3] px-4 py-3 text-[12px] last:border-0">
                        <div className="min-w-0">
                          <Link to={`/admin/returns/refunds/${refund.id}`} className="font-semibold text-black hover:text-(--primary-color) hover:underline">
                            {formatAmount(refund.amount_ngn)} · {methodLabel(refund.method)}
                          </Link>
                          <p className="truncate font-medium text-[#828a9b]">{refund.reason} · {dateTime(refund.created_at)}</p>
                        </div>
                        <Pill {...refundPill(refund.status)} />
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              {payment.events.length > 0 && (
                <Section title="Gateway events">
                  <ul>
                    {payment.events.map((event, index) => (
                      <li key={`${event.event_type}-${index}`} className="flex items-center justify-between gap-3 border-b border-[#f0f1f3] px-4 py-2.5 text-[12px] font-medium text-[#575f71] last:border-0">
                        <span className="font-semibold text-black">{event.event_type}</span>
                        <span>
                          {event.processed ? "Processed" : "Ignored"}
                          {!event.signature_valid && " · invalid signature"} · {dateTime(event.created_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}
            </>
          )}
        </div>

        {payment && (
          <footer className="sticky bottom-0 mt-auto flex flex-wrap items-center justify-end gap-2.5 border-t-[0.667px] border-[#f0f1f3] bg-[#fcfcfc] px-4 py-4 sm:px-[22px]">
            <Link to={`/admin/orders/${payment.order.id}`} className={outlineBtn}>View order</Link>
            {payment.can_refund ? (
              <button type="button" onClick={() => setRefunding(true)} className={primaryBtn}>
                <RotateCcw className="size-5" strokeWidth={1.5} /> Refund
              </button>
            ) : (
              <span className="text-[12px] font-medium text-[#828a9b]">
                {payment.status !== "success" ? "Only successful payments can be refunded." : toAmount(payment.refundable_ngn) <= 0 ? "Fully refunded." : null}
              </span>
            )}
          </footer>
        )}
      </SlideOver>

      {refunding && payment && (
        <RefundDialog orderNumber={payment.order.order_number} maxAmount={payment.refundable_ngn} onClose={() => setRefunding(false)} onDone={refunded} />
      )}
    </>
  );
}

export default PaymentPanel;
