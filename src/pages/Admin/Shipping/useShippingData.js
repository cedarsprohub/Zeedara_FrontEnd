import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { getAdminShipping } from "../../../api/admin/shipping";

const EMPTY = {
  summary: {
    shipping_collected: "0",
    fulfilled_orders: 0,
    free_shipping_orders: 0,
    free_shipping_pct: 0,
    active_zones: 0,
    disabled_zones: 0,
    rates: 0,
    active_rates: 0,
  },
  methods: [],
  zones: [],
};

// Same key-stamped pattern as useOrdersData: loading is derived from whether
// the answer on hand belongs to the current inputs. A reload keeps showing the
// previous zones (no flash to "Loading…" after every edit).
export function useShippingData({ rateSort }) {
  const { accessToken } = useAdminAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null);

  const key = [accessToken, rateSort, reloadKey].join("|");
  const isFresh = result?.key === key;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    getAdminShipping({ rateSort }, accessToken)
      .then((data) => active && setResult({ key, data: { ...EMPTY, ...data }, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult((previous) => ({
            key,
            data: previous?.data ?? EMPTY,
            error: err.message || "Couldn't load shipping settings. Please try again.",
          })),
      );
    return () => {
      active = false;
    };
    // `key` folds every input in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const data = result ? result.data : EMPTY;
  return {
    ...data,
    hasLoaded: Boolean(result),
    isLoading: Boolean(accessToken) && !isFresh,
    error: isFresh ? result.error : "",
    reload,
  };
}
