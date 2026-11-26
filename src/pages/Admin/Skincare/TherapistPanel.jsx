import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { Save, X } from "lucide-react";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { createAdminSkincareTherapist, updateAdminSkincareTherapist } from "../../../api/admin/skincare";
import { listAdminStaff } from "../../../api/admin/staff";
import { PanelMessage, Toggle, cardCls, fieldCls, labelCls, outlineBtn, primaryBtn } from "./ClinicUi";
import { BASE_PATH, WORKING_DAYS, formatClock, hhmm } from "./data";

const CLOSE_TO = `${BASE_PATH}/therapists`;
const headCls = "flex min-h-[50px] items-center border-b border-[#f0f1f3] px-4 py-3 text-[12px] font-semibold leading-[1.4] text-black";

function formFrom(therapist) {
  return {
    name: therapist?.name ?? "",
    title: therapist?.title ?? "",
    bio: therapist?.bio ?? "",
    user_id: therapist?.user_id ?? "",
    is_active: therapist?.is_active ?? true,
    working_days: therapist?.working_days ?? [0, 1, 2, 3, 4, 5],
    work_start: hhmm(therapist?.work_start) || "09:00",
    work_end: hhmm(therapist?.work_end) || "18:00",
  };
}

function validate(form) {
  if (!form.name.trim()) return "Give the therapist a name.";
  if (form.working_days.length === 0) return "Pick at least one working day.";
  if (!form.work_start || !form.work_end) return "Set working hours.";
  if (form.work_end <= form.work_start) return "Working hours must end after they start.";
  return "";
}

const staffName = (member) => [member.first_name, member.last_name].filter(Boolean).join(" ") || member.email;

// Staff accounts a therapist can be linked to. Reading staff needs its own
// permission; without it the picker just keeps the current link.
function useStaffOptions() {
  const { accessToken } = useAdminAuth();
  const [state, setState] = useState({ items: [], error: "" });
  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    listAdminStaff({ sort: "name", limit: 100 }, accessToken)
      .then((data) => active && setState({ items: data.items ?? [], error: "" }))
      .catch((err) => active && setState({ items: [], error: err.status === 403 ? "You can't view staff accounts." : err.message || "Couldn't load staff." }));
    return () => {
      active = false;
    };
  }, [accessToken]);
  return state;
}

// Add or edit a therapist, at therapists/new or therapists/:therapistId.
function TherapistPanel() {
  const { therapistId } = useParams();
  const isNew = !therapistId;
  const navigate = useNavigate();
  const { therapists, therapistsLoading, refresh } = useOutletContext();
  const { accessToken } = useAdminAuth();
  const staff = useStaffOptions();
  const titleId = useId();
  const closeRef = useRef(null);
  const therapist = isNew ? null : therapists.find((item) => item.id === therapistId);

  const [form, setForm] = useState(() => (isNew ? formFrom(null) : null));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });
  if (!isNew && form === null && therapist) setForm(formFrom(therapist));

  const onClosed = useCallback(() => navigate(CLOSE_TO), [navigate]);
  const { isShown, close } = useSlideOver(onClosed);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close]);

  const set = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  const toggleDay = (day) =>
    setForm((previous) => ({
      ...previous,
      working_days: previous.working_days.includes(day)
        ? previous.working_days.filter((value) => value !== day)
        : [...previous.working_days, day].sort((a, b) => a - b),
    }));

  const save = async () => {
    const problem = validate(form);
    if (problem) {
      setMessage({ text: problem, isError: true });
      return;
    }
    setSaving(true);
    setMessage({ text: "", isError: false });
    const payload = {
      name: form.name.trim(),
      title: form.title.trim() || null,
      bio: form.bio.trim() || null,
      user_id: form.user_id || null,
      is_active: form.is_active,
      working_days: form.working_days,
      work_start: `${form.work_start}:00`,
      work_end: `${form.work_end}:00`,
    };
    try {
      if (isNew) await createAdminSkincareTherapist(payload, accessToken);
      else await updateAdminSkincareTherapist(therapistId, payload, accessToken);
      refresh();
      close();
    } catch (err) {
      setMessage({ text: err.message || "Couldn't save this therapist.", isError: true });
      setSaving(false);
    }
  };

  const missing = !isNew && !therapist && !therapistsLoading;
  // Keep the current link selectable even if the staff list can't load.
  const staffOptions = [...staff.items];
  if (therapist?.user_id && !staffOptions.some((member) => member.id === therapist.user_id)) {
    staffOptions.unshift({ id: therapist.user_id, first_name: therapist.user_name, email: therapist.user_email ?? "" });
  }

  return (
    <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={560}>
      <header className="flex items-start gap-3 px-4 py-5 sm:px-6">
        <div className="min-w-0 flex-1 leading-[1.4]">
          <h2 id={titleId} className="text-[14px] font-semibold text-black">{isNew ? "Add a therapist" : therapist ? `Edit ${therapist.name}` : "Therapist"}</h2>
          <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">
            {therapist
              ? `${therapist.upcoming_count} upcoming · ${therapist.completed_count} completed`
              : "Bookings assigned to a therapist must fit their working days and hours."}
          </p>
        </div>
        <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb] hover:text-black">
          <X className="size-5" strokeWidth={2} />
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-4 pb-5 sm:px-6">
        {!form ? (
          <p role={missing ? "alert" : undefined} className={`py-16 text-center text-[14px] ${missing ? "text-[#cf251f]" : "text-[#828a9b]"}`}>
            {missing ? "This therapist doesn't exist." : "Loading therapist…"}
          </p>
        ) : (
          <>
            <PanelMessage message={message} />
            <section className={cardCls}>
              <h3 className={headCls}>Profile</h3>
              <div className="flex flex-col gap-4 px-4 py-[18px]">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className={labelCls}>
                    Name
                    <input type="text" value={form.name} onChange={set("name")} maxLength={200} className={fieldCls} />
                  </label>
                  <label className={labelCls}>
                    Title
                    <input type="text" value={form.title} onChange={set("title")} maxLength={200} placeholder="e.g. Senior aesthetician" className={fieldCls} />
                  </label>
                </div>
                <label className={labelCls}>
                  Bio
                  <textarea value={form.bio} onChange={set("bio")} maxLength={5000} rows={3} placeholder="Specialisms and experience" className={`${fieldCls} h-auto py-3`} />
                </label>
                <label className={labelCls}>
                  Staff account
                  <select value={form.user_id} onChange={set("user_id")} className={fieldCls}>
                    <option value="">Not linked</option>
                    {staffOptions.map((member) => (
                      <option key={member.id} value={member.id}>{staffName(member)}{member.email ? ` · ${member.email}` : ""}</option>
                    ))}
                  </select>
                  {staff.error && <span className="font-medium text-[#828a9b]">{staff.error}</span>}
                </label>
              </div>
            </section>

            <section className={cardCls}>
              <h3 className={headCls}>Availability</h3>
              <div className="flex flex-col gap-4 px-4 py-[18px]">
                <fieldset className={labelCls}>
                  <legend className="pb-2">Working days</legend>
                  <div className="flex flex-wrap gap-2">
                    {WORKING_DAYS.map(([day, label]) => {
                      const on = form.working_days.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleDay(day)}
                          className={`h-9 w-12 cursor-pointer rounded-[4px] border text-[12px] font-semibold transition-colors ${on ? "border-(--primary-color) bg-(--primary-color) text-white" : "border-[#dadde2] bg-white text-[#48505e] hover:border-[#9fa5b2]"}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className={labelCls}>
                    Starts
                    <input type="time" step={900} value={form.work_start} onChange={set("work_start")} className={fieldCls} />
                  </label>
                  <label className={labelCls}>
                    Ends
                    <input type="time" step={900} value={form.work_end} onChange={set("work_end")} className={fieldCls} />
                  </label>
                </div>
                <p className="text-[12px] font-medium text-[#828a9b]">
                  Hourly slots from {formatClock(`${form.work_start}:00`)}; an appointment must finish by {formatClock(`${form.work_end}:00`)}.
                </p>
                <label className="flex items-center gap-3 text-[12px] font-semibold text-[#48505e]">
                  <Toggle checked={form.is_active} onChange={(next) => setForm((previous) => ({ ...previous, is_active: next }))} label="Taking bookings" />
                  {form.is_active ? "Taking bookings" : "Inactive — not offered for new bookings"}
                </label>
              </div>
            </section>
          </>
        )}
      </div>

      {form && (
        <footer className="sticky bottom-0 mt-auto flex items-center justify-between gap-2.5 border-t-[0.667px] border-[#f0f1f3] bg-[#fcfcfc] px-4 py-4 sm:px-[22px]">
          <button type="button" onClick={close} className={outlineBtn}>Cancel</button>
          <button type="button" onClick={save} disabled={saving} className={primaryBtn}>
            <Save className="size-5" strokeWidth={1.5} /> {saving ? "Saving…" : isNew ? "Add therapist" : "Save changes"}
          </button>
        </footer>
      )}
    </SlideOver>
  );
}

export default TherapistPanel;
