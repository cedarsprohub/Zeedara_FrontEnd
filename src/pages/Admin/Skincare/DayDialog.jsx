import { useEffect, useId, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ArrowLeft, CalendarDays, Plus, X } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import {
  getAdminSkincareAvailability,
  listAdminSkincare,
  updateAdminSkincareConsultation,
} from "../../../api/admin/skincare";
import { Avatar, Tag } from "./ClinicUi";
import { AVAILABILITY, formatClock, formatDay, hhmm, labelFor, statusTag } from "./data";

const rowCls = "flex w-full items-center gap-3 rounded-[4px] border border-dashed border-[#f0f1f3] bg-[#f5f5f5] px-4 py-3";
const outlineBtn =
  "flex h-[34px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#f0f1f3] bg-white px-3 text-[12px] font-semibold text-[#575f71] transition-colors hover:border-[#dadde2] hover:text-black disabled:cursor-not-allowed disabled:opacity-60";
const slotBtn =
  "flex h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-[#f0f1f3] bg-white px-3 text-[12px] font-semibold text-[#575f71] transition-colors hover:border-[#d6b176] hover:text-black";

// Escape closes, focus moves into the dialog, the page behind doesn't scroll.
function useDialog(onClose) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);
  return ref;
}

// The day's free slots per therapist (plus clinic-wide slots for bookings
// without one), from the availability endpoint. `version` refetches after
// a booking is made.
function useDayAvailability(day, version) {
  const { accessToken } = useAdminAuth();
  const [result, setResult] = useState(null);
  const key = `${day}|${version}`;
  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    getAdminSkincareAvailability({ date: day }, accessToken)
      .then((data) => active && setResult({ key, data, error: "" }))
      .catch((err) => active && setResult({ key, data: null, error: err.message || "Couldn't load free slots." }));
    return () => {
      active = false;
    };
  }, [accessToken, day, key]);
  return result?.key === key ? result : { data: result?.data ?? null, error: "", isLoading: true };
}

// Paid requests waiting for a slot, to book into `time` on `day` with
// `therapist` (null = no therapist).
function BookPicker({ day, time, therapist, onBack, onBooked }) {
  const { accessToken } = useAdminAuth();
  const [result, setResult] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listAdminSkincare({ status: "pending_review", sort: "created", limit: 100 }, accessToken)
      .then((data) => active && setResult({ items: data.items, error: "" }))
      .catch((err) => active && setResult({ items: [], error: err.message || "Couldn't load requests." }));
    return () => {
      active = false;
    };
  }, [accessToken]);

  const book = async (consultation) => {
    setBusyId(consultation.id);
    setError("");
    try {
      await updateAdminSkincareConsultation(
        consultation.id,
        {
          status: "scheduled",
          scheduled_date: day,
          scheduled_time: `${hhmm(time)}:00`,
          therapist_id: therapist?.therapist_id ?? null,
        },
        accessToken,
      );
      onBooked(consultation);
    } catch (err) {
      setError(err.message || "Couldn't book this slot.");
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={onBack} className="flex w-fit cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-[#575f71] hover:text-black">
        <ArrowLeft className="size-4" strokeWidth={2} /> Back to the day
      </button>
      <p className="text-[12px] font-medium text-[#828a9b]">
        Choose a paid request to book at <span className="font-semibold text-black">{formatClock(time)}</span>
        {therapist?.therapist_id ? <> with <span className="font-semibold text-black">{therapist.name}</span></> : " (no therapist)"}.
      </p>
      {error && <p role="alert" className="bg-[#fae9e9] px-3 py-2 text-[12px] font-medium text-[#cf251f]">{error}</p>}
      {!result ? (
        <p className="py-8 text-center text-[12px] font-medium text-[#828a9b]">Loading requests…</p>
      ) : result.error ? (
        <p role="alert" className="py-8 text-center text-[12px] font-medium text-[#cf251f]">{result.error}</p>
      ) : result.items.length === 0 ? (
        <p className="py-8 text-center text-[12px] font-medium text-[#828a9b]">No paid requests are waiting for a slot.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {result.items.map((consultation) => (
            <li key={consultation.id} className={rowCls}>
              <Avatar name={consultation.full_name} />
              <span className="min-w-0 flex-1 leading-[1.4]">
                <span className="block truncate text-[12px] font-semibold text-black">
                  {consultation.consultation_number} · {consultation.full_name}
                </span>
                <span className="block truncate text-[11px] font-medium text-[#667085]">
                  {consultation.service_name ? `${consultation.service_name} (${consultation.duration_minutes} min) · ` : ""}
                  Prefers {consultation.availability.map((value) => labelFor(AVAILABILITY, value).toLowerCase()).join(", ")}
                </span>
              </span>
              <button type="button" onClick={() => book(consultation)} disabled={busyId !== null} className={outlineBtn}>
                <Plus className="size-4" strokeWidth={2} /> {busyId === consultation.id ? "Booking…" : "Book"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// One group of free slots (a therapist, or "no therapist").
function SlotGroup({ group, canBook, onBook }) {
  const free = group.slots.filter((slot) => slot.free);
  return (
    <div className="flex flex-col gap-2 rounded-[4px] border border-[#f0f1f3] px-4 py-3">
      <div className="flex items-center gap-3">
        {group.therapist_id && <Avatar name={group.name} />}
        <span className="min-w-0 flex-1 leading-[1.4]">
          <span className="block truncate text-[12px] font-semibold text-black">{group.name}</span>
          <span className="block truncate text-[11px] font-medium text-[#667085]">
            {!group.working
              ? "Not working this day"
              : `${free.length} of ${group.slots.length} slot(s) free${group.title ? ` · ${group.title}` : ""}`}
          </span>
        </span>
      </div>
      {group.working && free.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {free.map((slot) =>
            canBook ? (
              <button key={slot.time} type="button" onClick={() => onBook(slot.time, group)} className={slotBtn} aria-label={`Book ${formatClock(slot.time)} with ${group.name}`}>
                <Plus className="size-3.5" strokeWidth={2} /> {formatClock(slot.time)}
              </button>
            ) : (
              <span key={slot.time} className="flex h-[34px] items-center rounded-[4px] bg-[#f5f5f5] px-3 text-[12px] font-medium text-[#9fa5b2]">{formatClock(slot.time)}</span>
            ),
          )}
        </div>
      )}
    </div>
  );
}

// One day: its appointments (click to open in the booking panel), then the
// free slots per therapist — each a Book button from today on. With a
// therapist filter on the calendar, only that therapist's slots show.
function DayDialog({ day, items, therapistId = "", onClose, onOpenBooking }) {
  const { today, refresh } = useOutletContext();
  const titleId = useId();
  const closeRef = useDialog(onClose);
  const [bookingAt, setBookingAt] = useState(null);
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const availability = useDayAvailability(day, version);

  const canBook = day >= today;
  const active = items.filter((item) => item.status !== "cancelled");
  const sorted = [...items].sort((a, b) => hhmm(a.scheduled_time).localeCompare(hhmm(b.scheduled_time)));
  const groups = availability.data
    ? therapistId
      ? availability.data.therapists.filter((group) => group.therapist_id === therapistId)
      : [...availability.data.therapists, availability.data.unassigned]
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[789px] flex-col overflow-hidden rounded-t-[4px] bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)] sm:rounded-[4px]"
      >
        <header className="flex items-start gap-[14px] px-6 py-5">
          <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[4px] bg-[#faf4eb] text-(--primary-color)">
            <CalendarDays className="size-6" strokeWidth={1.5} />
          </span>
          <div className="min-w-0 flex-1 leading-[1.4]">
            <h2 id={titleId} className="text-[14px] font-semibold text-black">{formatDay(day)}</h2>
            <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">
              {active.length} appointment(s){canBook ? " · pick a free slot to book" : ""}
              {availability.data ? ` · ${availability.data.duration_minutes}-min sessions` : ""}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb] hover:text-black">
            <X className="size-5" strokeWidth={2} />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-6 py-5">
          {notice && <p role="status" className="bg-[#eefeec] px-3 py-2 text-[12px] font-medium text-[#0f9959]">{notice}</p>}
          {bookingAt ? (
            <BookPicker
              day={day}
              time={bookingAt.time}
              therapist={bookingAt.group}
              onBack={() => setBookingAt(null)}
              onBooked={(consultation) => {
                setNotice(
                  `${consultation.full_name} is booked for ${formatClock(bookingAt.time)}${bookingAt.group.therapist_id ? ` with ${bookingAt.group.name}` : ""}.`,
                );
                setBookingAt(null);
                setVersion((value) => value + 1);
                refresh();
              }}
            />
          ) : (
            <>
              {sorted.length > 0 && (
                <div className="flex flex-col gap-2">
                  <h3 className="text-[12px] font-semibold text-[#48505e]">Appointments</h3>
                  {sorted.map((item) => (
                    <button key={item.id} type="button" onClick={() => onOpenBooking(item.id)} className={`${rowCls} cursor-pointer text-left hover:border-[#d6b176]`}>
                      <span className="w-16 shrink-0 text-[12px] font-medium text-[#575f71]">{formatClock(item.scheduled_time)}</span>
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <Avatar name={item.full_name} />
                        <span className="min-w-0 flex-1 leading-[1.4]">
                          <span className="block truncate text-[12px] font-semibold text-black">{item.full_name}</span>
                          <span className="block truncate text-[11px] font-medium text-[#667085]">
                            {item.service_name}
                            {item.therapist_name ? ` · ${item.therapist_name}` : ""}
                          </span>
                        </span>
                      </span>
                      <Tag {...statusTag(item.status)} />
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-2">
                <h3 className="text-[12px] font-semibold text-[#48505e]">{canBook ? "Free slots" : "Slots"}</h3>
                {availability.error ? (
                  <p role="alert" className="bg-[#fae9e9] px-3 py-2 text-[12px] font-medium text-[#cf251f]">{availability.error}</p>
                ) : !availability.data ? (
                  <p className="py-6 text-center text-[12px] font-medium text-[#828a9b]">Loading free slots…</p>
                ) : groups.length === 0 ? (
                  <p className="py-6 text-center text-[12px] font-medium text-[#828a9b]">This therapist isn't taking bookings.</p>
                ) : (
                  groups.map((group) => (
                    <SlotGroup
                      key={group.therapist_id ?? "unassigned"}
                      group={group}
                      canBook={canBook}
                      onBook={(time, chosen) => {
                        setNotice("");
                        setBookingAt({ time, group: chosen });
                      }}
                    />
                  ))
                )}
              </div>
            </>
          )}
        </div>

        <footer className="flex justify-end border-t-[0.667px] border-[#f0f1f3] bg-[#fcfcfc] px-[22px] py-4">
          <button type="button" onClick={onClose} className="h-10 w-[105px] cursor-pointer rounded-[4px] border-[0.8px] border-[#dadde2] bg-white text-[14px] font-semibold text-[#3a404c] shadow-[0px_1px_1px_rgba(16,24,40,0.05)] hover:border-[#9fa5b2]">
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}

export default DayDialog;
