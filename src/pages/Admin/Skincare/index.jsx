import { useCallback, useState } from "react";
import { Link, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Banknote, CalendarDays, Download, Repeat } from "lucide-react";
import Seo from "../../../components/shared/Seo";
import { StatCard } from "../../../components/admin/AdminUi";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { toAmount } from "../../../utils/formatCurrency";
import { formatNairaShort } from "../Dashboard/formatNairaShort";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import MoneyNote from "../../../components/admin/MoneyNote";
import { downloadText } from "../Orders/printDocuments";
import { exportAdminSkincare } from "../../../api/admin/skincare";
import { BASE_PATH, todayISO } from "./data";
import { useClinicOverview } from "./useClinicData";
import ScheduleView from "./ScheduleView";
import BookingsView from "./BookingsView";
import BookingPanel from "./BookingPanel";
import ServicesView from "./ServicesView";
import ServicePanel from "./ServicePanel";
import TherapistsView from "./TherapistsView";
import TherapistPanel from "./TherapistPanel";

const plural = (count, word) => `${count.toLocaleString("en-NG")} ${word}${count === 1 ? "" : "s"}`;

// Header tabs. Each is a sub-URL so a booking panel can open over either
// (/admin/skincare-clinic/booking/:id, /admin/skincare-clinic/bookings/:id).
function ClinicTab({ to, label, count, isActive }) {
  return (
    <Link
      to={to}
      aria-current={isActive ? "page" : undefined}
      className={`flex shrink-0 items-center gap-[7px] rounded-[2px] border px-3 py-1.5 text-[12px] leading-[1.4] transition-colors ${
        isActive
          ? "border-(--primary-color) bg-(--primary-color) text-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]"
          : "border-[#f0f1f3] bg-white hover:border-[#dadde2]"
      }`}
    >
      <span className={`font-semibold ${isActive ? "" : "text-[#48505e]"}`}>{label}</span>
      <span className={`font-medium ${isActive ? "" : "text-[#667085]"}`}>{count ?? 0}</span>
    </Link>
  );
}

// The page shell: title, Export CSV, KPI cards and the Schedule / All
// bookings / Services / Therapists tabs. Everything below the tabs is the matched sub-route.
function ClinicLayout() {
  const { accessToken } = useAdminAuth();
  const money = useAdminMoney();
  const { pathname } = useLocation();
  const [today] = useState(todayISO);
  // Bumped after any change so the overview, calendar and table all refetch.
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((value) => value + 1), []);
  // The bookings table's filters live here so Export CSV can follow them.
  const [tableFilters, setTableFilters] = useState({ q: "", status: "all", sort: { key: "created", direction: "desc" } });
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const overview = useClinicOverview(today, version);
  const onBookings = pathname.startsWith(`${BASE_PATH}/bookings`);
  const onServices = pathname.startsWith(`${BASE_PATH}/services`);
  const onTherapists = pathname.startsWith(`${BASE_PATH}/therapists`);
  const onSchedule = !onBookings && !onServices && !onTherapists;

  const exportCsv = async () => {
    setIsExporting(true);
    setExportError("");
    try {
      const { q, status, sort } = tableFilters;
      // On the Schedule tab there are no filters: export every booking.
      const params = onBookings
        ? { q: q.trim() || undefined, status: status === "all" ? undefined : status, sort: `${sort.direction === "desc" ? "-" : ""}${sort.key}` }
        : { sort: "-appointment" };
      downloadText(await exportAdminSkincare(params, accessToken), "zeedara-skincare-bookings.csv");
    } catch (err) {
      setExportError(err.message || "Couldn't export bookings.");
    } finally {
      setIsExporting(false);
    }
  };

  const average = toAmount(overview.average_session_ngn);
  const subtitle = `${plural(overview.upcoming, "upcoming appointment")} · ${overview.scheduled_today} today · ${overview.awaiting_schedule} awaiting scheduling · ${plural(overview.active_services, "active service")}`;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Seo title="Skincare Clinic" description="Zeedara admin skincare clinic bookings." noindex />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 leading-[1.4]">
          <h1 className="text-[24px] font-bold text-[#262626]">Skincare Clinic</h1>
          <p className="text-[12px] font-medium text-[#667085]">{overview.isLoading && !overview.service_name ? "Loading…" : subtitle}</p>
          <MoneyNote className="pt-1" />
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={isExporting}
          className="flex h-10 cursor-pointer items-center justify-center gap-[7px] rounded-[2px] border border-[#dadde2] bg-white px-4 text-[14px] font-semibold text-black shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download className="size-[17px]" strokeWidth={2} />
          {isExporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>

      {(exportError || overview.error) && (
        <p role="alert" className="bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">
          {exportError || overview.error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Clinic revenue"
          value={money.formatShort(overview.revenue_ngn)}
          note={`${plural(overview.completed_sessions, "completed session")}`}
          icon={Banknote}
          iconBg="rgba(255,105,0,0.1)"
          iconColor="#ff6900"
        />
        <StatCard
          label="Upcoming"
          value={overview.upcoming.toLocaleString("en-NG")}
          note={`${overview.scheduled_today} scheduled today`}
          icon={CalendarDays}
          iconBg="#eff8ff"
          iconColor="#2e90fa"
        />
        <StatCard
          label="Average session value"
          value={money.converted ? money.formatShort(average) : average >= 1000 ? `₦${(average / 1000).toFixed(1).replace(/\.0$/, "")}K` : formatNairaShort(average)}
          note={`Avg. across ${plural(overview.completed_sessions, "session")}`}
          icon={Repeat}
          iconBg="#f4f3ff"
          iconColor="#7a5af8"
        />
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        <ClinicTab to={BASE_PATH} label="Schedule" count={overview.upcoming} isActive={onSchedule} />
        <ClinicTab to={`${BASE_PATH}/bookings`} label="All bookings" count={overview.total_bookings} isActive={onBookings} />
        <ClinicTab to={`${BASE_PATH}/services`} label="Services" count={overview.active_services} isActive={onServices} />
        <ClinicTab to={`${BASE_PATH}/therapists`} label="Therapists" count={overview.therapists.length} isActive={onTherapists} />
      </div>

      <Outlet context={{ today, version, refresh, overview, tableFilters, setTableFilters }} />
    </div>
  );
}

// /admin/skincare-clinic/*                    Schedule (calendar) tab
//   booking/:consultationId                   … with a booking open over it
//   bookings                                  All bookings table
//   bookings/:consultationId                  … with a booking open over it
//   services, services/new, services/:id      Services (cards) + add/edit panel
//   therapists, therapists/new, therapists/:id Therapists (table) + add/edit panel
function AdminSkincare() {
  return (
    <Routes>
      <Route element={<ClinicLayout />}>
        <Route element={<ScheduleView />}>
          <Route index element={null} />
          <Route path="booking/:consultationId" element={<BookingPanel closeTo={BASE_PATH} />} />
        </Route>
        <Route path="bookings" element={<BookingsView />}>
          <Route path=":consultationId" element={<BookingPanel closeTo={`${BASE_PATH}/bookings`} />} />
        </Route>
        <Route path="services" element={<ServicesView />}>
          <Route path="new" element={<ServicePanel />} />
          <Route path=":serviceId" element={<ServicePanel />} />
        </Route>
        <Route path="therapists" element={<TherapistsView />}>
          <Route path="new" element={<TherapistPanel />} />
          <Route path=":therapistId" element={<TherapistPanel />} />
        </Route>
        <Route path="*" element={<ScheduleView />} />
      </Route>
    </Routes>
  );
}

export default AdminSkincare;
