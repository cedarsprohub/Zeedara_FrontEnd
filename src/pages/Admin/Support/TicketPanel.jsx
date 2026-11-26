import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronRight, Lock, Mail, MessageCircle, Send, X } from "lucide-react";
import { useAdminAuth } from "../../../context/AdminAuthContext.js";
import { Pill } from "../../../components/admin/AdminUi";
import Dropdown, { DropdownItem } from "../../../components/admin/Dropdown";
import { SlideOver } from "../../../components/admin/SlideOver";
import { useSlideOver } from "../../../components/admin/useSlideOver";
import {
  addTicketMessage,
  getAdminTicket,
  listSupportAssignees,
  updateAdminTicket,
} from "../../../api/admin/support";
import { PRIORITY_OPTIONS, STATUS_OPTIONS, initials, issueLabel, priorityPill, stamp, statusPill } from "./data";

const cardCls = "min-w-0 rounded-[4px] border border-[#f0f1f3] bg-white shadow-[0px_1px_1px_rgba(16,24,40,0.05)]";
const headCls = "flex items-center justify-between gap-3 border-b border-[#f0f1f3] px-4 py-3 text-[12px] font-semibold leading-[1.4] text-black";
const outlineBtn =
  "flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-[#dadde2] bg-white px-3 text-[12px] font-medium text-[#48505e] transition-colors hover:border-[#9fa5b2] hover:text-black";
const primaryBtn =
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-(--primary-color) px-4 text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";

const whatsappLink = (number) => `https://wa.me/${number.replace(/\D/g, "")}`;

// One select-style control for status / priority / assignee.
function FieldMenu({ label, value, options, onSelect, disabled }) {
  const current = options.find((option) => option.key === value);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[12px] font-semibold text-[#48505e]">{label}</span>
      <Dropdown
        label={label}
        width={220}
        trigger={({ isOpen, toggle, ref }) => (
          <button
            ref={ref}
            type="button"
            onClick={toggle}
            disabled={disabled}
            aria-haspopup="menu"
            aria-expanded={isOpen}
            className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 border border-[#dadde2] bg-white px-3 text-left text-[12px] font-medium text-black hover:border-[#9fa5b2] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="truncate">{current?.label ?? "—"}</span>
            <ChevronRight className={`size-4 shrink-0 transition-transform ${isOpen ? "-rotate-90" : "rotate-90"}`} strokeWidth={2} />
          </button>
        )}
      >
        {(close) =>
          options.map((option) => (
            <DropdownItem key={option.key ?? "none"} tone="strong" selected={option.key === value} onClick={() => { close(); if (option.key !== value) onSelect(option.key); }}>
              {option.label}
            </DropdownItem>
          ))
        }
      </Dropdown>
    </div>
  );
}

function ThreadEntry({ entry }) {
  const isReply = entry.kind === "reply";
  return (
    <li className={`flex flex-col gap-1 rounded-[4px] border px-3 py-2.5 text-[12px] leading-[1.4] ${isReply ? "border-[#e8d3ad] bg-[#faf4eb]" : "border-[#f0f1f3] bg-[#fcfcfc]"}`}>
      <p className="flex flex-wrap items-center gap-x-2 font-semibold text-black">
        {entry.author?.name ?? "Former staff"}
        <span className={`inline-flex items-center gap-1 text-[10px] font-semibold ${isReply ? "text-(--primary-color)" : "text-[#667085]"}`}>
          {isReply ? <Send className="size-3" strokeWidth={2} /> : <Lock className="size-3" strokeWidth={2} />}
          {isReply ? "Reply to customer" : "Internal note"}
        </span>
        <span className="ml-auto text-[10px] font-medium text-[#828a9b] italic">{stamp(entry.created_at)}</span>
      </p>
      <p className="font-medium whitespace-pre-wrap text-[#3a404c]">{entry.note}</p>
    </li>
  );
}

function Composer({ onSend }) {
  const [kind, setKind] = useState("reply");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputId = useId();

  const submit = async (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError("");
    try {
      await onSend({ note: text.trim(), kind });
      setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={`${cardCls} flex flex-col gap-3 p-4`}>
      <div role="tablist" aria-label="Message type" className="flex gap-2">
        {[
          ["reply", "Reply to customer"],
          ["note", "Internal note"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={kind === key}
            onClick={() => setKind(key)}
            className={`cursor-pointer rounded-[2px] border px-3 py-1.5 text-[12px] font-semibold ${kind === key ? "border-(--primary-color) bg-(--primary-color) text-white" : "border-[#f0f1f3] text-[#48505e] hover:border-[#dadde2]"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <label htmlFor={inputId} className="sr-only">{kind === "reply" ? "Reply" : "Note"}</label>
      <textarea
        id={inputId}
        rows={4}
        maxLength={5000}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={kind === "reply" ? "Write to the customer. It's emailed to them and kept on the ticket." : "Only staff can see this."}
        className="w-full resize-y border border-[#dadde2] px-3 py-2.5 text-[14px] font-medium text-black placeholder:text-[#9fa5b2] focus:border-(--primary-color) focus:outline-none"
      />
      {error && <p role="alert" className="text-[12px] font-medium text-[#cf251f]">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" disabled={busy || !text.trim()} className={primaryBtn}>
          {kind === "reply" ? <Send className="size-4" strokeWidth={2} /> : <Lock className="size-4" strokeWidth={2} />}
          {busy ? "Sending…" : kind === "reply" ? "Send reply" : "Add note"}
        </button>
      </div>
    </form>
  );
}

// Right slide-in panel for one ticket (route /admin/support/:ticketId).
function TicketPanel({ onChanged }) {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const { accessToken } = useAdminAuth();
  const titleId = useId();
  const closeRef = useRef(null);
  const [result, setResult] = useState(null);
  const [assignees, setAssignees] = useState([]);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const onClosed = useCallback(() => navigate("/admin/support"), [navigate]);
  const { isShown, close } = useSlideOver(onClosed);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [close]);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    getAdminTicket(ticketId, accessToken)
      .then((ticket) => active && setResult({ id: ticketId, ticket, error: "" }))
      .catch((err) => active && setResult({ id: ticketId, ticket: null, error: err.message }));
    return () => {
      active = false;
    };
  }, [ticketId, accessToken]);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    listSupportAssignees(accessToken)
      .then((rows) => active && setAssignees(rows))
      .catch(() => active && setAssignees([]));
    return () => {
      active = false;
    };
  }, [accessToken]);

  const isFresh = result?.id === ticketId;
  const ticket = isFresh ? result.ticket : null;

  const refresh = async () => {
    const fresh = await getAdminTicket(ticketId, accessToken);
    setResult({ id: ticketId, ticket: fresh, error: "" });
    onChanged();
  };

  const update = async (patch) => {
    setSaving(true);
    setActionError("");
    try {
      await updateAdminTicket(ticketId, patch, accessToken);
      await refresh();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const send = async (message) => {
    await addTicketMessage(ticketId, message, accessToken);
    await refresh();
  };

  const assigneeOptions = [{ key: null, label: "Unassigned" }, ...assignees.map((staff) => ({ key: staff.id, label: staff.name }))];
  // A former assignee who's no longer active still shows by name.
  if (ticket?.assignee && !assignees.some((staff) => staff.id === ticket.assignee.id)) {
    assigneeOptions.push({ key: ticket.assignee.id, label: ticket.assignee.name });
  }

  return (
    <SlideOver isShown={isShown} onClose={close} labelledBy={titleId} maxWidth={760}>
      <header className="flex items-start gap-3 border-b border-[#f0f1f3] px-4 py-5 sm:px-6">
        <div className="min-w-0 flex-1 leading-[1.4]">
          <h2 id={titleId} className="text-[14px] font-semibold text-black">{ticket?.reference ?? (isFresh ? "Ticket" : "Loading…")}</h2>
          {ticket && <p className="pt-[3px] text-[12px] font-medium text-[#828a9b]">Opened {stamp(ticket.created_at)} · {issueLabel(ticket.issue_type)}</p>}
        </div>
        {ticket && (
          <div className="flex shrink-0 gap-2">
            <Pill {...priorityPill(ticket.priority)} />
            <Pill {...statusPill(ticket.status)} />
          </div>
        )}
        <button ref={closeRef} type="button" onClick={close} aria-label="Close ticket" className="flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#48505e] hover:bg-[#f9fafb]">
          <X className="size-5" strokeWidth={2} />
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-4 bg-[#fcfcfc] px-4 py-5 sm:px-6">
        {!isFresh ? (
          <p className="py-16 text-center text-[14px] text-[#828a9b]">Loading ticket…</p>
        ) : !ticket ? (
          <p role="alert" className="py-16 text-center text-[14px] text-[#cf251f]">{result.error || "Ticket not found."}</p>
        ) : (
          <>
            {actionError && <p role="alert" className="bg-[#fae9e9] px-4 py-3 text-[13px] font-medium text-[#cf251f]">{actionError}</p>}

            <section className={`${cardCls} grid gap-3 p-4 sm:grid-cols-3`}>
              <FieldMenu label="Status" value={ticket.status} options={STATUS_OPTIONS} disabled={saving} onSelect={(status) => update({ status })} />
              <FieldMenu label="Priority" value={ticket.priority} options={PRIORITY_OPTIONS} disabled={saving} onSelect={(priority) => update({ priority })} />
              <FieldMenu label="Assignee" value={ticket.assignee?.id ?? null} options={assigneeOptions} disabled={saving} onSelect={(id) => update({ assigned_staff_id: id })} />
            </section>

            <section className={cardCls}>
              <h3 className={headCls}>
                Customer
                {ticket.order_id && (
                  <Link to={`/admin/orders/${ticket.order_id}`} className="flex items-center gap-1 font-medium text-[#575f71] hover:text-(--primary-color)">
                    Order {ticket.order_number} <ChevronRight className="size-4" strokeWidth={2} />
                  </Link>
                )}
              </h3>
              <div className="flex flex-wrap items-center gap-3 p-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[2px] text-[12px] font-bold text-white" style={{ backgroundImage: "linear-gradient(145deg, #cb9b4a 6%, #a66f17 94%)" }}>
                  {initials(ticket.customer_name)}
                </span>
                <div className="min-w-0 flex-1 text-[12px] leading-[1.4]">
                  <p className="truncate font-semibold text-black">{ticket.customer_name}{!ticket.user_id && <span className="font-medium text-[#828a9b]"> · guest</span>}</p>
                  <p className="truncate font-medium text-[#828a9b]">{[ticket.customer_email, ticket.customer_phone].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="flex gap-2">
                  <a href={`mailto:${ticket.customer_email}?subject=${encodeURIComponent(`Re: ${ticket.subject} [${ticket.reference}]`)}`} className={outlineBtn}>
                    <Mail className="size-4" strokeWidth={1.75} /> Email
                  </a>
                  {ticket.customer_phone && (
                    <a href={whatsappLink(ticket.customer_phone)} target="_blank" rel="noopener noreferrer" className={outlineBtn}>
                      <MessageCircle className="size-4" strokeWidth={1.75} /> WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </section>

            <section className={cardCls}>
              <h3 className={headCls}>{ticket.subject}</h3>
              <p className="p-4 text-[12px] font-medium leading-[1.6] whitespace-pre-wrap text-[#3a404c]">{ticket.message}</p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-[12px] font-semibold text-black">
                Conversation <span className="font-medium text-[#828a9b]">{ticket.thread.length}</span>
              </h3>
              {ticket.thread.length === 0 ? (
                <p className="text-[12px] font-medium text-[#828a9b]">No replies or notes yet.</p>
              ) : (
                <ol className="flex flex-col gap-2">
                  {ticket.thread.map((entry) => <ThreadEntry key={entry.id} entry={entry} />)}
                </ol>
              )}
            </section>

            <Composer onSend={send} />
          </>
        )}
      </div>
    </SlideOver>
  );
}

export default TicketPanel;
