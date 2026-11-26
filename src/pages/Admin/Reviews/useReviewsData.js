import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { listAdminReviewTable } from "../../../api/admin/reviews";

const EMPTY = {
  items: [],
  total: 0,
  summary: { average_rating: 0, published: 0, without_reply: 0, pending: 0, distribution: [] },
  tab_counts: { all: 0, pending: 0, published: 0, unanswered: 0, draft: 0, hidden: 0, rejected: 0 },
};

// Same key-stamped pattern as useOrdersData: loading is derived from whether
// the answer on hand belongs to the current filters.
export function useReviewsData({ q, tab, rating, sort, limit, offset }) {
  const { accessToken } = useAdminAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null);

  const key = [accessToken, q, tab, rating, sort, limit, offset, reloadKey].join("|");
  const isFresh = result?.key === key;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    listAdminReviewTable(
      { q: q || undefined, tab: tab === "all" ? undefined : tab, rating: rating || undefined, sort, limit, offset },
      accessToken,
    )
      .then((data) => active && setResult({ key, data: { ...EMPTY, ...data }, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult((previous) => ({
            key,
            data: previous?.data ?? EMPTY,
            error: err.message || "Couldn't load reviews. Please try again.",
          })),
      );
    return () => {
      active = false;
    };
    // `key` folds every input in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // While a reload of the same filters is in flight, keep the rows on screen.
  const sameView = result && result.key.split("|").slice(0, -1).join("|") === key.split("|").slice(0, -1).join("|");
  const data = isFresh || sameView ? result.data : result ? { ...result.data, items: [] } : EMPTY;
  return {
    ...data,
    isLoading: Boolean(accessToken) && !isFresh && !sameView,
    error: isFresh ? result.error : "",
    reload,
  };
}
