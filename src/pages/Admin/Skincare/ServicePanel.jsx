import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { Save, X } from "lucide-react";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { createAdminSkincareService, updateAdminSkincareService } from "../../../api/admin/skincare";
import { PanelMessage, Toggle, cardCls, fieldCls, labelCls, outlineBtn, primaryBtn } from "./ClinicUi";
import { BASE_PATH, SERVICE_COLOURS, formatDuration } from "./data";

const CLOSE_TO = `${BASE_PATH}/services`;
const headCls = "flex min-h-[50px] items-center border-b border-[#f0f1f3] px-4 py-3 text-[12px] font-semibold leading-[1.4] text-black";

function formFrom(service) {
  return {
    name: service?.name ?? "",
    description: service?.description ?? "",
    duration_minutes: service ? String(service.duration_minutes) : "45",
    price_ngn: service ? String(Number(service.price_ngn)) : "",
    sort_order: service ? String(service.sort_order) : "",
    colour: service?.colour ?? "",
    is_active: service?.is_active ?? true,
  };
}

function validate(form) {
  if (!form.name.trim()) return "Give the service a name.";
  const duration = Number(form.duration_minutes);
  if (!Number.isInteger(duration) || duration < 5 || duration > 480) return "Duration must be 5–480 minutes.";
  const price = Number(form.price_ngn);
  if (form.price_ngn === "" || !Number.isFinite(price) || price < 0) return "Enter a price of ₦0 or more.";
  if (form.sort_order !== "" && (!Number.isInteger(Number(form.sort_order)) || Number(form.sort_order) < 0)) return "Display order must be a whole number.";
  return "";
}

function payloadFrom(form) {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    duration_minutes: Number(form.duration_minutes),
    price_ngn: Number(form.price_ngn).toFixed(2),
    is_active: form.is_active,
    sort_order: form.sort_order === "" ? undefined : Number(form.sort_order),
    colour: form.colour || null,
  };
}

// Add or edit a service, at services/new or services/:serviceId over the
// Services tab.
function ServicePanel() {
  const { serviceId } = useParams();
  const isNew = !serviceId;
  const navigate = useNavigate();
  const { services, servicesLoading, refresh } = useOutletContext();
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const closeRef = useRef(null);
  const service = isNew ? null : services.find((item) => item.id === serviceId);

  const [form, setForm] = useState(() => (isNew ? formFrom(null) : null));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });
  // Seed the form once the service arrives (a direct link loads the list first).
  if (!isNew && form === null && service) setForm(formFrom(service));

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

  const save = async () => {
    const problem = validate(form);
    if (problem) {
      setMessage({ text: problem, isError: true });
      return;
    }
    setSaving(true);
    setMessage({ text: "", isError: false });
    try {
      const payload = payloadFrom(form);
      if (isNew) await createAdminSkincareService(payload, accessToken);
      else await updateAdminSkincareService(serviceId, payload, accessToken);
      refresh();
      close();
    } catch (err) {
      setMessage({ text: err.message || "Couldn't save this service.", isError: true });
      setSaving(false);
    }
  };

  const missing = !isNew && !service && !servicesLoading;

  return (
    <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={560}>
      <header className="flex items-start gap-3 px-4 py-5 sm:px-6">
        <div className="min-w-0 flex-1 leading-[1.4]">
          <h2 id={titleId} className="text-[14px] font-semibold text-black">{isNew ? "Add a service" : service ? `Edit ${service.name}` : "Service"}</h2>
          <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">
            {isNew ? "Customers pick from active services when they book." : service ? `${service.bookings_count} booking(s) so far` : ""}
          </p>
        </div>
        <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb] hover:text-black">
          <X className="size-5" strokeWidth={2} />
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-4 pb-5 sm:px-6">
        {!form ? (
          <p role={missing ? "alert" : undefined} className={`py-16 text-center text-[14px] ${missing ? "text-[#cf251f]" : "text-[#828a9b]"}`}>
            {missing ? "This service doesn't exist." : "Loading service…"}
          </p>
        ) : (
          <>
            <PanelMessage message={message} />
            <section className={cardCls}>
              <h3 className={headCls}>Details</h3>
              <div className="flex flex-col gap-4 px-4 py-[18px]">
                <label className={labelCls}>
                  Name
                  <input type="text" value={form.name} onChange={set("name")} maxLength={200} placeholder="e.g. Chemical Peel – Mild" className={fieldCls} />
                </label>
                <label className={labelCls}>
                  Description
                  <textarea value={form.description} onChange={set("description")} maxLength={5000} rows={3} placeholder="What the session includes" className={`${fieldCls} h-auto py-3`} />
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className={labelCls}>
                    Duration (minutes)
                    <input type="number" inputMode="numeric" min={5} max={480} step={5} value={form.duration_minutes} onChange={set("duration_minutes")} className={fieldCls} />
                    <span className="font-medium text-[#828a9b]">{formatDuration(Number(form.duration_minutes) || 0)}</span>
                  </label>
                  <label className={labelCls}>
                    Price (₦)
                    <input type="number" inputMode="decimal" min={0} step="0.01" value={form.price_ngn} onChange={set("price_ngn")} placeholder="0" className={fieldCls} />
                    <span className="font-medium text-[#828a9b]">Charged at checkout</span>
                  </label>
                </div>
              </div>
            </section>

            <section className={cardCls}>
              <h3 className={headCls}>Display</h3>
              <div className="flex flex-col gap-4 px-4 py-[18px]">
                <div className={labelCls}>
                  Calendar colour
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Calendar colour">
                    <button type="button" role="radio" aria-checked={!form.colour} onClick={() => setForm((previous) => ({ ...previous, colour: "" }))} className={`flex h-8 cursor-pointer items-center rounded-[4px] border px-2 text-[12px] font-medium ${!form.colour ? "border-(--primary-color) text-black" : "border-[#dadde2] text-[#667085]"}`}>
                      None
                    </button>
                    {SERVICE_COLOURS.map((colour) => (
                      <button
                        key={colour}
                        type="button"
                        role="radio"
                        aria-checked={form.colour === colour}
                        aria-label={colour}
                        onClick={() => setForm((previous) => ({ ...previous, colour }))}
                        className={`size-8 cursor-pointer rounded-[4px] border-2 ${form.colour === colour ? "border-black" : "border-transparent"}`}
                        style={{ backgroundColor: colour }}
                      />
                    ))}
                  </div>
                </div>
                <label className={labelCls}>
                  Display order
                  <input type="number" inputMode="numeric" min={0} value={form.sort_order} onChange={set("sort_order")} placeholder="Last" className={fieldCls} />
                  <span className="font-medium text-[#828a9b]">Lower shows first. The first active service is the default for bookings without a choice.</span>
                </label>
                <label className="flex items-center gap-3 text-[12px] font-semibold text-[#48505e]">
                  <Toggle checked={form.is_active} onChange={(next) => setForm((previous) => ({ ...previous, is_active: next }))} label="Bookable by customers" />
                  {form.is_active ? "Bookable by customers" : "Hidden from customers"}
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
            <Save className="size-5" strokeWidth={1.5} /> {saving ? "Saving…" : isNew ? "Add service" : "Save changes"}
          </button>
        </footer>
      )}
    </SlideOver>
  );
}

export default ServicePanel;
