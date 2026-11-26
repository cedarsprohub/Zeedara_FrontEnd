import { useEffect, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import {
  getAdminSkincareCalendar,
  getAdminSkincareOverview,
  listAdminSkincare,
  listAdminSkincareServices,
  listAdminSkincareTherapists,
} from "../../../api/admin/skincare";

// Same key-stamped pattern as useOrdersData: `key` folds every input in
// (including the page's `version`, bumped after any change), and loading is
// derived from whether the answer on hand belongs to the current key.
function useKeyedFetch(load, inputs, empty, failure) {
  const { accessToken } = useAdminAuth();
  const [result, setResult] = useState(null);
  const key = [accessToken, ...inputs].join("|");
  const isFresh = result?.key === key;

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    load(accessToken)
      .then((data) => active && setResult({ key, data: { ...empty, ...data }, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult((previous) => ({ key, data: previous?.data ?? empty, error: err.message || failure })),
      );
    return () => {
      active = false;
    };
    // `key` folds every input in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Keep the last answer on screen while a refresh is in flight.
  const data = result ? result.data : empty;
  return { ...data, isLoading: Boolean(accessToken) && !isFresh, error: isFresh ? result.error : "" };
}

const EMPTY_OVERVIEW = {
  revenue_ngn: "0",
  completed_sessions: 0,
  average_session_ngn: "0",
  upcoming: 0,
  scheduled_today: 0,
  awaiting_schedule: 0,
  total_bookings: 0,
  today_items: [],
  next_7_days: [],
  service_name: "",
  session_minutes: 0,
  slot_times: [],
  active_services: 0,
  services: [],
  therapists: [],
};

export function useClinicOverview(today, version) {
  return useKeyedFetch(
    (token) => getAdminSkincareOverview(today, token),
    ["overview", today, version],
    EMPTY_OVERVIEW,
    "Couldn't load the clinic overview.",
  );
}

const EMPTY_CALENDAR = { items: [], total: 0, completed_revenue_ngn: "0" };

export function useClinicCalendar(start, end, version, therapistId = "") {
  return useKeyedFetch(
    (token) => getAdminSkincareCalendar({ start, end, therapist_id: therapistId || undefined }, token),
    ["calendar", start, end, therapistId, version],
    EMPTY_CALENDAR,
    "Couldn't load the calendar.",
  );
}

const EMPTY_TABLE = {
  items: [],
  total: 0,
  tab_counts: { all: 0, pending_payment: 0, pending_review: 0, scheduled: 0, completed: 0, cancelled: 0 },
};

export function useBookingsTable({ q, status, sort, limit, offset }, version) {
  const state = useKeyedFetch(
    (token) =>
      listAdminSkincare(
        { q: q || undefined, status: status === "all" ? undefined : status, sort, limit, offset },
        token,
      ),
    ["table", q, status, sort, limit, offset, version],
    EMPTY_TABLE,
    "Couldn't load bookings. Please try again.",
  );
  // Rows from a different filter shouldn't linger under the new one.
  return state.isLoading ? { ...state, items: [] } : state;
}

export function useClinicServices(includeArchived, version) {
  return useKeyedFetch(
    (token) => listAdminSkincareServices({ include_archived: includeArchived || undefined }, token),
    ["services", includeArchived, version],
    { items: [] },
    "Couldn't load services.",
  );
}

export function useClinicTherapists(today, includeArchived, version) {
  return useKeyedFetch(
    (token) => listAdminSkincareTherapists({ today, include_archived: includeArchived || undefined }, token),
    ["therapists", today, includeArchived, version],
    { items: [] },
    "Couldn't load therapists.",
  );
}
