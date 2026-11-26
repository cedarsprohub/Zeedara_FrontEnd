import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { listAdminCouponTable } from "../../../api/admin/coupons";

const EMPTY = {
  items: [],
  total: 0,
  summary: { active_codes: 0, total_redemptions: 0, discount_total: "0", redeemed_orders: 0, average_discount: "0" },
  tab_counts: { all: 0, active: 0, scheduled: 0, expired: 0, paused: 0 },
  top_redemptions: [],
  usage_against_limit: [],
};

// Same key-stamped pattern as useOrdersData: loading is derived from whether
// the answer on hand belongs to the current filters.
export function useCouponsData({ q, tab, sort, limit, offset }) {
  const { accessToken } = useAdminAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null);

  const key = [accessToken, q, tab, sort, limit, offset, reloadKey].join("|");
  const isFresh = result?.key === key;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    listAdminCouponTable(
      { q: q || undefined, tab: tab === "all" ? undefined : tab, sort, limit, offset },
      accessToken,
    )
      .then((data) => active && setResult({ key, data: { ...EMPTY, ...data }, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult((previous) => ({
            key,
            data: previous?.data ?? EMPTY,
            error: err.message || "Couldn't load coupons. Please try again.",
          })),
      );
    return () => {
      active = false;
    };
    // `key` folds every input in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const data = isFresh ? result.data : result ? { ...result.data, items: [] } : EMPTY;
  return { ...data, isLoading: Boolean(accessToken) && !isFresh, error: isFresh ? result.error : "", reload };
}
