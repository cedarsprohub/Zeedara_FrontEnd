import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { ArrowRight, Check, ChevronRight, CircleX, Copy, FileText, ImageOff, Mail, MessageCircle, PencilLine, Save, Send, TriangleAlert, X } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { Pill } from "../../../components/admin/AdminUi";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { getAdminCustomerProfile } from "../../../api/admin/customers";
import { getAdminWigRequest, updateAdminWigRequest } from "../../../api/admin/customWig";
import { useAdminMoney } from "../../../context/AdminMoneyContext.js";
import { useAssignees } from "./hooks";
import { BuildWigQuoteDialog } from "./WigDialogs";
import {
  BUDGETS_LONG,
  CANCELLABLE,
  HAIR_PREFERENCES,
  LIST_ROUTE,
  QUOTABLE,
  SPEC_FIELDS,
  WIG_ADVANCE,
  WIG_STEPS,
  dateTime,
  dayLabel,
  daysLeft,
  quoteSentNotice,
  toInput,
  whatsappLink,
  wigStatusLabel,
  wigStatusPill,
  wigStepOf,
} from "./data";
import {
  Avatar,
  ConfirmDialog,
  ErrorNote,
  MoneyInput,
  cardCls,
  dangerBtn,
  headCls,
  inputCls,
  labelCls,
  outlineBtn,
  primaryBtn,
  softBtn,
} from "./ui";

function Stepper({ status }) {
  const current = wigStepOf(status);
  if (current === null) {
    return (
      <div className={`${cardCls} flex items-center gap-2 px-4 py-4 text-[12px] font-semibold text-[#cf251f]`}>
        <TriangleAlert className="size-4" strokeWidth={2} /> This request was declined and has left the pipeline.
      </div>
    );
  }
  return (
    <ol className={`${cardCls} flex items-center gap-2 overflow-x-auto px-4 py-4 [scrollbar-width:none]`} aria-label="Request progress">
      {WIG_STEPS.map((step, index) => {
        const done = index < current || status === "completed";
        const active = index === current && status !== "completed";
        return (
          <li key={step} className="flex shrink-0 items-center gap-2" aria-current={active ? "step" : undefined}>
            {index > 0 && <span className={`h-px w-6 sm:w-8 ${index <= current ? "bg-(--primary-color)" : "bg-[#dadde2]"}`} />}
            <span className={`flex size-6 items-center justify-center rounded-full text-[11px] font-semibold ${done ? "bg-[#0f9959] text-white" : active ? "bg-(--primary-color) text-white" : "bg-[#f0f1f3] text-[#667085]"}`}>
              {done ? <Check className="size-3.5" strokeWidth={3} /> : index + 1}
            </span>
            <span className={`text-[12px] font-medium ${active ? "font-semibold text-(--primary-color)" : done ? "text-black" : "text-[#667085]"}`}>{step}</span>
          </li>
        );
      })}
    </ol>
  );
}

function KeyValues({ rows, columns = "grid-cols-[minmax(110px,0.8fr)_minmax(0,1fr)]" }) {
  return (
    <dl className={`grid ${columns}`}>
      {rows.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="border-b border-[#eaecf0] py-[10px] text-[12px] font-semibold text-[#667085]">{term}</dt>
          <dd className="min-w-0 break-words border-b border-[#eaecf0] py-[10px] text-[12px] font-medium text-[#3a404c]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// "Hair request — What the customer wants": read-only grid, or inputs while editing.
function HairCard({ request, spec, setSpec, editing, setEditing }) {
  return (
    <section className={cardCls}>
      <h3 className={headCls}>
        Hair request
        <span className="flex items-center gap-3 font-medium text-[#575f71]">
          What the customer wants
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="flex cursor-pointer items-center gap-1 text-(--primary-color) hover:underline">
              <PencilLine className="size-3.5" strokeWidth={2} /> Edit
            </button>
          )}
        </span>
      </h3>
      <div className="px-4 pb-2">
        <p className="border-b border-[#eaecf0] py-[10px] text-[12px] font-semibold text-black">
          {HAIR_PREFERENCES[request.hair_preference] ?? request.hair_preference}
        </p>
        {editing ? (
          <div className="grid gap-3 py-3 sm:grid-cols-2">
            {SPEC_FIELDS.map((field) => (
              <div key={field.key}>
                <label htmlFor={`spec-${field.key}`} className={labelCls}>{field.label}</label>
                <input id={`spec-${field.key}`} value={spec[field.key]} placeholder={field.placeholder} maxLength={field.key === "preferred_length" || field.key === "density" ? 32 : 64} onChange={(event) => setSpec((s) => ({ ...s, [field.key]: event.target.value }))} className={inputCls} />
              </div>
            ))}
          </div>
        ) : (
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 sm:grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)]">
            {SPEC_FIELDS.map((field) => (
              <div key={field.key} className="contents">
                <dt className="border-b border-[#eaecf0] py-[10px] text-[12px] font-medium text-[#667085]">{field.label}</dt>
                <dd className="border-b border-[#eaecf0] py-[10px] text-[12px] font-semibold text-black">{request[field.key] || "—"}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

function ImagesCard({ request }) {
  return (
    <section className={cardCls}>
      <h3 className={headCls}>Images</h3>
      <div className="p-4">
        {request.inspiration_image_url ? (
          <a href={request.inspiration_image_url} target="_blank" rel="noopener noreferrer" className="block w-fit">
            <img src={request.inspiration_image_url} alt={`Inspiration for ${request.request_number}`} className="h-[120px] w-[120px] rounded-[4px] border border-[#f0f1f3] object-cover" />
          </a>
        ) : (
          <p className="flex items-center gap-2 text-[12px] font-medium text-[#828a9b]">
            <ImageOff className="size-4" strokeWidth={1.75} /> The customer didn&rsquo;t upload an inspiration image.
          </p>
        )}
      </div>
    </section>
  );
}

function UpdateCard({ request, form, setForm, staff, busy, onSave, onAdvance, onQuote }) {
  const advance = WIG_ADVANCE[request.status];
  const stageOptions = [request.status, ...request.allowed_transitions.filter((s) => s !== "cancelled")];
  return (
    <section className={cardCls}>
      <h3 className={headCls}>Update this request</h3>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <div>
          <label htmlFor="wig-stage" className={labelCls}>Stage</label>
          <select id="wig-stage" value={form.status} onChange={(event) => setForm((f) => ({ ...f, status: event.target.value }))} className={`${inputCls} cursor-pointer`}>
            {stageOptions.map((status) => (
              <option key={status} value={status}>{wigStatusLabel(status)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="wig-assignee" className={labelCls}>Assigned to</label>
          <select id="wig-assignee" value={form.assigned_to_id} onChange={(event) => setForm((f) => ({ ...f, assigned_to_id: event.target.value }))} className={`${inputCls} cursor-pointer`}>
            <option value="">Unassigned</option>
            {staff.map((person) => (
              <option key={person.id} value={person.id}>{person.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="wig-wanted-by" className={labelCls}>Wanted by</label>
          <input id="wig-wanted-by" type="date" value={form.wanted_by} onChange={(event) => setForm((f) => ({ ...f, wanted_by: event.target.value }))} className={inputCls} />
        </div>
        <div>
          <label htmlFor="wig-min-spend" className={labelCls}>Minimum spend</label>
          <MoneyInput id="wig-min-spend" value={form.minimum_spend_ngn} onChange={(value) => setForm((f) => ({ ...f, minimum_spend_ngn: value }))} />
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="button" onClick={onSave} disabled={busy} className={`${primaryBtn} h-9 text-[12px]`}>
            <Save className="size-4" strokeWidth={1.75} /> Save
          </button>
          {advance && (
            <button type="button" onClick={onAdvance} disabled={busy} className={`${softBtn} h-9 text-[12px]`}>
              <ArrowRight className="size-4" strokeWidth={1.75} /> {advance[1]}
            </button>
          )}
          {QUOTABLE.has(request.status) && (
            <button type="button" onClick={onQuote} disabled={busy} className={`${outlineBtn} ml-auto h-9 text-[12px]`}>
              <FileText className="size-4" strokeWidth={1.75} /> {request.status === "quoted" ? "Revise quote" : "Build a quote"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

// Customer roll-up from the Customers profile endpoint; falls back to what the
// request itself holds if that can't be read.
function useCustomerProfile(customerId) {
  const { accessToken } = useAdminAuth();
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!accessToken || !customerId) return undefined;
    let active = true;
    getAdminCustomerProfile(customerId, accessToken)
      .then((profile) => active && setResult({ id: customerId, profile }))
      .catch(() => active && setResult({ id: customerId, profile: null }));
    return () => {
      active = false;
    };
  }, [customerId, accessToken]);
  return result?.id === customerId ? result.profile : null;
}

function CustomerCard({ request, profile }) {
  const { formatShort: shortMoney } = useAdminMoney();
  const customer = profile?.customer;
  const rows = [
    ["WhatsApp", request.whatsapp_number],
    ["Phone", customer?.phone_number || "—"],
    ["Lifetime orders", customer ? customer.orders : "—"],
    ["Lifetime spend", customer ? shortMoney(customer.lifetime_spend) : "—"],
    ["Custom wig requests", profile ? profile.counts.custom_wigs : "—"],
    ["Currency", profile?.currency ?? "NGN"],
  ];
  const email = request.customer_email;
  return (
    <section className={cardCls}>
      <h3 className={headCls}>
        Customer
        <Link to={`/admin/customers/${request.customer_id}`} className="flex items-center gap-1 font-medium text-[#575f71] hover:text-(--primary-color)">
          Profile <ChevronRight className="size-4" strokeWidth={2} />
        </Link>
      </h3>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-center gap-[11px]">
          <Avatar name={request.full_name} />
          <div className="min-w-0 text-[12px] leading-[1.4]">
            <p className="truncate font-semibold text-black">{request.full_name}</p>
            {email && <p className="truncate font-medium text-[#828a9b]">{email}</p>}
          </div>
        </div>
        <KeyValues rows={rows} />
        <div className="flex gap-2">
          {email && (
            <a href={`mailto:${email}?subject=${encodeURIComponent(`Your Zeedara custom wig request ${request.request_number}`)}`} className={`${outlineBtn} h-9 flex-1 text-[12px] font-medium`}>
              <Mail className="size-4" strokeWidth={1.75} /> Email
            </a>
          )}
          <a href={whatsappLink(request.whatsapp_number)} target="_blank" rel="noopener noreferrer" className={`${outlineBtn} h-9 flex-1 text-[12px] font-medium`}>
            <MessageCircle className="size-4" strokeWidth={1.75} /> WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

function CommercialsCard({ request, onQuote }) {
  const { format: money } = useAdminMoney();
  const draft = !request.quote_amount_ngn && request.quote_breakdown;
  const rows = [
    ["Budget range", BUDGETS_LONG[request.budget_range] ?? request.budget_range],
    ["Minimum spend", request.minimum_spend_ngn ? money(request.minimum_spend_ngn) : "—"],
    ["Our quote", request.quote_amount_ngn ? money(request.quote_amount_ngn) : draft ? `Draft ${money(draft.total_ngn)}` : "Not quoted yet"],
    ["Deposit", request.quote_deposit_ngn ? money(request.quote_deposit_ngn) : "—"],
    ["Quote sent", request.quote_sent_at ? dateTime(request.quote_sent_at) : "—"],
    ["Wanted by", dayLabel(request.wanted_by)],
    ["Lead time", daysLeft(request.wanted_by)],
  ];
  return (
    <section className={cardCls}>
      <h3 className={headCls}>Commercials</h3>
      <div className="flex flex-col gap-4 p-4">
        <KeyValues rows={rows} />
        {QUOTABLE.has(request.status) && (
          <button type="button" onClick={onQuote} className={`${primaryBtn} h-9 text-[12px]`}>
            <Send className="size-4" strokeWidth={1.75} /> {request.status === "quoted" ? "Revise and resend quote" : "Send quote to customer"}
          </button>
        )}
      </div>
    </section>
  );
}

function AddressCard({ profile }) {
  const [copied, setCopied] = useState(false);
  const address = profile?.default_address;
  const lines = address
    ? [address.delivery_address, [address.city, address.state].filter(Boolean).join(", "), address.country, address.phone].filter(Boolean)
    : [];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText([address.recipient_name, ...lines].join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked — nothing to do.
    }
  };
  return (
    <section className={cardCls}>
      <h3 className={headCls}>Default Delivery Address</h3>
      {address ? (
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1 text-[13px] leading-[1.5]">
            <p className="mb-2 font-semibold text-[#48505e]">{address.recipient_name}</p>
            {lines.map((line) => (
              <p key={line} className="break-words font-medium text-[#667085]">{line}</p>
            ))}
          </div>
          <button type="button" onClick={copy} className={`${outlineBtn} h-[34px] w-full text-[12px] font-medium sm:w-[110px]`}>
            {copied ? <Check className="size-4 text-[#0f9959]" strokeWidth={2} /> : <Copy className="size-4" strokeWidth={1.75} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      ) : (
        <p className="p-4 text-[12px] font-medium text-[#828a9b]">No saved delivery address yet.</p>
      )}
    </section>
  );
}

const specFrom = (request) => Object.fromEntries(SPEC_FIELDS.map(({ key }) => [key, request[key] ?? ""]));
const formFrom = (request) => ({
  status: request.status,
  assigned_to_id: request.assigned_to?.id ?? "",
  wanted_by: request.wanted_by ?? "",
  minimum_spend_ngn: toInput(request.minimum_spend_ngn),
});

// Body + footer, keyed by the request's updated_at so the form restarts from
// the saved values after every save.
function PanelBody({ request, staff, onClose, onChanged, onQuoteSent }) {
  const { accessToken } = useAdminAuth();
  const profile = useCustomerProfile(request.customer_id);
  const [form, setForm] = useState(() => formFrom(request));
  const [spec, setSpec] = useState(() => specFrom(request));
  const [editingSpec, setEditingSpec] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(""); // quote | decline
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  // Only what changed goes up, so a save never trips a status check needlessly.
  const changes = () => {
    const saved = formFrom(request);
    const patch = {};
    if (form.status !== saved.status) patch.status = form.status;
    if (form.assigned_to_id !== saved.assigned_to_id) patch.assigned_to_id = form.assigned_to_id || null;
    if (form.wanted_by !== saved.wanted_by) patch.wanted_by = form.wanted_by || null;
    if (form.minimum_spend_ngn !== saved.minimum_spend_ngn) patch.minimum_spend_ngn = form.minimum_spend_ngn || null;
    const savedSpec = specFrom(request);
    SPEC_FIELDS.forEach(({ key }) => {
      if (spec[key].trim() !== savedSpec[key]) patch[key] = spec[key].trim() || null;
    });
    return patch;
  };

  const save = async (extra = {}, message = "Changes saved.") => {
    const patch = { ...changes(), ...extra };
    if (Object.keys(patch).length === 0) return onChanged(null, "Nothing to save.");
    setBusy(true);
    setError("");
    try {
      const updated = await updateAdminWigRequest(request.id, patch, accessToken);
      onChanged(updated, message);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const advance = WIG_ADVANCE[request.status];
  const decline = async () => {
    setDialogBusy(true);
    setDialogError("");
    try {
      const updated = await updateAdminWigRequest(request.id, { status: "cancelled" }, accessToken);
      setDialog("");
      onChanged(updated, `${request.request_number} has been declined.`);
    } catch (err) {
      setDialogError(err.message);
      setDialogBusy(false);
    }
  };

  return (
    <>
      <div className="flex flex-1 flex-col gap-4 px-4 pb-5 sm:px-6">
        <Stepper status={request.status} />
        <ErrorNote message={error} />
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <HairCard request={request} spec={spec} setSpec={setSpec} editing={editingSpec} setEditing={setEditingSpec} />
            <section className={cardCls}>
              <h3 className={headCls}>Customer note</h3>
              <p className="p-4 text-[12px] font-medium whitespace-pre-line text-[#575f71]">{request.notes || "No note from the customer."}</p>
            </section>
            <ImagesCard request={request} />
            <UpdateCard
              request={request}
              form={form}
              setForm={setForm}
              staff={staff}
              busy={busy}
              onSave={() => save()}
              onAdvance={() => save({ status: advance[0] }, `${request.request_number} moved to ${wigStatusLabel(advance[0])}.`)}
              onQuote={() => setDialog("quote")}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <CustomerCard request={request} profile={profile} />
            <CommercialsCard request={request} onQuote={() => setDialog("quote")} />
            <AddressCard profile={profile} />
          </div>
        </div>
      </div>

      <footer className="sticky bottom-0 mt-auto flex flex-wrap items-center justify-end gap-2.5 border-t-[0.667px] border-[#f0f1f3] bg-[#fcfcfc] px-4 py-4 sm:px-[22px]">
        <button type="button" onClick={onClose} className={`${outlineBtn} mr-auto`}>Close</button>
        {CANCELLABLE.has(request.status) && (
          <button type="button" onClick={() => setDialog("decline")} disabled={busy} className={dangerBtn}>
            <CircleX className="size-5" strokeWidth={1.5} /> Decline
          </button>
        )}
        <button type="button" onClick={() => save()} disabled={busy} className={primaryBtn}>
          <Save className="size-5" strokeWidth={1.5} /> {busy ? "Saving…" : "Save changes"}
        </button>
      </footer>

      {dialog === "quote" && (
        <BuildWigQuoteDialog
          request={request}
          onClose={() => setDialog("")}
          onSaved={(updated, sent) => {
            setDialog("");
            if (sent) onQuoteSent(updated);
            else onChanged(updated, `Draft quote saved for ${updated.request_number}.`);
          }}
        />
      )}
      {dialog === "decline" && (
        <ConfirmDialog
          title="Decline this request?"
          body={`${request.request_number} for ${request.full_name} will move to Declined. The customer sees it as cancelled.`}
          confirmLabel="Decline request"
          busy={dialogBusy}
          error={dialogError}
          onClose={() => setDialog("")}
          onConfirm={decline}
        />
      )}
    </>
  );
}

function WigRequestPanel() {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const { reload: reloadList, flash } = useOutletContext() ?? {};
  const { accessToken } = useAdminAuth();
  const staff = useAssignees();
  const titleId = useId();
  const closeRef = useRef(null);
  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    getAdminWigRequest(requestId, accessToken)
      .then((data) => active && setResult({ id: requestId, request: data, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult({ id: requestId, request: null, error: err.status === 404 || err.status === 422 ? "This request doesn't exist." : err.message || "Couldn't load this request." }),
      );
    return () => {
      active = false;
    };
  }, [requestId, accessToken]);

  const onClosed = useCallback(() => navigate(LIST_ROUTE), [navigate]);
  const { isShown, close } = useSlideOver(onClosed);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [close]);

  const request = result?.id === requestId ? result.request : null;
  const loadError = result?.id === requestId ? result.error : "";

  const onChanged = (updated, message) => {
    if (updated) {
      setResult({ id: requestId, request: updated, error: "" });
      reloadList?.();
    }
    setNotice(message);
  };
  const onQuoteSent = (updated) => {
    reloadList?.();
    flash?.(quoteSentNotice(updated));
    close();
  };

  return (
    <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={1040}>
      <header className="flex flex-wrap items-start gap-3 px-4 py-5 sm:px-6">
        <div className="min-w-0 flex-1 leading-[1.4]">
          <h2 id={titleId} className="text-[14px] font-semibold text-black">
            {request ? `${request.request_number} · ${request.full_name}` : loadError ? "Request" : "Loading…"}
          </h2>
          {request && (
            <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">
              Logged {dateTime(request.created_at)}
              {request.wanted_by && ` · wanted by ${dayLabel(request.wanted_by)}`}
            </p>
          )}
        </div>
        {request && <Pill {...wigStatusPill(request.status)} />}
        <button ref={closeRef} type="button" onClick={close} aria-label="Close request" className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb] hover:text-black">
          <X className="size-5" strokeWidth={2} />
        </button>
      </header>

      {notice && (
        <p role="status" className="mx-4 mb-4 bg-[#eefeec] px-4 py-3 text-[13px] font-medium text-[#0f9959] sm:mx-6">{notice}</p>
      )}

      {!request ? (
        <p role={loadError ? "alert" : undefined} className={`py-16 text-center text-[14px] ${loadError ? "text-[#cf251f]" : "text-[#828a9b]"}`}>
          {loadError || "Loading request…"}
        </p>
      ) : (
        <PanelBody
          key={`${request.id}|${request.updated_at}|${request.status}`}
          request={request}
          staff={staff}
          onClose={close}
          onChanged={onChanged}
          onQuoteSent={onQuoteSent}
        />
      )}
    </SlideOver>
  );
}

export default WigRequestPanel;
