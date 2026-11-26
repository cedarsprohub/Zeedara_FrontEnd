import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { X } from "lucide-react";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import Pagination from "../../../components/admin/Pagination";
import { Pill } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { listAdminCouponOrders } from "../../../api/admin/coupons";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { formatDate } from "../Customers/data";
import { statusPill } from "../Orders/data";
import { rewardLabel } from "./data";

const PAGE_SIZE = 10;

// "View orders using it": every order placed with this code (paid or not),
// at /admin/coupons/:couponId/orders. Each row links to the Orders panel.
function CouponOrdersPanel() {
  const { format: formatAmount } = useAdminMoney();
  const { couponId } = useParams();
  const navigate = useNavigate();
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const closeRef = useRef(null);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);

  const key = `${couponId}|${page}`;
  const isFresh = result?.key === key;

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    listAdminCouponOrders(couponId, { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }, accessToken)
      .then((data) => active && setResult({ key, data, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult({ key, data: null, error: err.status === 404 ? "This coupon no longer exists." : err.message || "Couldn't load orders." }),
      );
    return () => {
      active = false;
    };
  }, [couponId, page, accessToken, key]);

  const onClosed = useCallback(() => navigate("/admin/coupons"), [navigate]);
  const { isShown, close } = useSlideOver(onClosed);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [close]);

  const data = isFresh ? result.data : null;
  const coupon = data?.coupon ?? (result?.data?.coupon?.id === couponId ? result.data.coupon : null);
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={720}>
      <header className="flex items-start gap-[14px] border-b border-[#f0f1f3] px-6 py-5">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id={titleId} className="text-[14px] font-semibold leading-[1.4] text-black">
            Orders using {coupon?.code ?? "this coupon"}
          </h2>
          <p className="text-[12px] font-medium leading-[1.4] text-[#828a9b]">
            {coupon ? `${rewardLabel(coupon)} · ${total} order${total === 1 ? "" : "s"}` : " "}
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          aria-label="Close"
          className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] transition-colors hover:bg-[#f9fafb] hover:text-black"
        >
          <X className="size-5" strokeWidth={2} />
        </button>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#f0f1f3] bg-[#fcfcfc] text-[12px] font-semibold text-[#667085]">
              <th scope="col" className="px-6 py-[11px]">Order</th>
              <th scope="col" className="px-3 py-[11px]">Customer</th>
              <th scope="col" className="px-3 py-[11px]">Status</th>
              <th scope="col" className="px-3 py-[11px] text-right">Discount</th>
              <th scope="col" className="px-6 py-[11px] text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {!isFresh ? (
              <tr><td colSpan={5} className="px-6 py-16 text-center text-[14px] text-[#828a9b]">Loading orders…</td></tr>
            ) : result.error ? (
              <tr><td colSpan={5} className="px-6 py-16 text-center text-[14px] text-[#cf251f]">{result.error}</td></tr>
            ) : data.items.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-16 text-center text-[14px] text-[#828a9b]">No orders have used this code yet.</td></tr>
            ) : (
              data.items.map((order) => (
                <tr key={order.id} className="border-b border-[#f0f1f3] text-[12px] font-semibold leading-[1.4] text-[#575f71]">
                  <td className="px-6 py-3 whitespace-nowrap">
                    <Link to={`/admin/orders/${order.id}`} className="text-black hover:text-(--primary-color) hover:underline">{order.order_number}</Link>
                    <p className="font-medium text-[#828a9b]">{formatDate(order.created_at)}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="max-w-[200px] truncate text-black">{order.customer_name}</p>
                    <p className="max-w-[200px] truncate font-medium text-[#828a9b]">{order.customer_email}</p>
                  </td>
                  <td className="px-3 py-3"><Pill {...statusPill(order.status)} /></td>
                  <td className="px-3 py-3 text-right whitespace-nowrap text-[#b54708]">−{formatAmount(order.discount_ngn)}</td>
                  <td className="px-6 py-3 text-right whitespace-nowrap text-black">{formatAmount(order.total_ngn)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="flex justify-end px-6 py-3">
          <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
        </div>
      )}
    </SlideOver>
  );
}

export default CouponOrdersPanel;
