import { useEffect, useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  ExternalLink,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Store,
} from "lucide-react";
import { useAdminAuth } from "../../context/AdminAuthContext.js";
import Dropdown, { DropdownDivider, DropdownItem } from "./Dropdown";
import NotificationsPanel from "../../pages/Admin/Notifications/NotificationsPanel";
import { getAdminUnreadCount } from "../../api/admin/notifications";
import {
  adminDisplayName,
  adminInitial,
  adminRoleLabel,
} from "./adminIdentity";

// Each target list page reads `?q=` into its own search box.
const SEARCH_TARGETS = [
  { label: "Orders", to: "/admin/orders" },
  { label: "Products", to: "/admin/products" },
  { label: "Customers", to: "/admin/customers" },
];

// One box for three lists: typing offers "Search orders / products /
// customers for …"; Enter takes the highlighted one (Orders by default).
function TopbarSearch() {
  const navigate = useNavigate();
  const listId = useId();
  const [value, setValue] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const term = value.trim();
  const showMenu = isOpen && term.length > 0;

  const go = (target) => {
    navigate(`${target.to}?q=${encodeURIComponent(term)}`);
    setIsOpen(false);
    setValue("");
  };

  const onKeyDown = (event) => {
    if (!showMenu) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index + step + SEARCH_TARGETS.length) % SEARCH_TARGETS.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(SEARCH_TARGETS[active]);
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    // min-w-0 lets the field shrink below its placeholder on narrow screens
    // instead of forcing the whole bar wider than the viewport.
    <div className="relative min-w-0 max-w-[602px] flex-1">
      <div className="flex h-[41px] items-center gap-2 border border-[#f0f1f3] bg-[#f9fafb] px-3 focus-within:border-[#dadde2]">
        <Search className="size-5 shrink-0 text-[#828a9b]" strokeWidth={1.75} />
        <input
          type="search"
          role="combobox"
          aria-expanded={showMenu}
          aria-controls={listId}
          aria-activedescendant={showMenu ? `${listId}-${active}` : undefined}
          aria-label="Search orders, products, customers"
          placeholder="Search orders, products, customers..."
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setActive(0);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          // Delayed so a click on an option lands before the menu goes.
          onBlur={() => setTimeout(() => setIsOpen(false), 150)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent text-[14px] text-[#262626] placeholder:text-[#828a9b] focus:outline-none"
        />
      </div>
      {showMenu && (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full right-0 left-0 z-30 mt-1 border border-[#f0f1f3] bg-white py-1 shadow-[0px_12px_24px_rgba(16,24,40,0.12)]"
        >
          {SEARCH_TARGETS.map((target, index) => (
            <li
              key={target.to}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => go(target)}
              className={`flex cursor-pointer items-center gap-2 px-3 py-2.5 text-[14px] ${
                index === active ? "bg-[#f9fafb] text-black" : "text-[#48505e]"
              }`}
            >
              <Search className="size-4 shrink-0 text-[#828a9b]" strokeWidth={1.75} />
              <span className="truncate">
                Search {target.label.toLowerCase()} for{" "}
                <span className="font-semibold">“{term}”</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Unread count for the bell's dot: on load, then every minute.
function useUnreadCount() {
  const { accessToken } = useAdminAuth();
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    const load = () =>
      getAdminUnreadCount(accessToken)
        .then((data) => active && setUnread(data?.unread ?? 0))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [accessToken]);
  return [unread, setUnread];
}

// The bell opens the latest-activity dropdown from the design; its
// "View all activity" link goes to /admin/notifications.
function NotificationsBell() {
  const [unread, setUnread] = useUnreadCount();
  return (
    <Dropdown
      align="right"
      width={371}
      label="Notifications"
      trigger={({ isOpen, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
          className="relative cursor-pointer p-2 text-[#48505e] transition-colors hover:text-black"
        >
          <Bell className="size-6" strokeWidth={1.75} />
          {unread > 0 && (
            <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-[#f04438]" />
          )}
        </button>
      )}
    >
      {(close) => <NotificationsPanel onClose={close} onUnreadChange={setUnread} />}
    </Dropdown>
  );
}

function AppTopbar({ onToggleSidebar, isSidebarCollapsed }) {
  const { admin, signOut } = useAdminAuth();

  return (
    <header className="sticky top-0 z-20 flex h-[82px] shrink-0 items-center gap-2 border-b border-[#f0f1f3] bg-white px-4 sm:gap-4 sm:px-6">
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={isSidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
        title={isSidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
        className="shrink-0 cursor-pointer p-1.5 text-[#48505e] transition-colors hover:text-black"
      >
        {/* The icon shows which way the click will go (desktop only — below
            lg the same button opens the drawer). */}
        {isSidebarCollapsed ? (
          <PanelLeftOpen className="size-5" strokeWidth={1.75} />
        ) : (
          <PanelLeftClose className="size-5" strokeWidth={1.75} />
        )}
      </button>

      <TopbarSearch />

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-4">
        {/* The storefront is a different app surface, so this leaves the
            dashboard rather than routing inside it. Dropped on phones, where
            the bar has no room to spare and the storefront is a tab away. */}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View storefront"
          title="View storefront"
          className="hidden p-2 text-[#48505e] transition-colors hover:text-black sm:block"
        >
          <ExternalLink className="size-5" strokeWidth={1.75} />
        </a>

        <NotificationsBell />

        <Dropdown
          align="right"
          width={212}
          label="Profile options"
          trigger={({ isOpen, toggle, ref }) => (
            <button
              ref={ref}
              type="button"
              onClick={toggle}
              aria-haspopup="menu"
              aria-expanded={isOpen}
              aria-label="Profile options"
              className="flex cursor-pointer items-center gap-2 rounded text-left sm:gap-3"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#ca9949] text-[14px] font-bold text-white sm:size-10">
                {adminInitial(admin)}
              </span>
              {/* 14px/11px rather than the design's 16px/12px — at 16px the name
                  outweighed the 14px nav and page copy around it. */}
              <span className="hidden max-w-[160px] sm:block">
                <span className="block truncate text-[14px] font-semibold text-[#262626]">
                  {adminDisplayName(admin)}
                </span>
                <span className="block truncate text-[11px] font-medium text-[#828a9b]">
                  {adminRoleLabel(admin)}
                </span>
              </span>
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="mb-1 flex flex-col border-b border-[#eaecf0] px-2 py-3 leading-[1.4]">
                <span className="truncate text-[14px] font-semibold text-black">
                  {adminDisplayName(admin)}
                </span>
                <span className="truncate text-[12px] font-medium text-[#667085]">
                  {admin?.email}
                </span>
              </div>
              <DropdownItem as={Link} to="/admin/account-settings" icon={Settings} onClick={close}>
                Account settings
              </DropdownItem>
              <DropdownItem as={Link} to="/admin/settings" icon={Store} onClick={close}>
                Store settings
              </DropdownItem>
              <DropdownItem as={Link} to="/admin/staff-roles?tab=activity" icon={Activity} onClick={close}>
                Activity log
              </DropdownItem>
              <DropdownDivider />
              {/* Clearing the session trips RequireAdminAuth into redirecting. */}
              <DropdownItem
                tone="danger"
                icon={LogOut}
                onClick={() => {
                  close();
                  signOut();
                }}
              >
                Sign out
              </DropdownItem>
            </>
          )}
        </Dropdown>
      </div>
    </header>
  );
}

export default AppTopbar;
