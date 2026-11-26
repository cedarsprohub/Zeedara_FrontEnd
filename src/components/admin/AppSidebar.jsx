import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  LayoutGrid,
  ShoppingCart,
  CreditCard,
  Truck,
  Ticket,
  RotateCcw,
  Users,
  Star,
  LifeBuoy,
  Scissors,
  FlaskConical,
  ShieldCheck,
  Settings,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  LogOut,
} from "lucide-react";
import logo from "../../assets/navbar/zeedara_logo.png";
import logoMark from "../../assets/admin/zeedara_logo_vertical.png";
import { useAdminAuth } from "../../context/AdminAuthContext.js";
import { useWorkQueues } from "./useWorkQueues";
import {
  adminDisplayName,
  adminInitial,
  adminRoleLabel,
} from "./adminIdentity";

// Grouped as the design lays them out. Every entry is a real route in
// AppRoutes — add the route before adding a link here.
const NAV_GROUPS = [
  {
    items: [
      { label: "Dashboard", to: "/admin", end: true, icon: LayoutDashboard },
    ],
  },
  {
    heading: "Catalog",
    items: [
      { label: "Products", to: "/admin/products", icon: Package },
      { label: "Categories", to: "/admin/categories", icon: LayoutGrid },
    ],
  },
  {
    heading: "Sales",
    items: [
      { label: "Orders", to: "/admin/orders", icon: ShoppingCart },
      { label: "Payments", to: "/admin/payments", icon: CreditCard },
      { label: "Shipping", to: "/admin/shipping", icon: Truck },
      { label: "Coupons", to: "/admin/coupons", icon: Ticket },
      { label: "Returns/Refund", to: "/admin/returns", icon: RotateCcw },
    ],
  },
  {
    heading: "Customers",
    items: [
      { label: "Customers", to: "/admin/customers", icon: Users },
      { label: "Reviews", to: "/admin/reviews", icon: Star },
      { label: "Support", to: "/admin/support", icon: LifeBuoy },
    ],
  },
  {
    heading: "Services",
    items: [
      {
        label: "Customer Hair",
        to: "/admin/custom-hair",
        icon: Scissors,
        badge: "custom_wig_open",
      },
      {
        label: "Skincare Clinic",
        to: "/admin/skincare-clinic",
        icon: FlaskConical,
        badge: "skincare_open",
      },
    ],
  },
  {
    divider: true,
    heading: "Administration",
    items: [
      { label: "Staff Roles", to: "/admin/staff-roles", icon: ShieldCheck },
      {
        label: "Settings",
        to: "/admin/settings",
        icon: Settings,
        trailing: ChevronRight,
      },
    ],
  },
];

function NavItem({ item, isCollapsed, onNavigate, queues }) {
  const Icon = item.icon;
  const Trailing = item.trailing;
  // Open-work count from /admin/dashboard/queues; hidden at zero.
  const count = item.badge && queues ? queues[item.badge] : 0;

  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      // With the labels gone the icon is all there is, so the name moves to
      // the tooltip and the accessible name.
      title={isCollapsed ? item.label : undefined}
      aria-label={isCollapsed ? item.label : undefined}
      className={({ isActive }) =>
        `flex w-full items-center gap-1.5 py-3 text-[14px] transition-colors ${
          isCollapsed ? "justify-center px-0" : "px-3"
        } ${
          isActive
            ? "bg-[#262626] font-bold text-[#ca9949]"
            : "font-medium text-[#828a9b] hover:bg-[#262626] hover:text-[#e3caa1]"
        }`
      }
    >
      <span className="relative shrink-0">
        <Icon className="size-5" strokeWidth={1.75} />
        {isCollapsed && count > 0 && (
          <span className="absolute -top-1 -right-1.5 size-2 rounded-full bg-[#ca9949]">
            <span className="sr-only">{count} open</span>
          </span>
        )}
      </span>
      {!isCollapsed && (
        <>
          <span className="flex-1 truncate text-left">{item.label}</span>
          {count > 0 && (
            <span
              className="flex h-[18px] min-w-[22px] items-center justify-center rounded-[4px] bg-[#2e3446] px-1.5 text-[11px] font-semibold text-[#c3c8d4]"
            >
              {count}
            </span>
          )}
          {Trailing && <Trailing className="size-4 shrink-0" />}
        </>
      )}
    </NavLink>
  );
}

// isOpen: the drawer below lg. isCollapsed: the icon-only rail at lg and up.
function AppSidebar({ isOpen, isCollapsed, onClose }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { admin, signOut } = useAdminAuth();
  const queues = useWorkQueues();

  // The rail only applies where the sidebar sits in the page. The drawer
  // always opens at full width, so it gets the labels back.
  const railClass = isCollapsed ? "lg:w-[76px]" : "lg:w-[287px]";

  // Clearing the session is what trips RequireAdminAuth into redirecting, so
  // there's no navigate() to pair with this.
  const handleSignOut = () => {
    setIsProfileOpen(false);
    signOut();
  };

  return (
    <>
      {/* Below lg the sidebar is an overlay drawer; the scrim only exists there. */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-30 bg-black/50 lg:hidden ${
          isOpen ? "" : "pointer-events-none opacity-0"
        } transition-opacity`}
      />

      <aside
        // Pinned to the viewport at every size: an overlay drawer below lg, a
        // sticky full-height column above it.
        className={`fixed inset-y-0 left-0 z-40 flex w-[287px] shrink-0 flex-col bg-[#1f1f1f] transition-[translate,width] duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${railClass} ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarBody
          isCollapsed={false}
          className="lg:hidden"
          admin={admin}
          isProfileOpen={isProfileOpen}
          setIsProfileOpen={setIsProfileOpen}
          onSignOut={handleSignOut}
          onNavigate={onClose}
          queues={queues}
        />
        <SidebarBody
          isCollapsed={isCollapsed}
          className="hidden lg:flex"
          admin={admin}
          isProfileOpen={isProfileOpen}
          setIsProfileOpen={setIsProfileOpen}
          onSignOut={handleSignOut}
          queues={queues}
        />
      </aside>
    </>
  );
}

// Rendered once for the drawer and once for the desktop column (only one is
// ever visible), so each can take its own collapsed state without media
// queries leaking into every class name.
function SidebarBody({
  isCollapsed,
  className,
  admin,
  isProfileOpen,
  setIsProfileOpen,
  onSignOut,
  onNavigate,
  queues,
}) {
  return (
    <div className={`min-h-0 flex-1 flex-col ${className}`}>
      {isCollapsed ? (
        // Just the Z mark: the top of the stacked logo, cropped.
        <div className="flex justify-center py-6">
          <span className="block h-[37px] w-[40px] overflow-hidden">
            <img
              src={logoMark}
              alt="Zeedara"
              className="-ml-[43px] block h-auto w-[127px] max-w-none"
            />
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-1 px-6 py-6">
          <img
            src={logo}
            alt="Zeedara"
            className="h-[26px] w-[132px] object-contain"
          />
          <span className="text-[10px] font-medium tracking-[0.08em] text-[#828a9b] uppercase">
            Admin Console
          </span>
        </div>
      )}

      <nav
        aria-label="Admin"
        className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-[#4a4a4a] pb-4"
      >
        {NAV_GROUPS.map((group, index) => (
          <div key={group.heading || index}>
            {group.divider && <hr className="mx-6 my-3 border-[#2e323c]" />}
            {group.heading &&
              (isCollapsed ? (
                // Headings don't fit the rail; a hairline keeps the groups apart.
                !group.divider && <hr className="mx-4 my-2 border-[#2e323c]" />
              ) : (
                <p className="px-6 pt-4 pb-2 text-[12px] font-medium text-[#828a9b]">
                  {group.heading}
                </p>
              ))}
            {group.items.map((item) => (
              <NavItem
                key={item.to}
                item={item}
                isCollapsed={isCollapsed}
                onNavigate={onNavigate}
                queues={queues}
              />
            ))}
          </div>
        ))}
      </nav>

      <div className="relative">
        {isProfileOpen && (
          <div
            className={`absolute bottom-full mb-2 bg-[#262626] py-1 shadow-lg ${
              isCollapsed ? "left-2 w-[180px]" : "right-3 left-3"
            }`}
          >
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left text-[14px] font-medium text-[#828a9b] transition-colors hover:text-[#e3caa1]"
            >
              <LogOut className="size-4 shrink-0" strokeWidth={1.75} />
              Sign out
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsProfileOpen((value) => !value)}
          aria-expanded={isProfileOpen}
          aria-label={isCollapsed ? adminDisplayName(admin) : undefined}
          title={isCollapsed ? adminDisplayName(admin) : undefined}
          className={`flex w-full cursor-pointer items-center gap-3 bg-[#262626] py-3 text-left ${
            isCollapsed ? "justify-center px-0" : "px-6"
          }`}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#ca9949] text-[14px] font-bold text-[#1f1f1f]">
            {adminInitial(admin)}
          </span>
          {!isCollapsed && (
            <>
              {/* Kept in step with the topbar's profile block. */}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-white">
                  {adminDisplayName(admin)}
                </span>
                <span className="block truncate text-[11px] font-medium text-[#828a9b]">
                  {adminRoleLabel(admin)}
                </span>
              </span>
              {isProfileOpen ? (
                <ChevronUp className="size-4 shrink-0 text-[#828a9b]" />
              ) : (
                <ChevronDown className="size-4 shrink-0 text-[#828a9b]" />
              )}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default AppSidebar;
