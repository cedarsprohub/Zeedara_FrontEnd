import { useState } from "react";
import { Outlet } from "react-router-dom";
import AppSidebar from "../components/admin/AppSidebar";
import AppTopbar from "../components/admin/AppTopbar";
import { AdminMoneyProvider } from "../context/AdminMoneyProvider";

const COLLAPSED_KEY = "zeedara_admin_sidebar_collapsed";

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

function AdminLayout() {
  // Two separate states for the one button: below lg it opens and closes
  // the overlay drawer; at lg and up it folds the sidebar to an icon rail.
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(readCollapsed);

  const toggleSidebar = () => {
    if (!isDesktop()) {
      setIsDrawerOpen((value) => !value);
      return;
    }
    setIsCollapsed((value) => {
      const next = !value;
      // Remembered per browser, so the console opens the way it was left.
      try {
        localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // Storage blocked: the toggle still works for this visit.
      }
      return next;
    });
  };

  return (
    <AdminMoneyProvider>
    <div className="flex min-h-screen bg-[#f9fafb]">
      <AppSidebar
        isOpen={isDrawerOpen}
        isCollapsed={isCollapsed}
        onClose={() => setIsDrawerOpen(false)}
      />

      {/* min-w-0 so wide tables scroll inside the column instead of pushing it. */}
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar
          onToggleSidebar={toggleSidebar}
          isSidebarCollapsed={isCollapsed}
        />
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
    </AdminMoneyProvider>
  );
}

export default AdminLayout;
