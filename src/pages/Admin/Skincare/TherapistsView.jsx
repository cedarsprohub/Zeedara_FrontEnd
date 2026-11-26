import { useState } from "react";
import { Outlet, useNavigate, useOutletContext } from "react-router-dom";
import { Archive, ChevronRight, Plus, RotateCcw } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { deleteAdminSkincareTherapist, updateAdminSkincareTherapist } from "../../../api/admin/skincare";
import { TONES } from "../Customers/detail/statusStyles";
import { Avatar, ConfirmDialog, Tag, Toggle, primaryBtn } from "./ClinicUi";
import { useClinicTherapists } from "./useClinicData";
import { BASE_PATH, formatClock, formatWorkingDays } from "./data";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "inactive", label: "Inactive" },
];

const stateTag = (therapist) =>
  therapist.archived_at
    ? { label: "Archived", ...TONES.grey }
    : therapist.is_active
      ? { label: "Active", ...TONES.green }
      : { label: "Inactive", ...TONES.amber };

// The Therapists tab: who takes appointments, their working days and hours,
// and upcoming bookings. Add/edit opens at therapists/new or
// therapists/:therapistId.
function TherapistsView() {
  const context = useOutletContext();
  const { today, version, refresh } = context;
  const { accessToken } = useAdminAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  const [showArchived, setShowArchived] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [archiving, setArchiving] = useState(null);
  const [message, setMessage] = useState({ text: "", isError: false });
  const therapists = useClinicTherapists(today, showArchived, version);

  const visible = therapists.items.filter((item) =>
    filter === "active" ? item.is_active && !item.archived_at : filter === "inactive" ? !item.is_active || item.archived_at : true,
  );
  const counts = {
    all: therapists.items.length,
    active: therapists.items.filter((item) => item.is_active && !item.archived_at).length,
    inactive: therapists.items.filter((item) => !item.is_active || item.archived_at).length,
  };

  const run = async (therapist, action, success) => {
    setBusyId(therapist.id);
    setMessage({ text: "", isError: false });
    try {
      await action();
      setMessage({ text: success, isError: false });
      refresh();
    } catch (err) {
      setMessage({ text: err.message || "Couldn't update this therapist.", isError: true });
    } finally {
      setBusyId(null);
    }
  };

  const archive = async () => {
    const result = await deleteAdminSkincareTherapist(archiving.id, accessToken);
    setMessage({
      text: result.deleted ? `${archiving.name} was removed.` : `${archiving.name} was archived — their past bookings keep their name.`,
      isError: false,
    });
    setArchiving(null);
    refresh();
  };

  const open = (id) => navigate(`${BASE_PATH}/therapists/${id}`);
  const alert = message.text || therapists.error;
  const alertIsError = message.isError || (!message.text && Boolean(therapists.error));

  return (
    <>
      <div className="-mx-1 flex flex-wrap items-center gap-2 px-1">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {FILTERS.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setFilter(option.key)}
              aria-pressed={filter === option.key}
              className={`flex shrink-0 cursor-pointer items-center gap-[7px] rounded-[2px] border px-3 py-1.5 text-[12px] leading-[1.4] transition-colors ${
                filter === option.key ? "border-(--primary-color) bg-(--primary-color) text-white" : "border-[#f0f1f3] bg-white hover:border-[#dadde2]"
              }`}
            >
              <span className={`font-semibold ${filter === option.key ? "" : "text-[#48505e]"}`}>{option.label}</span>
              <span className={`font-medium ${filter === option.key ? "" : "text-[#667085]"}`}>{counts[option.key]}</span>
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-2 text-[12px] font-semibold text-[#48505e]">
          <Toggle checked={showArchived} onChange={setShowArchived} label="Show archived therapists" />
          Show archived
        </label>
        <button type="button" onClick={() => navigate(`${BASE_PATH}/therapists/new`)} className={primaryBtn}>
          <Plus className="size-5" strokeWidth={1.75} /> Add therapist
        </button>
      </div>

      {alert && (
        <p role={alertIsError ? "alert" : "status"} className={`px-4 py-3 text-[13px] font-medium ${alertIsError ? "bg-[#fae9e9] text-[#cf251f]" : "bg-[#eefeec] text-[#0f9959]"}`}>
          {alert}
        </p>
      )}

      <div className="min-w-0 border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#f0f1f3] bg-[#fcfcfc] text-[12px] font-semibold leading-[1.4] text-[#667085]">
                <th scope="col" className="py-[11px] pr-3 pl-4">Therapist</th>
                <th scope="col" className="px-3 py-[11px]">Working days</th>
                <th scope="col" className="px-3 py-[11px]">Hours</th>
                <th scope="col" className="px-3 py-[11px] text-right">Upcoming</th>
                <th scope="col" className="px-3 py-[11px] text-right">Completed</th>
                <th scope="col" className="px-3 py-[11px]">Status</th>
                <th scope="col" className="px-3 py-[11px]">Taking bookings</th>
                <th scope="col" className="w-[88px]"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {therapists.isLoading && therapists.items.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">Loading therapists…</td></tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center text-[14px] text-[#828a9b]">
                    {therapists.items.length === 0
                      ? "No therapists yet. Without one, bookings use the clinic-wide 9am–5pm slots."
                      : "No therapists match this filter."}
                  </td>
                </tr>
              ) : (
                visible.map((therapist) => {
                  const archived = Boolean(therapist.archived_at);
                  return (
                    <tr key={therapist.id} onClick={() => !archived && open(therapist.id)} className={`border-b border-[#f0f1f3] text-[12px] font-semibold leading-[1.4] text-[#575f71] ${archived ? "opacity-70" : "cursor-pointer hover:bg-[#fcfcfc]"}`}>
                      <td className="py-3 pr-3 pl-4">
                        <div className="flex min-w-[200px] items-center gap-[11px]">
                          <Avatar name={therapist.name} />
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate text-black">{therapist.name}</p>
                            <p className="max-w-[220px] truncate font-medium text-[#828a9b]">{therapist.title || therapist.user_email || "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatWorkingDays(therapist.working_days)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatClock(therapist.work_start)}–{formatClock(therapist.work_end)}</td>
                      <td className="px-3 py-3 text-right text-black">{therapist.upcoming_count}</td>
                      <td className="px-3 py-3 text-right">{therapist.completed_count}</td>
                      <td className="px-3 py-3"><Tag {...stateTag(therapist)} /></td>
                      <td className="px-3 py-3">
                        {!archived && (
                          <Toggle
                            checked={therapist.is_active}
                            disabled={busyId === therapist.id}
                            label={`${therapist.name} taking bookings`}
                            onChange={(next) =>
                              run(therapist, () => updateAdminSkincareTherapist(therapist.id, { is_active: next }, accessToken), `${therapist.name} is ${next ? "taking bookings" : "no longer taking bookings"}.`)
                            }
                          />
                        )}
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {archived ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                run(therapist, () => updateAdminSkincareTherapist(therapist.id, { archived: false, is_active: true }, accessToken), `${therapist.name} was restored.`);
                              }}
                              disabled={busyId === therapist.id}
                              aria-label={`Restore ${therapist.name}`}
                              className="flex size-8 cursor-pointer items-center justify-center rounded text-[#48505e] hover:bg-[#f9fafb] hover:text-black"
                            >
                              <RotateCcw className="size-4" strokeWidth={1.75} />
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setArchiving(therapist);
                                }}
                                aria-label={`Archive ${therapist.name}`}
                                className="flex size-8 cursor-pointer items-center justify-center rounded text-[#cf251f] hover:bg-[#fef3f2]"
                              >
                                <Archive className="size-4" strokeWidth={1.75} />
                              </button>
                              <ChevronRight className="size-4 text-[#9fa5b2]" strokeWidth={2} />
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {archiving && (
        <ConfirmDialog
          title={`Archive ${archiving.name}?`}
          body={
            archiving.upcoming_count > 0
              ? `${archiving.name} has ${archiving.upcoming_count} upcoming appointment(s). They keep their therapist; reassign them from the booking panel if needed. Archived therapists can't be booked.`
              : "They won't be offered for new bookings. A therapist with no bookings at all is removed outright."
          }
          confirmLabel="Archive therapist"
          busyLabel="Archiving…"
          keepLabel="Keep therapist"
          onClose={() => setArchiving(null)}
          onConfirm={archive}
        />
      )}

      <Outlet context={{ ...context, therapists: therapists.items, therapistsLoading: therapists.isLoading }} />
    </>
  );
}

export default TherapistsView;
