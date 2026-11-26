import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAdminAuth } from "../../context/AdminAuthContext.js";
import { getWorkQueues } from "../../api/admin/dashboard";

// Open-work counts, refetched on every admin navigation so a badge clears
// soon after the work is done on its page. null until the first answer, and
// kept at the last good answer if a refetch fails.
export function useWorkQueues() {
  const { accessToken } = useAdminAuth();
  const { pathname } = useLocation();
  const [queues, setQueues] = useState(null);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    getWorkQueues(accessToken)
      .then((data) => active && setQueues(data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [accessToken, pathname]);

  return queues;
}
