import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { CalendarDays, ChevronRight, CircleCheck, CircleX, Lock, Mail, MessageCircle, Save, X } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { Pill } from "../../../components/admin/AdminUi";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import { addQuoteEnquiryNote, getQuoteEnquiry, updateQuoteEnquiry } from "../../../api/admin/quoteEnquiries";
import { useAssignees } from "./hooks";
import { BuildEnquiryQuoteDialog } from "./EnquiryDialogs";
import {
  QUOTES_ROUTE,
  SETTABLE_ENQUIRY_STATUSES,
  dateTime,
  dayLabel,
  enquirySentNotice,
  enquiryStatusPill,
  enquiryTypeLabel,
  money,
  whatsappLink,
} from "./data";
import { ConfirmDialog, cardCls, dangerBtn, headCls, inputCls, labelCls, outlineBtn, primaryBtn, softBtn } from "./ui";

const CHECKLIST = [
  ["availability", "Check availability of products"],
  ["pricing", "Confirm product mix and unit pricing"],
  ["delivery_date", "Validate the preferred delivery date"],
];

function Field({ label, children, hint }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] font-medium text-[#667085]">{label}</p>
      <div className="pt-1 text-[13px] font-semibold break-words text-black">{children}</div>
      {hint && <p className="pt-1 text-[11px] font-medium text-[#828a9b]">{hint}</p>}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className={cardCls}>
      <h3 className={headCls}>{title}</h3>
      <div className="flex flex-col gap-4 p-4">{children}</div>
    </section>
  );
}

function QuoteSummary({ enquiry }) {
  const q = enquiry.quote;
  if (!q) return null;
  const fmt = (v) => money(v, enquiry.currency);
  const rows = [
    [`Gross (${q.quantity} × ${fmt(q.unit_price)})`, fmt(q.gross)],
    [`Volume discount (${Number(q.volume_discount_pct)}%)`, `−${fmt(q.discount)}`],
    ["Freight & handling", fmt(q.freight)],
    ["VAT 7.5%", fmt(q.vat)],
    ["Quote total", fmt(q.total)],
    ["Effective per unit", fmt(q.per_unit)],
    ["Terms", q.terms],
    ["Valid for", `${q.validity_days} days`],
  ];
  return (
    <Section title={enquiry.quote_sent_at ? `Quote sent ${dateTime(enquiry.quote_sent_at)}` : "Draft quote"}>
      <dl className="flex flex-col">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-[#f0f1f3] py-2 text-[12px] last:border-0">
            <dt className="font-medium text-[#48505e]">{label}</dt>
            <dd className="text-right font-semibold text-black">{value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

const formFrom = (e) => ({
  status: e.status,
  assigned_to_id: e.assigned_to?.id ?? "",
  next_follow_up_on: e.next_follow_up_on ?? "",
  next_follow_up_note: e.next_follow_up_note ?? "",
  checklist: { ...e.checklist },
});

function PanelBody({ enquiry, staff, onClose, onChanged, onSent }) {
  const { accessToken } = useAdminAuth();
  const [form, setForm] = useState(() => formFrom(enquiry));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(""); // quote | lose
  const closed = ["won", "lost"].includes(enquiry.status);
  const statusOptions = enquiry.status === "quote_sent" ? ["quote_sent", ...SETTABLE_ENQUIRY_STATUSES] : SETTABLE_ENQUIRY_STATUSES;

  const run = async (kind, action, message) => {
    setBusy(kind);
    setError("");
    try {
      onChanged(await action(), message);
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };

  const changes = () => {
    const saved = formFrom(enquiry);
    const patch = {};
    if (form.status !== saved.status) patch.status = form.status;
    if (form.assigned_to_id !== saved.assigned_to_id) patch.assigned_to_id = form.assigned_to_id || null;
    if (form.next_follow_up_on !== saved.next_follow_up_on) patch.next_follow_up_on = form.next_follow_up_on || null;
    if (form.next_follow_up_note.trim() !== saved.next_follow_up_note) patch.next_follow_up_note = form.next_follow_up_note.trim() || null;
    if (CHECKLIST.some(([key]) => form.checklist[key] !== saved.checklist[key])) patch.checklist = form.checklist;
    return patch;
  };

  const save = (extra = {}, message = "Changes saved.") => {
    const patch = { ...changes(), ...extra };
    if (Object.keys(patch).length === 0) return onChanged(null, "Nothing to save.");
    return run("save", () => updateQuoteEnquiry(enquiry.id, patch, accessToken), message);
  };

  const saveNote = () => {
    if (!note.trim()) return setError("Write a note first.");
    return run("note", () => addQuoteEnquiryNote(enquiry.id, note.trim(), accessToken), "Note saved.");
  };

  const quantity =
    enquiry.quantity_min !== null || enquiry.quantity_max !== null
      ? `${[enquiry.quantity_min, enquiry.quantity_max].filter((v) => v !== null).join("–")} units`
      : "—";
  const fmt = (v) => money(v, enquiry.currency);

  return (
    <>
      <div className="flex flex-1 flex-col gap-4 px-4 pb-5 sm:px-6">
        {error && <p role="alert" className="bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">{error}</p>}
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <Section title="Contact Details">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name">{enquiry.contact_name}</Field>
                <Field label="Email address">{enquiry.email}</Field>
                <Field label="Phone number">{enquiry.phone || "—"}</Field>
                <Field label="Company">{enquiry.company || "Individual"}</Field>
                <Field label="Contact consent">
                  {enquiry.contact_consent ? (
                    <span className="flex items-center gap-1.5 text-[#0f9959]"><CircleCheck className="size-4" strokeWidth={2} /> Granted to Zeedara</span>
                  ) : (
                    <span className="text-[#828a9b]">Not recorded</span>
                  )}
                </Field>
                <Field label="Linked account">
                  {enquiry.customer_id ? (
                    <Link to={`/admin/customers/${enquiry.customer_id}`} className="text-(--primary-color) hover:underline">View customer</Link>
                  ) : (
                    <span className="text-[#828a9b]">No account</span>
                  )}
                </Field>
              </div>
            </Section>

            <Section title="Products & packaging">
              <Field label="Enquiry type">{enquiryTypeLabel(enquiry.enquiry_type)}</Field>
              {enquiry.product_categories.length > 0 && (
                <Field label="Product categories">
                  <div className="flex flex-wrap gap-2">
                    {enquiry.product_categories.map((c) => (
                      <span key={c} className="rounded-[2px] bg-[#f0f1f3] px-2 py-1 text-[12px] font-semibold text-[#48505e]">{c}</span>
                    ))}
                  </div>
                </Field>
              )}
              <Field label="Products of interest">
                {enquiry.products_of_interest.length ? (
                  <ul className="flex flex-col gap-2">
                    {enquiry.products_of_interest.map((p) => (
                      <li key={p} className="border-l-2 border-(--primary-color) pl-3">{p}</li>
                    ))}
                  </ul>
                ) : (
                  "—"
                )}
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Quantity range" hint="Total requested range · min–max">{quantity}</Field>
                <Field label="Packaging preference">{enquiry.packaging_preference || "—"}</Field>
                <Field label="Order frequency">{enquiry.order_frequency || "—"}</Field>
              </div>
            </Section>

            <Section title="Budget & delivery">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Stated budget" hint="Guidance only · not confirmed pricing">{enquiry.budget_amount ? fmt(enquiry.budget_amount) : "—"}</Field>
                <Field label="Delivery preference">{enquiry.delivery_preference || "—"}</Field>
                <Field label="Desired delivery date" hint="Customer's preferred date · subject to confirmation">{dayLabel(enquiry.needed_by)}</Field>
                <Field label="Currency">{enquiry.currency}</Field>
              </div>
            </Section>

            <Section title="Customer message">
              <p className="text-[12px] font-medium whitespace-pre-line text-[#575f71]">{enquiry.message}</p>
            </Section>

            <QuoteSummary enquiry={enquiry} />
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <section className={cardCls}>
              <h3 className={headCls}>
                Customer
                {enquiry.customer_id && (
                  <Link to={`/admin/customers/${enquiry.customer_id}`} className="flex items-center gap-1 font-medium text-[#575f71] hover:text-(--primary-color)">
                    Profile <ChevronRight className="size-4" strokeWidth={2} />
                  </Link>
                )}
              </h3>
              <div className="flex flex-col gap-4 p-4">
                <div>
                  <label htmlFor="enquiry-status" className={labelCls}>Quote status</label>
                  <select id="enquiry-status" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className={`${inputCls} cursor-pointer`}>
                    {statusOptions.map((s) => (
                      <option key={s} value={s}>{enquiryStatusPill(s).label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="enquiry-assignee" className={labelCls}>Assigned to</label>
                  <select id="enquiry-assignee" value={form.assigned_to_id} onChange={(e) => setForm((f) => ({ ...f, assigned_to_id: e.target.value }))} className={`${inputCls} cursor-pointer`}>
                    <option value="">Unassigned</option>
                    {staff.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-3 border-t border-[#f0f1f3] pt-4 sm:grid-cols-[150px_minmax(0,1fr)]">
                  <div>
                    <label htmlFor="enquiry-follow-date" className={`${labelCls} flex items-center gap-1`}><CalendarDays className="size-3.5" strokeWidth={2} /> Next follow-up</label>
                    <input id="enquiry-follow-date" type="date" value={form.next_follow_up_on} onChange={(e) => setForm((f) => ({ ...f, next_follow_up_on: e.target.value }))} className={inputCls} />
                  </div>
                  <div>
                    <label htmlFor="enquiry-follow-note" className={labelCls}>Follow-up task</label>
                    <input id="enquiry-follow-note" value={form.next_follow_up_note} maxLength={200} placeholder="Confirm availability" onChange={(e) => setForm((f) => ({ ...f, next_follow_up_note: e.target.value }))} className={inputCls} />
                  </div>
                </div>
                <div className="flex gap-2">
                  <a href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Your Zeedara enquiry ${enquiry.enquiry_number}`)}`} className={`${outlineBtn} h-9 flex-1 text-[12px] font-medium`}>
                    <Mail className="size-4" strokeWidth={1.75} /> Email
                  </a>
                  {enquiry.phone && (
                    <a href={whatsappLink(enquiry.phone)} target="_blank" rel="noopener noreferrer" className={`${outlineBtn} h-9 flex-1 text-[12px] font-medium`}>
                      <MessageCircle className="size-4" strokeWidth={1.75} /> WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-[4px] border border-[#f5e8d3] bg-[#fbf6ee] p-4">
              <h3 className="flex items-center gap-2 text-[14px] font-semibold text-black"><Lock className="size-4 text-(--primary-color)" strokeWidth={2} /> Internal admin notes</h3>
              <p className="pt-1 text-[12px] font-medium text-[#667085]">For staff observations and follow-up. These notes are not visible to the customer.</p>
              <label htmlFor="enquiry-note" className={`${labelCls} pt-4`}>Add a note</label>
              <textarea id="enquiry-note" rows={4} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Record product availability, questions or next steps…" className="w-full resize-y border border-[#dadde2] bg-white px-[13px] py-3 text-[13px] font-medium text-black placeholder:text-[#9fa5b2] focus:border-(--primary-color) focus:outline-none" />
              <div className="flex justify-end pt-3">
                <button type="button" onClick={saveNote} disabled={Boolean(busy)} className={`${primaryBtn} h-9 text-[12px]`}>{busy === "note" ? "Saving…" : "Save note"}</button>
              </div>
              {enquiry.notes.length > 0 && (
                <ul className="mt-4 flex flex-col gap-4 border-t border-[#f5e8d3] pt-4">
                  {enquiry.notes.map((n) => (
                    <li key={n.id} className="text-[12px]">
                      <p className="font-semibold text-black">{n.author?.name ?? "Former staff"}</p>
                      <p className="font-medium text-[#828a9b]">{dateTime(n.created_at)}</p>
                      <p className="pt-1 text-[13px] font-medium whitespace-pre-line text-[#48505e]">{n.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={cardCls}>
              <div className="p-4">
                <h3 className="text-[14px] font-semibold text-black">Before sending a quote</h3>
                <ul className="flex flex-col gap-2 pt-3">
                  {CHECKLIST.map(([key, label]) => (
                    <li key={key}>
                      <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-[#48505e]">
                        <input type="checkbox" checked={form.checklist[key]} onChange={(e) => setForm((f) => ({ ...f, checklist: { ...f.checklist, [key]: e.target.checked } }))} className="size-4 accent-(--primary-color)" />
                        {label}
                      </label>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 border-t border-[#f0f1f3] pt-3 text-[12px] font-medium text-[#828a9b]">Build a quote after reviewing the request.</p>
              </div>
            </section>
          </div>
        </div>
      </div>

      <footer className="sticky bottom-0 mt-auto flex flex-wrap items-center justify-end gap-2.5 border-t-[0.667px] border-[#f0f1f3] bg-[#fcfcfc] px-4 py-4 sm:px-[22px]">
        <button type="button" onClick={onClose} className={`${outlineBtn} mr-auto`}>Close</button>
        {!closed && (
          <>
            <button type="button" onClick={() => setDialog("lose")} disabled={Boolean(busy)} className={dangerBtn}>
              <CircleX className="size-5" strokeWidth={1.5} /> Decline
            </button>
            <button type="button" onClick={() => setDialog("quote")} disabled={Boolean(busy)} className={softBtn}>
              {enquiry.quote ? "Edit quote" : "Build quote"}
            </button>
          </>
        )}
        <button type="button" onClick={() => save()} disabled={Boolean(busy)} className={primaryBtn}>
          <Save className="size-5" strokeWidth={1.5} /> {busy === "save" ? "Saving…" : "Save changes"}
        </button>
      </footer>

      {dialog === "quote" && (
        <BuildEnquiryQuoteDialog
          enquiry={enquiry}
          onClose={() => setDialog("")}
          onSaved={(updated, sent) => {
            setDialog("");
            if (sent) onSent(updated);
            else onChanged(updated, "Draft quote saved.");
          }}
        />
      )}
      {dialog === "lose" && (
        <ConfirmDialog
          title="Mark this enquiry as lost?"
          body={`${enquiry.enquiry_number} from ${enquiry.company || enquiry.contact_name} will move to Lost. You can reopen it later.`}
          confirmLabel="Mark as lost"
          busy={busy === "save"}
          error={error}
          onClose={() => setDialog("")}
          onConfirm={() => {
            setDialog("");
            save({ status: "lost" }, `${enquiry.enquiry_number} marked as lost.`);
          }}
        />
      )}
    </>
  );
}

function EnquiryPanel() {
  const { enquiryId } = useParams();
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
    getQuoteEnquiry(enquiryId, accessToken)
      .then((data) => active && setResult({ id: enquiryId, enquiry: data, error: "" }))
      .catch(
        (err) =>
          active &&
          setResult({ id: enquiryId, enquiry: null, error: err.status === 404 || err.status === 422 ? "This enquiry doesn't exist." : err.message || "Couldn't load this enquiry." }),
      );
    return () => {
      active = false;
    };
  }, [enquiryId, accessToken]);

  const onClosed = useCallback(() => navigate(QUOTES_ROUTE), [navigate]);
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

  const enquiry = result?.id === enquiryId ? result.enquiry : null;
  const loadError = result?.id === enquiryId ? result.error : "";

  const onChanged = (updated, message) => {
    if (updated) {
      setResult({ id: enquiryId, enquiry: updated, error: "" });
      reloadList?.();
    }
    setNotice(message);
  };

  return (
    <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={1040}>
      <header className="flex flex-wrap items-start gap-3 px-4 py-5 sm:px-6">
        <div className="min-w-0 flex-1 leading-[1.4]">
          <h2 id={titleId} className="flex flex-wrap items-center gap-2 text-[20px] font-bold text-black">
            {enquiry ? `Quote request #${enquiry.enquiry_number}` : loadError ? "Quote request" : "Loading…"}
            {enquiry && <Pill {...enquiryStatusPill(enquiry.status)} />}
          </h2>
          {enquiry && (
            <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">
              {enquiryTypeLabel(enquiry.enquiry_type)} · {enquiry.company || enquiry.contact_name} · Logged {dateTime(enquiry.created_at)}
            </p>
          )}
        </div>
        <button ref={closeRef} type="button" onClick={close} aria-label="Close enquiry" className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb] hover:text-black">
          <X className="size-5" strokeWidth={2} />
        </button>
      </header>

      {notice && <p role="status" className="mx-4 mb-4 bg-[#eefeec] px-4 py-3 text-[13px] font-medium text-[#0f9959] sm:mx-6">{notice}</p>}

      {!enquiry ? (
        <p role={loadError ? "alert" : undefined} className={`py-16 text-center text-[14px] ${loadError ? "text-[#cf251f]" : "text-[#828a9b]"}`}>{loadError || "Loading enquiry…"}</p>
      ) : (
        <PanelBody
          key={`${enquiry.id}|${enquiry.updated_at}|${enquiry.notes.length}`}
          enquiry={enquiry}
          staff={staff}
          onClose={close}
          onChanged={onChanged}
          onSent={(updated) => {
            reloadList?.();
            flash?.(enquirySentNotice(updated));
            close();
          }}
        />
      )}
    </SlideOver>
  );
}

export default EnquiryPanel;
