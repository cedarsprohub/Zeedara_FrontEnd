import { useState } from "react";
import { BellOff, CheckCheck } from "lucide-react";
import Seo from "../../../components/shared/Seo";
import Pagination from "../../../components/admin/Pagination";
import { CountTab } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { markAdminNotificationsRead, markAllAdminNotificationsRead } from "../../../api/admin/notifications";
import NotificationItem from "./NotificationItem";
import { PAGE_SIZE, TYPE_META } from "./data";
import { useInbox } from "./useInbox";

// The full "View all activity" list behind the topbar bell. The Figma design
// is the bell's dropdown panel (header + "Mark all read", rows, footer);
// this page is that panel at full size, with type tabs, an unread filter and
// paging.
function Notifications() {
  const { accessToken } = useAdminAuth();
  const [type, setType] = useState("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const { items, total, unread, counts, types, isLoading, error, reload, patch } = useInbox({
    type,
    unreadOnly,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const choose = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  // Opening a row marks it read; the link itself navigates.
  const open = (item) => {
    if (item.read) return;
    patch((data) => ({
      ...data,
      unread: Math.max(0, data.unread - 1),
      items: data.items.map((row) => (row.key === item.key ? { ...row, read: true } : row)),
    }));
    markAdminNotificationsRead([item.key], accessToken).catch(() => {});
  };

  const markAll = async () => {
    setMarkingAll(true);
    setActionError("");
    try {
      await markAllAdminNotificationsRead(accessToken);
      if (unreadOnly) reload();
      else patch((data) => ({ ...data, unread: 0, items: data.items.map((row) => ({ ...row, read: true })) }));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setMarkingAll(false);
    }
  };

  const tabs = [{ key: "all", label: "All" }, ...types.map((key) => ({ key, label: TYPE_META[key]?.label ?? key }))];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Notifications" description="Zeedara admin notifications." noindex />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 leading-[1.4]">
          <h1 className="text-[24px] font-bold text-[#262626]">Notifications</h1>
          <p className="text-[12px] font-medium text-[#667085]">
            {unread === 0 ? "You're all caught up" : `${unread} unread`} · last 90 days
          </p>
        </div>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {tabs.map((option) => (
          <CountTab key={option.key} label={option.label} count={counts[option.key]} isActive={option.key === type} onClick={() => choose(setType)(option.key)} />
        ))}
      </div>

      <section className="min-w-0 max-w-[760px] overflow-hidden rounded-[4px] bg-white shadow-[-2px_-9px_43.9px_24px_rgba(0,0,0,0.05)]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0f1f3] px-3 py-4 leading-[1.4]">
          <h2 className="text-[14px] font-semibold text-black">Notifications</h2>
          <div className="flex items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-[#48505e]">
              <input type="checkbox" checked={unreadOnly} onChange={(event) => choose(setUnreadOnly)(event.target.checked)} className="size-4 cursor-pointer accent-(--primary-color)" />
              Unread only
            </label>
            <button
              type="button"
              onClick={markAll}
              disabled={markingAll || unread === 0}
              className="flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#828a9b] hover:text-(--primary-color) disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-[#828a9b]"
            >
              <CheckCheck className="size-4" strokeWidth={1.75} />
              {markingAll ? "Marking…" : "Mark all read"}
            </button>
          </div>
        </header>

        {actionError && <p role="alert" className="bg-[#fae9e9] px-3 py-2 text-[12px] font-medium text-[#cf251f]">{actionError}</p>}

        {isLoading ? (
          <p className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading notifications…</p>
        ) : error ? (
          <p className="px-4 py-16 text-center text-[14px] text-[#cf251f]">
            {error} <button type="button" onClick={reload} className="cursor-pointer font-semibold underline">Try again</button>
          </p>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-16 text-center text-[14px] text-[#828a9b]">
            <BellOff className="size-8 text-[#c4c8d0]" strokeWidth={1.5} aria-hidden="true" />
            {unreadOnly ? "No unread notifications." : "Nothing here yet."}
          </div>
        ) : (
          <ul className="flex flex-col gap-1 px-1 py-1">
            {items.map((item) => (
              <li key={item.key}>
                <NotificationItem item={item} onOpen={open} />
              </li>
            ))}
          </ul>
        )}

        {pageCount > 1 && (
          <footer className="flex justify-center border-t border-[#f0f1f3] px-3 py-3">
            <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
          </footer>
        )}
      </section>
    </div>
  );
}

export default Notifications;
