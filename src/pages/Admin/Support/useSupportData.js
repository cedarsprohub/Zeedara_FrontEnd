import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { listAdminSupportTable } from "../../../api/admin/support";

const EMPTY = {
  items: [],
  total: 0,
  summary: { open: 0, in_progress: 0, unassigned: 0, high_priority: 0, resolved_7d: 0 },
  tab_counts: { all: 0, open: 0, in_progress: 0, resolved: 0, closed: 0 },
};

// Same key-stamped pattern as useOrdersData: loading is derived from whether
// the answer on hand belongs to the current filters.
export function useSupportData({ q, tab, priority, issueType, assignee, sort, limit, offset }) {
  const { accessToken } = useAdminAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null);

  const key = [accessToken, q, tab, priority, issueType, assignee, sort, limit, offset, reloadKey].join("|");
  const isFresh = result?.key === key;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    listAdminSupportTable(
      {
        q: q || undefined,
        tab: tab === "all" ? undefined : tab,
        priority: priority || undefined,
        issue_type: issueType || undefined,
        assignee: assignee || undefined,
        sort,
        limit,
        offset,
      },
      accessToken,
    )
      .then((data) => active && setResult({ key, data: { ...EMPTY, ...data }, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult((previous) => ({
            key,
            data: previous?.data ?? EMPTY,
            error: err.message || "Couldn't load tickets. Please try again.",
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
