import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { Bell, ChevronRight, CircleX, Mail, MessageCircle, Save, TriangleAlert, X } from "lucide-react";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import {
  getAdminSkincareAvailability,
  getAdminSkincareConsultation,
  sendAdminSkincareReminder,
  updateAdminSkincareConsultation,
} from "../../../api/admin/skincare";
import { Avatar, Tag } from "./ClinicUi";
import {
  AVAILABILITY,
  SKIN_TYPES,
  STATUS_OPTIONS,
  concernLabel,
  formatClock,
  formatDateTime,
  formatDay,
  formatWorkingDays,
  hhmm,
  labelFor,
  paymentTag,
  skinTypeLabel,
  statusTag,
} from "./data";

const cardCls = "min-w-0 rounded-[4px] border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]";
const headCls = "flex min-h-[50px] items-center justify-between gap-3 border-b border-[#f0f1f3] px-4 py-3 text-[12px] font-semibold leading-[1.4] text-black";
const fieldCls =
  "h-[47px] w-full border border-[#dadde2] bg-white px-[17px] text-[14px] font-medium text-black focus:border-(--primary-color) focus:outline-none disabled:cursor-not-allowed disabled:bg-[#fcfcfc] disabled:text-[#9fa5b2]";
const labelCls = "flex min-w-0 flex-1 flex-col gap-2 text-[12px] font-semibold leading-[1.4] text-[#48505e]";
const outlineBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#dadde2] bg-white px-3 text-[14px] font-semibold text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black disabled:cursor-not-allowed disabled:opacity-60";
const primaryBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-(--primary-color) px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";
const smallBtn =
  "flex h-[34px] cursor-pointer items-center justify-center gap-[7px] rounded-[4px] border-[0.8px] border-[#dadde2] bg-white px-3 text-[12px] font-medium text-[#3a404c] shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60";

const whatsappLink = (number) => `https://wa.me/${number.replace(/\D/g, "")}`;

function Row({ label, children, termWidth = "w-[150px] sm:w-[195px]" }) {
  return (
    <div className="flex items-center gap-[14px] border-b border-[#eaecf0] py-[10px] text-[12px] leading-[1.4]">
      <dt className={`shrink-0 font-semibold text-[#667085] ${termWidth}`}>{label}</dt>
      <dd className="min-w-0 flex-1 font-medium break-words text-[#3a404c]">{children}</dd>
    </div>
  );
}

// The editable fields, seeded from the booking. Empty strings mean "not set".
function formFrom(booking) {
  return {
    status: booking.status,
    scheduled_date: booking.scheduled_date ?? "",
    scheduled_time: hhmm(booking.scheduled_time),
    service_id: booking.service_id ?? "",
    therapist_id: booking.therapist_id ?? "",
    follow_up_date: booking.follow_up_date ?? "",
    skin_type: booking.skin_type,
    allergies: booking.allergies ?? "",
    admin_note: booking.admin_note ?? "",
  };
}

// Only what changed goes to the server.
function patchFrom(form, booking) {
  const initial = formFrom(booking);
  const patch = {};
  if (form.status !== initial.status) patch.status = form.status;
  if (form.scheduled_date !== initial.scheduled_date && form.scheduled_date) patch.scheduled_date = form.scheduled_date;
  if (form.scheduled_time !== initial.scheduled_time && form.scheduled_time) patch.scheduled_time = `${form.scheduled_time}:00`;
  if (form.service_id !== initial.service_id && form.service_id) patch.service_id = form.service_id;
  if (form.therapist_id !== initial.therapist_id) patch.therapist_id = form.therapist_id || null;
  if (form.follow_up_date !== initial.follow_up_date) patch.follow_up_date = form.follow_up_date || null;
  if (form.skin_type !== initial.skin_type) patch.skin_type = form.skin_type;
  if (form.allergies.trim() !== initial.allergies) patch.allergies = form.allergies.trim() || null;
  if (form.admin_note !== initial.admin_note) patch.admin_note = form.admin_note;
  return patch;
}

function CancelDialog({ booking, onClose, onConfirm }) {
  const titleId = useId();
  const keepRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => keepRef.current?.focus(), []);
  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message || "Couldn't cancel this booking.");
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/30 sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()} className="w-full max-w-[520px] overflow-hidden rounded-t-[4px] bg-white shadow-[0px_24px_24px_rgba(16,24,40,0.18)] sm:rounded-[4px]">
        <div className="flex items-start gap-3 border-b border-[#f0f1f3] px-[22px] py-7">
          <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[4px] bg-[#fef3f2] text-[#cf251f]">
            <TriangleAlert className="size-[21px]" strokeWidth={2} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p id={titleId} className="text-[14px] font-semibold text-black">Cancel {booking.consultation_number}?</p>
            <p className="text-[12px] font-medium text-[#828a9b]">
              {booking.scheduled_date
                ? `This frees the ${formatClock(booking.scheduled_time)} slot on ${formatDay(booking.scheduled_date)}. `
                : ""}
              The consultation fee isn't refunded automatically — raise a refund separately if one is due.
            </p>
            {error && <p role="alert" className="bg-[#fae9e9] px-3 py-2 text-[12px] font-medium text-[#cf251f]">{error}</p>}
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2.5 bg-[#f0f1f3] px-[22px] py-4 sm:flex-row sm:justify-end">
          <button ref={keepRef} type="button" onClick={onClose} disabled={busy} className={outlineBtn}>Keep booking</button>
          <button type="button" onClick={confirm} disabled={busy} className="flex h-10 cursor-pointer items-center justify-center rounded-[2px] bg-[#cf251f] px-3 text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {busy ? "Cancelling…" : "Cancel booking"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Time options for the chosen date, service and therapist, from the
// availability endpoint (this booking's own slot reads free). Before a date
// is picked: the therapist's (or the clinic's) slot times.
function useSlotOptions({ bookingId, date, serviceId, therapistId, fallback }) {
  const { accessToken } = useAdminAuth();
  const [result, setResult] = useState(null);
  const key = [bookingId, date, serviceId].join("|");
  useEffect(() => {
    if (!accessToken || !date) return undefined;
    let active = true;
    getAdminSkincareAvailability({ date, service_id: serviceId || undefined, exclude_id: bookingId }, accessToken)
      .then((data) => active && setResult({ key, data, error: "" }))
      .catch((err) => active && setResult({ key, data: null, error: err.message || "Couldn't check availability." }));
    return () => {
      active = false;
    };
  }, [accessToken, bookingId, date, serviceId, key]);

  const plain = fallback.map((time) => ({ time, free: true }));
  if (!date) return { slots: plain, note: "" };
  if (result?.key !== key) return { slots: plain, note: "Checking availability…" };
  if (result.error) return { slots: plain, note: result.error };
  const group = therapistId
    ? result.data.therapists.find((item) => item.therapist_id === therapistId)
    : result.data.unassigned;
  if (!group) return { slots: [], note: "This therapist isn't taking bookings." };
  if (!group.working) return { slots: [], note: `${group.name} doesn't work on this day.` };
  const free = group.slots.filter((slot) => slot.free).length;
  return { slots: group.slots, note: `${free} of ${group.slots.length} slot(s) free · ${result.data.duration_minutes}-min session` };
}

function UpdateCard({ booking, form, setForm, overview, disabled, onSave, saving, onRemind, reminding }) {
  const set = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  const statuses = [booking.status, ...booking.allowed_transitions];
  // Active services and therapists, plus whatever this booking already has.
  const services = [...overview.services];
  if (booking.service_id && !services.some((item) => item.id === booking.service_id)) {
    services.unshift({ id: booking.service_id, name: `${booking.service_name} (unavailable)` });
  }
  const therapists = [...overview.therapists];
  if (booking.therapist_id && !therapists.some((item) => item.id === booking.therapist_id)) {
    therapists.unshift({ id: booking.therapist_id, name: `${booking.therapist_name} (inactive)`, slot_times: [] });
  }
  const therapist = therapists.find((item) => item.id === form.therapist_id);
  const fallback = (therapist ? therapist.slot_times : overview.slot_times).map(hhmm);
  const { slots, note } = useSlotOptions({
    bookingId: booking.id,
    date: form.scheduled_date,
    serviceId: form.service_id,
    therapistId: form.therapist_id,
    fallback,
  });
  // The slots, plus the booking's own time if it's off-slot.
  const options = slots.map((slot) => ({ time: hhmm(slot.time), free: slot.free }));
  if (form.scheduled_time && !options.some((option) => option.time === form.scheduled_time)) {
    options.push({ time: form.scheduled_time, free: true });
    options.sort((a, b) => a.time.localeCompare(b.time));
  }
  const canRemind = booking.status === "scheduled" && booking.scheduled_date && booking.scheduled_time;

  return (
    <section className={cardCls}>
      <h3 className={headCls}>Update this request</h3>
      <div className="flex flex-col gap-4 px-4 py-[18px]">
        {disabled && (
          <p className="bg-[#fffaeb] px-3 py-2 text-[12px] font-medium text-[#b54708]">
            This request hasn't been paid for yet, so it can't be scheduled or updated.
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className={labelCls}>
            Status
            <select value={form.status} onChange={set("status")} disabled={disabled || statuses.length === 1} className={fieldCls}>
              {statuses.map((value) => (
                <option key={value} value={value}>{STATUS_OPTIONS[value] ?? value}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Service
            <select value={form.service_id} onChange={set("service_id")} disabled={disabled || services.length === 0} className={fieldCls}>
              {!form.service_id && <option value="">{booking.service_name}</option>}
              {services.map((item) => (
                <option key={item.id} value={item.id}>{item.name}{item.duration_minutes ? ` · ${item.duration_minutes} min` : ""}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className={labelCls}>
            Therapist
            <select value={form.therapist_id} onChange={set("therapist_id")} disabled={disabled} className={fieldCls}>
              <option value="">No therapist (clinic slots)</option>
              {therapists.map((item) => (
                <option key={item.id} value={item.id}>{item.name}{item.working_days ? ` · ${formatWorkingDays(item.working_days)}` : ""}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Date
            <input type="date" value={form.scheduled_date} onChange={set("scheduled_date")} disabled={disabled} className={fieldCls} />
          </label>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className={labelCls}>
            Time
            <select value={form.scheduled_time} onChange={set("scheduled_time")} disabled={disabled} className={fieldCls}>
              <option value="">Select a time</option>
              {options.map((option) => (
                <option key={option.time} value={option.time} disabled={!option.free && option.time !== form.scheduled_time}>
                  {formatClock(option.time)}{option.free ? "" : " · booked"}
                </option>
              ))}
            </select>
            {note && <span className="font-medium text-[#828a9b]">{note}</span>}
          </label>
          <label className={labelCls}>
            Follow-up date
            <input type="date" value={form.follow_up_date} onChange={set("follow_up_date")} disabled={disabled} className={fieldCls} />
          </label>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className={labelCls}>
            Skin type
            <select value={form.skin_type} onChange={set("skin_type")} disabled={disabled} className={fieldCls}>
              {SKIN_TYPES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Allergies
            <input type="text" value={form.allergies} onChange={set("allergies")} disabled={disabled} maxLength={2000} placeholder="None recorded" className={`${fieldCls} placeholder:text-[#9fa5b2]`} />
          </label>
        </div>
        <label className={labelCls}>
          Internal note
          <textarea value={form.admin_note} onChange={set("admin_note")} disabled={disabled} maxLength={2000} rows={3} placeholder="Only staff see this" className={`${fieldCls} h-auto py-3 placeholder:text-[#9fa5b2]`} />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onSave} disabled={disabled || saving} className="flex h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-[4px] bg-(--primary-color) px-3 text-[12px] font-semibold text-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
            <Save className="size-[17px]" strokeWidth={1.75} /> {saving ? "Saving…" : "Save"}
          </button>
          <div className="flex flex-wrap items-center gap-3">
            {booking.reminder_sent_at && (
              <span className="text-[11px] font-medium text-[#828a9b]">Last reminder {formatDateTime(booking.reminder_sent_at)}</span>
            )}
            <button type="button" onClick={onRemind} disabled={!canRemind || reminding} title={canRemind ? undefined : "Schedule the appointment first"} className={smallBtn}>
              <Bell className="size-4" strokeWidth={1.75} /> {reminding ? "Sending…" : "Send a reminder"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

// The booking panel, opened over the Schedule or All bookings tab at
// …/booking/:consultationId or …/bookings/:consultationId. `closeTo` is the
// tab underneath.
function BookingPanel({ closeTo }) {
  const { format: formatAmount } = useAdminMoney();
  const { consultationId } = useParams();
  const navigate = useNavigate();
  const { overview, refresh } = useOutletContext();
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const closeRef = useRef(null);

  // Answer stamped with the id it's for, so switching bookings shows the
  // loading state rather than the previous booking.
  const [result, setResult] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reminding, setReminding] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });
  const booking = result?.id === consultationId ? result.booking : null;

  const show = useCallback(
    (data) => {
      setResult({ id: consultationId, booking: data, error: "" });
      setForm(formFrom(data));
    },
    [consultationId],
  );

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    getAdminSkincareConsultation(consultationId, accessToken)
      .then((data) => active && show(data))
      .catch(
        (err) =>
          active &&
          setResult({
            id: consultationId,
            booking: null,
            error: err.status === 404 || err.status === 422 ? "This booking doesn't exist." : err.message || "Couldn't load this booking.",
          }),
      );
    return () => {
      active = false;
    };
  }, [consultationId, accessToken, show]);

  const onClosed = useCallback(() => navigate(closeTo), [navigate, closeTo]);
  const { isShown, close } = useSlideOver(onClosed);

  useEffect(() => {
    if (confirmCancel) return undefined;
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close, confirmCancel]);

  const flash = (text, isError = false) => setMessage({ text, isError });

  const save = async () => {
    const patch = patchFrom(form, booking);
    if (patch.status === "scheduled" && (!form.scheduled_date || !form.scheduled_time)) {
      flash("Pick a date and time to schedule this consultation.", true);
      return;
    }
    if (Object.keys(patch).length === 0) {
      flash("Nothing to save — no changes made.");
      return;
    }
    setSaving(true);
    flash("");
    try {
      show(await updateAdminSkincareConsultation(booking.id, patch, accessToken));
      flash("Changes saved.");
      refresh();
    } catch (err) {
      flash(err.message || "Couldn't save changes.", true);
    } finally {
      setSaving(false);
    }
  };

  const remind = async () => {
    setReminding(true);
    flash("");
    try {
      show(await sendAdminSkincareReminder(booking.id, accessToken));
      flash(`Reminder sent to ${booking.customer_email}.`);
    } catch (err) {
      flash(err.message || "Couldn't send the reminder.", true);
    } finally {
      setReminding(false);
    }
  };

  const cancelBooking = async () => {
    show(await updateAdminSkincareConsultation(booking.id, { status: "cancelled" }, accessToken));
    setConfirmCancel(false);
    flash("Booking cancelled.");
    refresh();
  };

  const unpaid = booking?.status === "pending_payment";
  const canCancel = booking?.allowed_transitions.includes("cancelled");

  return (
    <>
      <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={992}>
        <header className="flex flex-wrap items-start gap-3 px-4 py-5 sm:px-6">
          <div className="min-w-0 flex-1 leading-[1.4]">
            <h2 id={titleId} className="text-[14px] font-semibold text-black">
              {booking ? `${booking.consultation_number} · ${booking.full_name}` : "Booking"}
            </h2>
            {booking && (
              <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">
                Logged {formatDateTime(booking.created_at)} · prefers{" "}
                {booking.availability.map((value) => labelFor(AVAILABILITY, value).toLowerCase()).join(", ")}
              </p>
            )}
          </div>
          {booking && (
            <div className="flex items-center gap-[14px]">
              <Tag {...paymentTag(booking)} />
              <Tag {...statusTag(booking.status)} />
            </div>
          )}
          <button ref={closeRef} type="button" onClick={close} aria-label="Close booking" className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb] hover:text-black">
            <X className="size-5" strokeWidth={2} />
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-4 px-4 pb-5 sm:px-6">
          {!booking || !form ? (
            <p role={result?.error ? "alert" : undefined} className={`py-16 text-center text-[14px] ${result?.error ? "text-[#cf251f]" : "text-[#828a9b]"}`}>
              {result?.id === consultationId && result.error ? result.error : "Loading booking…"}
            </p>
          ) : (
            <>
              {message.text && (
                <p role={message.isError ? "alert" : "status"} className={`px-4 py-3 text-[13px] font-medium ${message.isError ? "bg-[#fae9e9] text-[#cf251f]" : "bg-[#eefeec] text-[#0f9959]"}`}>
                  {message.text}
                </p>
              )}

              <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_428px]">
                <section className={cardCls}>
                  <h3 className={headCls}>Appointment</h3>
                  <dl className="px-4 pt-1 pb-4">
                    <Row label="Service">{booking.service_name}</Row>
                    <Row label="Therapist">
                      {booking.therapist_name ? `${booking.therapist_name}${booking.therapist_title ? ` · ${booking.therapist_title}` : ""}` : "Unassigned"}
                    </Row>
                    <Row label="Date">{booking.scheduled_date ? formatDay(booking.scheduled_date) : "Not scheduled"}</Row>
                    <Row label="Time">{booking.scheduled_time ? formatClock(booking.scheduled_time) : "—"}</Row>
                    <Row label="Duration">{booking.duration_minutes} minutes</Row>
                    <Row label="Fee">{formatAmount(booking.fee_ngn)}</Row>
                    <Row label="Booked on">{booking.paid_at ? formatDay(booking.paid_at) : "Awaiting payment"}</Row>
                    {booking.follow_up_date && <Row label="Follow-up">{formatDay(booking.follow_up_date)}</Row>}
                    {booking.location && <Row label="Location">{booking.location}</Row>}
                    {booking.meeting_link && (
                      <Row label="Meeting link">
                        <a href={booking.meeting_link} target="_blank" rel="noreferrer" className="text-(--primary-color) hover:underline">{booking.meeting_link}</a>
                      </Row>
                    )}
                  </dl>
                </section>

                <section className={cardCls}>
                  <h3 className={headCls}>
                    Customer
                    <Link to={`/admin/customers/${booking.customer_id}`} className="flex items-center gap-1 font-medium text-[#3a404c] hover:text-(--primary-color)">
                      Profile <ChevronRight className="size-5" strokeWidth={1.5} />
                    </Link>
                  </h3>
                  <div className="flex flex-col gap-[26px] p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={booking.full_name} />
                      <div className="min-w-0 text-[12px] leading-[1.4]">
                        <p className="truncate font-semibold text-black">{booking.full_name}</p>
                        <p className="truncate font-medium text-[#828a9b]">{booking.customer_email || "—"}</p>
                      </div>
                    </div>
                    <dl>
                      <Row label="Phone" termWidth="w-[150px]">{booking.phone_number}</Row>
                      <Row label="Skin type" termWidth="w-[150px]">{skinTypeLabel(booking.skin_type)}</Row>
                      <Row label="Previous visits" termWidth="w-[150px]">{booking.previous_visits}</Row>
                    </dl>
                    <div className="flex gap-2">
                      <a
                        href={booking.customer_email ? `mailto:${booking.customer_email}?subject=${encodeURIComponent(`Your Zeedara skincare consultation ${booking.consultation_number}`)}` : undefined}
                        aria-disabled={!booking.customer_email}
                        className={`${smallBtn} flex-1`}
                      >
                        <Mail className="size-4" strokeWidth={1.75} /> Email
                      </a>
                      <a href={whatsappLink(booking.phone_number)} target="_blank" rel="noreferrer" className={`${smallBtn} flex-1`}>
                        <MessageCircle className="size-4" strokeWidth={1.75} /> WhatsApp
                      </a>
                    </div>
                  </div>
                </section>
              </div>

              <section className={cardCls}>
                <h3 className={headCls}>Skin concerns</h3>
                <div className="flex flex-col gap-3 p-4">
                  <div className="flex flex-wrap gap-3">
                    {booking.concerns.map((value) => (
                      <Tag key={value} label={concernLabel(value)} bg="#fffaeb" border="#fedf89" text="#b54708" />
                    ))}
                  </div>
                  {booking.concern_description && (
                    <p className="text-[12px] font-medium leading-[1.5] whitespace-pre-line text-[#3a404c]">{booking.concern_description}</p>
                  )}
                  {booking.photo_url && (
                    <a href={booking.photo_url} target="_blank" rel="noreferrer" className="w-fit">
                      <img src={booking.photo_url} alt={`Photo shared by ${booking.full_name}`} className="h-32 w-auto rounded-[4px] border border-[#f0f1f3] object-cover" />
                    </a>
                  )}
                </div>
              </section>

              <UpdateCard
                booking={booking}
                form={form}
                setForm={setForm}
                overview={overview}
                disabled={unpaid}
                onSave={save}
                saving={saving}
                onRemind={remind}
                reminding={reminding}
              />
            </>
          )}
        </div>

        {booking && form && (
          <footer className="sticky bottom-0 mt-auto flex flex-wrap items-center justify-between gap-2.5 border-t-[0.667px] border-[#f0f1f3] bg-[#fcfcfc] px-4 py-4 sm:px-[22px]">
            <button type="button" onClick={close} className={outlineBtn}>Close</button>
            <div className="flex flex-wrap items-center gap-2.5">
              {canCancel && (
                <button type="button" onClick={() => setConfirmCancel(true)} className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border-[0.8px] border-[#f3cbc9] bg-[#fae9e9] px-3 text-[14px] font-semibold text-[#cf251f] shadow-[0px_1px_1px_rgba(16,24,40,0.05)] hover:opacity-90">
                  <CircleX className="size-5" strokeWidth={1.5} /> Cancel booking
                </button>
              )}
              <button type="button" onClick={save} disabled={unpaid || saving} className={primaryBtn}>
                <Save className="size-5" strokeWidth={1.5} /> {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </footer>
        )}
      </SlideOver>

      {confirmCancel && booking && (
        <CancelDialog booking={booking} onClose={() => setConfirmCancel(false)} onConfirm={cancelBooking} />
      )}
    </>
  );
}

export default BookingPanel;
