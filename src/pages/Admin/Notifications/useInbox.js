import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { listAdminInbox } from "../../../api/admin/notifications";

const EMPTY = { items: [], total: 0, unread: 0, counts: { all: 0 }, types: [] };

// Key-stamped like the other admin list hooks. `patch` lets the page apply a
// read/read-all locally without a refetch flash.
export function useInbox({ type, unreadOnly, limit, offset }) {
  const { accessToken } = useAdminAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null);

  const key = [accessToken, type, unreadOnly, limit, offset, reloadKey].join("|");
  const isFresh = result?.key === key;
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  const patch = useCallback(
    (update) => setResult((previous) => (previous ? { ...previous, data: update(previous.data) } : previous)),
    [],
  );

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    listAdminInbox(
      { type: type === "all" ? undefined : type, unread_only: unreadOnly || undefined, limit, offset },
      accessToken,
    )
      .then((data) => active && setResult({ key, data: { ...EMPTY, ...data }, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult((previous) => ({
            key,
            data: previous?.data ?? EMPTY,
            error: err.message || "Couldn't load notifications. Please try again.",
          })),
      );
    return () => {
      active = false;
    };
    // `key` folds every input in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const data = isFresh ? result.data : result ? { ...result.data, items: [] } : EMPTY;
  return { ...data, isLoading: Boolean(accessToken) && !isFresh, error: isFresh ? result.error : "", reload, patch };
}
