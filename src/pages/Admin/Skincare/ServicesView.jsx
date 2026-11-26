import { useState } from "react";
import { Outlet, useNavigate, useOutletContext } from "react-router-dom";
import { Archive, Clock, Pencil, Plus, RotateCcw } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { deleteAdminSkincareService, updateAdminSkincareService } from "../../../api/admin/skincare";
import { ConfirmDialog, Tag, Toggle, cardCls, outlineBtn, primaryBtn } from "./ClinicUi";
import { useClinicServices } from "./useClinicData";
import { BASE_PATH, formatDuration } from "./data";
import { TONES } from "../Customers/detail/statusStyles";

const smallBtn =
  "flex h-[34px] cursor-pointer items-center justify-center gap-[7px] rounded-[4px] border-[0.8px] border-[#dadde2] bg-white px-3 text-[12px] font-medium text-[#3a404c] shadow-[0px_1px_1px_rgba(16,24,40,0.05)] transition-colors hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60";

function ServiceCard({ service, busy, onToggle, onEdit, onArchive, onRestore }) {
  const { format: formatAmount } = useAdminMoney();
  const archived = Boolean(service.archived_at);
  const state = archived
    ? { label: "Archived", ...TONES.grey }
    : service.is_active
      ? { label: "Active", ...TONES.green }
      : { label: "Hidden", ...TONES.amber };
  return (
    <li className={`${cardCls} flex flex-col overflow-hidden ${archived ? "opacity-70" : ""}`}>
      <span className="h-1 w-full" style={{ backgroundColor: service.colour || "#dadde2" }} aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-3 px-4 py-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 leading-[1.4]">
            <h3 className="truncate text-[14px] font-semibold text-black">{service.name}</h3>
            <p className="line-clamp-2 min-h-[34px] text-[12px] font-medium text-[#828a9b]">{service.description || "No description"}</p>
          </div>
          <Tag {...state} />
        </div>
        <dl className="grid grid-cols-3 gap-2 border-y border-[#f0f1f3] py-3 text-[12px] leading-[1.4]">
          <div>
            <dt className="font-medium text-[#828a9b]">Duration</dt>
            <dd className="flex items-center gap-1 font-semibold text-black"><Clock className="size-3.5" strokeWidth={2} />{formatDuration(service.duration_minutes)}</dd>
          </div>
          <div>
            <dt className="font-medium text-[#828a9b]">Price</dt>
            <dd className="font-semibold text-black">{formatAmount(service.price_ngn)}</dd>
          </div>
          <div>
            <dt className="font-medium text-[#828a9b]">Bookings</dt>
            <dd className="font-semibold text-black">{service.bookings_count.toLocaleString("en-NG")}</dd>
          </div>
        </dl>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          {archived ? (
            <span className="text-[12px] font-medium text-[#828a9b]">Not bookable</span>
          ) : (
            <label className="flex items-center gap-2 text-[12px] font-semibold text-[#48505e]">
              <Toggle checked={service.is_active} onChange={onToggle} disabled={busy} label={`${service.name} bookable`} />
              {service.is_active ? "Bookable" : "Hidden from customers"}
            </label>
          )}
          <div className="flex items-center gap-2">
            {archived ? (
              <button type="button" onClick={onRestore} disabled={busy} className={smallBtn}>
                <RotateCcw className="size-4" strokeWidth={1.75} /> Restore
              </button>
            ) : (
              <>
                <button type="button" onClick={onEdit} className={smallBtn}>
                  <Pencil className="size-4" strokeWidth={1.75} /> Edit
                </button>
                <button type="button" onClick={onArchive} disabled={busy} aria-label={`Archive ${service.name}`} className={`${smallBtn} text-[#cf251f]`}>
                  <Archive className="size-4" strokeWidth={1.75} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

// The Services tab: every bookable clinic service as a card (duration,
// price, bookings, bookable toggle), with add/edit in a side panel at
// services/new and services/:serviceId.
function ServicesView() {
  const context = useOutletContext();
  const { version, refresh } = context;
  const { accessToken } = useAdminAuth();
  const navigate = useNavigate();
  const [showArchived, setShowArchived] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [archiving, setArchiving] = useState(null);
  const [message, setMessage] = useState({ text: "", isError: false });
  const services = useClinicServices(showArchived, version);

  const run = async (service, action, success) => {
    setBusyId(service.id);
    setMessage({ text: "", isError: false });
    try {
      await action();
      setMessage({ text: success, isError: false });
      refresh();
    } catch (err) {
      setMessage({ text: err.message || "Couldn't update this service.", isError: true });
    } finally {
      setBusyId(null);
    }
  };

  const archive = async () => {
    const result = await deleteAdminSkincareService(archiving.id, accessToken);
    setMessage({
      text: result.deleted ? `${archiving.name} was deleted.` : `${archiving.name} was archived — past bookings keep it.`,
      isError: false,
    });
    setArchiving(null);
    refresh();
  };

  return (
    <>
      <section className="min-w-0 rounded-[4px] border border-[#eaecf0] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#eaecf0] px-[18px] py-4">
          <div className="min-w-0 flex-1 leading-[1.4]">
            <h2 className="text-[16px] font-semibold text-[#48505e]">Services</h2>
            <p className="text-[12px] font-medium text-[#667085]">
              What customers can book. The price is what checkout charges; the duration is how long a therapist is held.
            </p>
          </div>
          <label className="flex items-center gap-2 text-[12px] font-semibold text-[#48505e]">
            <Toggle checked={showArchived} onChange={setShowArchived} label="Show archived services" />
            Show archived
          </label>
          <button type="button" onClick={() => navigate(`${BASE_PATH}/services/new`)} className={primaryBtn}>
            <Plus className="size-5" strokeWidth={1.75} /> Add service
          </button>
        </div>

        <div className="flex flex-col gap-4 p-4">
          {(message.text || services.error) && (
            <p role={message.isError || services.error ? "alert" : "status"} className={`px-4 py-3 text-[13px] font-medium ${message.isError || (!message.text && services.error) ? "bg-[#fae9e9] text-[#cf251f]" : "bg-[#eefeec] text-[#0f9959]"}`}>
              {message.text || services.error}
            </p>
          )}
          {services.isLoading && services.items.length === 0 ? (
            <p className="py-16 text-center text-[14px] text-[#828a9b]">Loading services…</p>
          ) : services.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-[14px] text-[#828a9b]">No services yet. Add one so customers can book.</p>
              <button type="button" onClick={() => navigate(`${BASE_PATH}/services/new`)} className={outlineBtn}>
                <Plus className="size-5" strokeWidth={1.75} /> Add service
              </button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy={services.isLoading}>
              {services.items.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  busy={busyId === service.id}
                  onToggle={(next) =>
                    run(service, () => updateAdminSkincareService(service.id, { is_active: next }, accessToken), `${service.name} is ${next ? "bookable" : "hidden from customers"}.`)
                  }
                  onRestore={() =>
                    run(service, () => updateAdminSkincareService(service.id, { archived: false, is_active: true }, accessToken), `${service.name} was restored.`)
                  }
                  onEdit={() => navigate(`${BASE_PATH}/services/${service.id}`)}
                  onArchive={() => setArchiving(service)}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      {archiving && (
        <ConfirmDialog
          title={`Archive ${archiving.name}?`}
          body={
            archiving.bookings_count > 0
              ? `${archiving.bookings_count} booking(s) use this service, so it's archived rather than deleted: customers can't book it any more, and past bookings keep their service and fee.`
              : "Customers won't be able to book it any more. A service no booking has used is deleted outright."
          }
          confirmLabel="Archive service"
          busyLabel="Archiving…"
          keepLabel="Keep service"
          onClose={() => setArchiving(null)}
          onConfirm={archive}
        />
      )}

      <Outlet context={{ ...context, services: services.items, servicesLoading: services.isLoading }} />
    </>
  );
}

export default ServicesView;
