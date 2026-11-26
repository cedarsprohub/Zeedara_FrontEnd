import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { listAdminActivity, listAdminRoles, listAdminStaff } from "../../../api/admin/staff";

// One request per input state, its answer stamped with the key it answers
// (the same pattern as useCustomersData) so "loading" is derived rather than
// tracked: the data is fresh only when its key matches the current one.
function useKeyedRequest(fetcher, params, empty, failure) {
  const { accessToken } = useAdminAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null);

  const key = JSON.stringify([accessToken, params, reloadKey]);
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
          setResult((previous) => ({
            key,
            data: previous?.data ?? empty,
            error: err.message || failure,
          })),
      );
    return () => {
      active = false;
    };
    // `key` folds every input in; listing them again would be redundant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Mid-request the rows clear (the list shows its loading row) but the
  // counts carry over, so the pager and tab badges don't collapse to zero.
  const data = isFresh ? result.data : result ? { ...result.data, items: [] } : empty;
  return {
    ...data,
    isLoading: Boolean(accessToken) && !isFresh,
    error: isFresh ? result.error : "",
    reload,
  };
}

const EMPTY_STAFF = {
  items: [],
  total: 0,
  summary: { members: 0, deactivated: 0, roles: 0, two_factor_enabled: 0, without_two_factor: [] },
};

export function useStaffData({ q, sort, limit, offset }) {
  return useKeyedRequest(
    (params, token) => listAdminStaff(params, token),
    { q: q || undefined, sort, limit, offset },
    EMPTY_STAFF,
    "Couldn't load the team. Please try again.",
  );
}

const EMPTY_ROLES = { items: [], permissions: [] };

export function useRolesData() {
  return useKeyedRequest(
    (_params, token) => listAdminRoles(token),
    null,
    EMPTY_ROLES,
    "Couldn't load roles. Please try again.",
  );
}

const EMPTY_ACTIVITY = { items: [], total: 0, categories: [], actors: [] };

export function useActivityData({ q, category, actorId, dateFrom, limit, offset }) {
  return useKeyedRequest(
    (params, token) => listAdminActivity(params, token),
    {
      q: q || undefined,
      category: category || undefined,
      actor_id: actorId || undefined,
      date_from: dateFrom || undefined,
      limit,
      offset,
    },
    EMPTY_ACTIVITY,
    "Couldn't load the activity log. Please try again.",
  );
}
