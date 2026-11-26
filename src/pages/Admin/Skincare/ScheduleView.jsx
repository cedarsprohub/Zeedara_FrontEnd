import { useCallback, useMemo, useState } from "react";
import { Outlet, useNavigate, useOutletContext } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { TONES } from "../Customers/detail/statusStyles";
import DayDialog from "./DayDialog";
import { Avatar, Tag } from "./ClinicUi";
import { useClinicCalendar } from "./useClinicData";
import {
  BASE_PATH,
  CHIP,
  WEEKDAYS,
  firstName,
  formatClock,
  formatDay,
  fromISODate,
  monthGrid,
  monthLabel,
  statusTag,
  toISODate,
  weekdayShort,
} from "./data";

const MAX_CHIPS = 3;
const cardCls = "min-w-0 flex-1 rounded-[12px] border-[0.667px] border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]";

function TimeBadge({ children, className = "bg-[#f0f1f3] text-[#667085]" }) {
  return (
    <span className={`inline-flex h-[19px] shrink-0 items-center rounded-[2px] px-[5px] text-[10px] font-semibold leading-[15px] ${className}`}>
      {children}
    </span>
  );
}

function DayCell({ day, items, inMonth, isToday, onOpenDay, onOpenBooking }) {
  const extra = items.length - MAX_CHIPS;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpenDay(toISODate(day))}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpenDay(toISODate(day));
        }
      }}
      aria-label={`${formatDay(toISODate(day))}, ${items.length} appointment${items.length === 1 ? "" : "s"}`}
      className={`flex min-h-[86px] min-w-0 cursor-pointer flex-col gap-[3px] overflow-hidden rounded-[4px] border p-1.5 text-left transition-colors hover:border-[#d6b176] focus-visible:outline-2 focus-visible:outline-(--primary-color) ${
        isToday ? "border-[#d6b176] bg-[#fcfcfc]" : "border-[#eaecf0] bg-white"
      } ${inMonth ? "" : "bg-[#fcfcfd] opacity-50"}`}
    >
      <span className={`text-[12px] font-semibold leading-[1.4] ${inMonth ? "text-[#48505e]" : "text-[#575f71]"}`}>{day.getDate()}</span>
      {items.slice(0, MAX_CHIPS).map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpenBooking(item.id);
          }}
          title={`${formatClock(item.scheduled_time)} ${item.full_name} · ${item.service_name ?? ""}${item.therapist_name ? ` with ${item.therapist_name}` : ""} · ${statusTag(item.status).label}`}
          className={`block h-[19px] w-full shrink-0 cursor-pointer truncate rounded-[2px] px-[5px] text-left text-[10px] font-semibold leading-[19px] hover:opacity-80 ${CHIP[item.status] ?? CHIP.pending_review}`}
        >
          {formatClock(item.scheduled_time)} {firstName(item.full_name)}
        </button>
      ))}
      {extra > 0 && <span className="px-[5px] text-[10px] font-semibold text-[#667085]">+{extra} more</span>}
    </div>
  );
}

// The Schedule tab: month calendar of bookings, the day dialog (free slots
// to book into), and the Today / Next 7 days panels. A booking opens in the
// panel at booking/:id, rendered through the outlet below.
function ScheduleView() {
  const { formatShort } = useAdminMoney();
  const context = useOutletContext();
  const { today, version, overview } = context;
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => fromISODate(today));
  const [openDay, setOpenDay] = useState(null);
  const [therapistId, setTherapistId] = useState("");
  const closeDay = useCallback(() => setOpenDay(null), []);

  const { start, end, days } = useMemo(() => monthGrid(month), [month]);
  const calendar = useClinicCalendar(toISODate(start), toISODate(end), version, therapistId);
  const describe = (item) =>
    [item.service_name || overview.service_name, item.therapist_name].filter(Boolean).join(" · ");

  const byDay = useMemo(() => {
    const map = new Map();
    calendar.items.forEach((item) => {
      if (!map.has(item.scheduled_date)) map.set(item.scheduled_date, []);
      map.get(item.scheduled_date).push(item);
    });
    return map;
  }, [calendar.items]);

  const shiftMonth = (delta) => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  const openBooking = (id) => navigate(`${BASE_PATH}/booking/${id}`);

  return (
    <>
      <section className="min-w-0 rounded-[4px] border border-[#eaecf0] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#eaecf0] px-[18px] py-4">
          <div className="flex items-center gap-4 px-1 py-2 sm:gap-10 sm:px-6">
            <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month" className="cursor-pointer rounded text-[#48505e] hover:text-black">
              <ArrowLeft className="size-6" strokeWidth={1.5} />
            </button>
            <h2 aria-live="polite" className="min-w-[110px] text-center text-[16px] font-semibold leading-[1.4] whitespace-nowrap text-[#48505e]">{monthLabel(month)}</h2>
            <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month" className="cursor-pointer rounded text-[#48505e] hover:text-black">
              <ArrowRight className="size-6" strokeWidth={1.5} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMonth(fromISODate(today))}
            className="cursor-pointer rounded-[4px] border border-[#dadde2] px-3 py-2 text-[12px] font-semibold leading-[1.4] text-[#48505e] hover:border-[#9fa5b2] hover:text-black"
          >
            Today
          </button>
          {overview.therapists.length > 0 && (
            <label className="flex items-center gap-2 text-[12px] font-semibold text-[#48505e]">
              <span className="sr-only sm:not-sr-only">Therapist</span>
              <select
                value={therapistId}
                onChange={(event) => setTherapistId(event.target.value)}
                className="h-[34px] rounded-[4px] border border-[#dadde2] bg-white px-2 text-[12px] font-semibold text-[#48505e] focus:border-(--primary-color) focus:outline-none"
              >
                <option value="">All therapists</option>
                {overview.therapists.map((therapist) => (
                  <option key={therapist.id} value={therapist.id}>{therapist.name}</option>
                ))}
              </select>
            </label>
          )}
          <p className="ml-auto text-[12px] font-semibold leading-[1.4] text-[#48505e]">
            {calendar.isLoading
              ? "Loading…"
              : `${calendar.total} booking(s) · ${formatShort(calendar.completed_revenue_ngn)} completed`}
          </p>
        </div>

        {calendar.error && (
          <p role="alert" className="mx-4 mt-4 bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">{calendar.error}</p>
        )}

        <div className="overflow-x-auto px-4 pt-4">
          <div className="grid min-w-[640px] grid-cols-7 gap-1.5" aria-busy={calendar.isLoading}>
            {WEEKDAYS.map((name) => (
              <span key={name} className="pb-[5px] text-center text-[12px] font-semibold leading-[1.4] text-[#667085]">{name}</span>
            ))}
            {days.map((day) => {
              const iso = toISODate(day);
              return (
                <DayCell
                  key={iso}
                  day={day}
                  items={byDay.get(iso) ?? []}
                  inMonth={day.getMonth() === month.getMonth()}
                  isToday={iso === today}
                  onOpenDay={setOpenDay}
                  onOpenBooking={openBooking}
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-[14px] px-4 py-4 text-[12px] font-medium leading-[1.4] text-[#667085]">
          <span className="flex items-center gap-[7px]"><span className="size-2 rounded-[2px] bg-[#bf8322]" />Scheduled</span>
          <span className="flex items-center gap-[7px]"><span className="size-2 rounded-[2px] bg-[#12b76a]" />Completed</span>
          <span className="flex items-center gap-[7px]"><span className="size-2 rounded-[2px] bg-[#f04438]" />Cancelled / no-show</span>
        </div>
      </section>

      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <section className={`${cardCls} w-full`}>
          <div className="flex items-center justify-between border-b-[0.667px] border-[#f0f1f3] px-[18px] py-4 leading-[1.4]">
            <h2 className="text-[14px] font-semibold text-black">Today</h2>
            <p className="text-[12px] font-medium text-[#667085]">{formatDay(today)}</p>
          </div>
          {overview.today_items.length === 0 ? (
            <p className="px-[18px] py-8 text-center text-[12px] font-medium text-[#828a9b]">
              {overview.isLoading ? "Loading…" : "No appointments today."}
            </p>
          ) : (
            <ul>
              {overview.today_items.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => openBooking(item.id)} className="flex w-full cursor-pointer items-center gap-3 px-[18px] py-4 text-left hover:bg-[#fcfcfc]">
                    <TimeBadge>{formatClock(item.scheduled_time)}</TimeBadge>
                    <Avatar name={item.full_name} />
                    <span className="min-w-0 flex-1 leading-[1.4]">
                      <span className="block truncate text-[12px] font-semibold text-black">{item.full_name}</span>
                      <span className="block truncate text-[11px] font-medium text-[#667085]">{describe(item)}</span>
                    </span>
                    <Tag {...statusTag(item.status)} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${cardCls} w-full`}>
          <div className="border-b-[0.667px] border-[#f0f1f3] px-[18px] py-4">
            <h2 className="text-[14px] font-semibold leading-[1.4] text-black">Next 7 days</h2>
          </div>
          {overview.next_7_days.length === 0 ? (
            <p className="px-[18px] py-8 text-center text-[12px] font-medium text-[#828a9b]">
              {overview.isLoading ? "Loading…" : "Nothing booked for the coming week."}
            </p>
          ) : (
            <ul className="px-[18px]">
              {overview.next_7_days.map((item) => (
                <li key={item.id} className="border-b border-[#f0f1f3] last:border-b-0">
                  <button type="button" onClick={() => openBooking(item.id)} className="flex w-full cursor-pointer items-center gap-3 py-3 text-left hover:bg-[#fcfcfc]">
                    <TimeBadge>{weekdayShort(item.scheduled_date)}</TimeBadge>
                    <span className="min-w-0 flex-1 leading-[1.4]">
                      <span className="block truncate text-[12px] font-semibold text-black">{item.full_name}</span>
                      <span className="block truncate text-[11px] font-medium text-[#667085]">
                        {formatDay(item.scheduled_date)} · {describe(item)}
                      </span>
                    </span>
                    <span
                      className="inline-flex h-[19px] shrink-0 items-center rounded-[2px] px-[5px] text-[12px] font-semibold"
                      style={{ backgroundColor: TONES.green.bg, color: "#0d824c" }}
                    >
                      {formatClock(item.scheduled_time)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {openDay && (
        <DayDialog
          day={openDay}
          items={byDay.get(openDay) ?? []}
          therapistId={therapistId}
          onClose={closeDay}
          onOpenBooking={(id) => {
            setOpenDay(null);
            openBooking(id);
          }}
        />
      )}

      <Outlet context={context} />
    </>
  );
}

export default ScheduleView;
