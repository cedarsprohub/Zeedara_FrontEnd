import { Link } from "react-router-dom";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { markAdminNotificationsRead, markAllAdminNotificationsRead } from "../../../api/admin/notifications";
import NotificationItem from "./NotificationItem";
import { useInbox } from "./useInbox";

// The Figma "Notifications" dropdown (node 4023:21400): header with "Mark all
// read", the newest few rows, and "View all activity". Built to sit inside
// the topbar bell's <Dropdown width={371}>; `onClose` is its close().
// `onUnreadChange` lets the bell update its dot.
function NotificationsPanel({ onClose, onUnreadChange, limit = 5 }) {
  const { accessToken } = useAdminAuth();
  const { items, unread, isLoading, error, patch } = useInbox({ type: "all", unreadOnly: false, limit, offset: 0 });

  const open = (item) => {
    onClose?.();
    if (item.read) return;
    patch((data) => ({ ...data, unread: Math.max(0, data.unread - 1) }));
    markAdminNotificationsRead([item.key], accessToken)
      .then((data) => onUnreadChange?.(data.unread))
      .catch(() => {});
  };

  const markAll = () => {
    patch((data) => ({ ...data, unread: 0, items: data.items.map((row) => ({ ...row, read: true })) }));
    markAllAdminNotificationsRead(accessToken)
      .then(() => onUnreadChange?.(0))
      .catch(() => {});
  };

  return (
    <div className="-mx-2 -my-3 flex flex-col overflow-hidden bg-white">
      <div className="flex items-center justify-between border-b border-[#f0f1f3] px-3 py-4 leading-[1.4]">
        <p className="text-[14px] font-semibold text-black">Notifications</p>
        <button type="button" onClick={markAll} disabled={unread === 0} className="cursor-pointer text-[12px] font-medium text-[#828a9b] hover:text-(--primary-color) disabled:cursor-default disabled:opacity-50">
          Mark all read
        </button>
      </div>
      <div className="flex max-h-[233px] flex-col gap-1 overflow-y-auto px-1 py-1">
        {isLoading ? (
          <p className="px-3 py-6 text-center text-[12px] text-[#828a9b]">Loading…</p>
        ) : error ? (
          <p className="px-3 py-6 text-center text-[12px] text-[#cf251f]">{error}</p>
        ) : items.length === 0 ? (
          <p className="px-3 py-6 text-center text-[12px] text-[#828a9b]">You're all caught up.</p>
        ) : (
          items.map((item) => <NotificationItem key={item.key} item={item} onOpen={open} />)
        )}
      </div>
      <Link to="/admin/notifications" onClick={onClose} className="border-t border-[#f0f1f3] px-3 py-5 text-center text-[12px] font-medium text-[#667085] hover:text-(--primary-color)">
        View all activity
      </Link>
    </div>
  );
}

export default NotificationsPanel;
