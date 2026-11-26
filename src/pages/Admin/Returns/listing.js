import { useCallback, useEffect, useRef, useState } from "react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { TONES } from "../Customers/detail/statusStyles";

// Hooks, helpers and style tokens the Payments and Returns & Refunds pages
// share (the components live in common.jsx).

export const PAGE_SIZE = 12;

export const cardCls = "min-w-0 rounded-[4px] border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]";
export const headCls = "flex items-center justify-between gap-3 border-b border-[#f0f1f3] px-4 py-3 text-[12px] font-semibold leading-[1.4] text-black";
export const outlineBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#dadde2] bg-white px-3 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black disabled:cursor-not-allowed disabled:opacity-60";
export const primaryBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-(--primary-color) px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";
export const dangerBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-[#cf251f] px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";
export const fieldCls =
  "h-10 w-full border border-[#dadde2] bg-white px-[13px] text-[14px] font-medium text-black focus:border-(--primary-color) focus:outline-none disabled:bg-[#f9fafb]";
export const labelCls = "flex flex-col gap-1.5 text-[12px] font-semibold text-[#667085]";

export const tone = (name) => TONES[name] ?? TONES.grey;
export const pillFrom = (map) => (value) => {
  const [label, name] = map[value] ?? [value ? value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ") : "—", "grey"];
  return { label, ...tone(name) };
};

export const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).map((part) => part.charAt(0)).join("").slice(0, 2).toUpperCase() || "?";

export const dateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";


// Fetches one page of an admin table whenever its inputs change. Same
// key-stamped pattern as useOrdersData: loading is derived from whether the
// answer on hand belongs to the current inputs.
export function useTableData(fetcher, params, empty) {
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
          setResult((previous) => ({ key, data: previous?.data ?? empty, error: err.message || "Couldn't load this list. Please try again." })),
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

// Page/filter/sort state for a list, shared by the three tables.
export function useListState(defaultSort, ascendingKeys = []) {
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState("all");
  const [sort, setSort] = useState(defaultSort);
  const [page, setPage] = useState(1);

  const reset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const applySort = (key) => {
    setSort((previous) =>
      previous.key === key
        ? { key, direction: previous.direction === "asc" ? "desc" : "asc" }
        : { key, direction: ascendingKeys.includes(key) ? "asc" : "desc" },
    );
    setPage(1);
  };
  const sortParam = `${sort.direction === "desc" ? "-" : ""}${sort.key}`;
  const filters = {
    q: query.trim() || undefined,
    tab: tab === "all" ? undefined : tab,
    period: period === "all" ? undefined : period,
    sort: sortParam,
  };
  return {
    tab, setTab: reset(setTab), query, setQuery: reset(setQuery), period, setPeriod: reset(setPeriod),
    sort, applySort, page, setPage, filters,
  };
}

// Escape + scroll lock + initial focus for a modal layer.
export function useModal(onClose, enabled = true) {
  const ref = useRef(null);
  useEffect(() => {
    if (!enabled) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, enabled]);
  return ref;
}

// Loads a panel's record; keeps the last answer on screen while a refresh runs.
export function usePanelData(fetcher, id, notFound) {
  const { accessToken } = useAdminAuth();
  const [result, setResult] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const key = `${id}|${reloadKey}`;
  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    fetcher(id, accessToken)
      .then((data) => active && setResult({ key, id, data, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult({ key, id, data: null, error: err.status === 404 || err.status === 422 ? notFound : err.message || "Couldn't load this record." }),
      );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, accessToken]);
  const refresh = useCallback(() => setReloadKey((value) => value + 1), []);
  const current = result?.id === id ? result : null;
  return { data: current?.data ?? null, error: current?.error ?? "", refresh };
}

