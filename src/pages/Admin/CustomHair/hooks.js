import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { listAdminWigRequests, listWigAssignees } from "../../../api/admin/customWig";
import { listQuoteEnquiries } from "../../../api/admin/quoteEnquiries";

const WIG_EMPTY = {
  items: [],
  total: 0,
  tab_counts: {},
  summary: { open_briefs: 0, open_pipeline_ngn: "0", awaiting_response: 0, in_production: 0, ready: 0 },
};

const ENQUIRY_EMPTY = {
  items: [],
  total: 0,
  tab_counts: {},
  summary: {
    open_count: 0,
    open_pipeline_ngn: "0",
    won_count: 0,
    won_ngn: "0",
    period_days: 30,
    win_rate: null,
    won_all: 0,
    lost_all: 0,
    awaiting_response: 0,
  },
  by_type: [],
};

// Same key-stamped pattern as useOrdersData: loading is derived from whether
// the answer on hand belongs to the current inputs, so no effect has to reset
// state before fetching.
function useKeyedList(fetcher, params, empty, failMessage) {
  const { accessToken } = useAdminAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null);

  const key = [accessToken, JSON.stringify(params), reloadKey].join("|");
  const isFresh = result?.key === key;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    fetcher(params, accessToken)
      .then((data) => active && setResult({ key, data: { ...empty, ...data }, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult((previous) => ({ key, data: previous?.data ?? empty, error: err.message || failMessage })),
      );
    return () => {
      active = false;
    };
    // `key` folds every input in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const data = isFresh ? result.data : result ? { ...result.data, items: [] } : empty;
  return { ...data, isLoading: Boolean(accessToken) && !isFresh, error: isFresh ? result.error : "", reload };
}

export function useWigRequests(params) {
  return useKeyedList(listAdminWigRequests, params, WIG_EMPTY, "Couldn't load custom hair requests. Please try again.");
}

export function useQuoteEnquiries(params) {
  return useKeyedList(listQuoteEnquiries, params, ENQUIRY_EMPTY, "Couldn't load quote requests. Please try again.");
}

// Active staff for the assignee pickers. Failure just leaves the list empty —
// the pickers then only offer "Unassigned".
export function useAssignees() {
  const { accessToken } = useAdminAuth();
  const [staff, setStaff] = useState([]);
  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    listWigAssignees(accessToken)
      .then((rows) => active && setStaff(rows))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [accessToken]);
  return staff;
}
