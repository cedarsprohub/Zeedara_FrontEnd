import { useEffect, useId, useRef, useState } from "react";
import { ReceiptText, Send } from "lucide-react";
import { ErrorNote, Modal, labelCls, primaryBtnCls, secondaryBtnCls } from "../Shipping/ui";
import { Stars } from "./Stars";
import { QUICK_REPLIES } from "./data";

// "Reply to review": the review for context, the public reply box, and canned
// replies that fill the box. Save as draft keeps it off the storefront.
function ReplyDialog({ review, onClose, onSave }) {
  const titleId = useId();
  const boxRef = useRef(null);
  const [body, setBody] = useState(review.reply ?? "");
  const [busy, setBusy] = useState(null); // "draft" | "publish" | null
  const [error, setError] = useState("");

  useEffect(() => boxRef.current?.focus(), []);

  const submit = async (publish) => {
    if (!body.trim()) {
      setError("Write a reply first.");
      return;
    }
    setBusy(publish ? "publish" : "draft");
    setError("");
    try {
      await onSave(body.trim(), publish);
    } catch (err) {
      setError(err.message || "Couldn't save the reply.");
      setBusy(null);
    }
  };

  return (
    <Modal
      titleId={titleId}
      icon={ReceiptText}
      title={review.reply ? "Edit reply" : "Reply to review"}
      subtitle={review.customer_name}
      busy={Boolean(busy)}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={Boolean(busy)} className={secondaryBtnCls}>Cancel</button>
          <button type="button" onClick={() => submit(false)} disabled={Boolean(busy)} className={secondaryBtnCls}>
            {busy === "draft" ? "Saving…" : "Save as draft"}
          </button>
          <button type="button" onClick={() => submit(true)} disabled={Boolean(busy)} className={primaryBtnCls}>
            <Send className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {busy === "publish" ? "Publishing…" : "Publish reply"}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorNote message={error} />
        <div className="flex flex-col gap-2 border border-[#dadde2] px-3 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Stars rating={review.rating} />
            {review.title && <span className="text-[12px] font-medium text-[#667085]">{review.title}</span>}
          </div>
          <p className="text-[14px] font-medium leading-[1.4] whitespace-pre-line text-[#475467]">{review.body}</p>
        </div>

        <label className="flex flex-col gap-2">
          <span className={labelCls}>Your public reply</span>
          <textarea
            ref={boxRef}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            disabled={Boolean(busy)}
            rows={6}
            maxLength={2000}
            placeholder="Replies appear publicly beneath the review on the storefront"
            className="w-full resize-y border border-[#dadde2] px-[17px] py-[13px] text-[14px] font-medium leading-[1.4] text-black placeholder:text-[#9fa5b2] focus:border-(--primary-color) focus:outline-none disabled:bg-[#f9fafb]"
          />
        </label>

        <div className="flex flex-col gap-2">
          <span className={labelCls}>Quick replies</span>
          {QUICK_REPLIES.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => {
                setBody(text);
                boxRef.current?.focus();
              }}
              disabled={Boolean(busy)}
              className={`w-full cursor-pointer border px-[17px] py-[13px] text-left text-[14px] font-medium leading-[1.4] text-black transition-colors hover:border-(--primary-color) disabled:cursor-not-allowed ${
                body === text ? "border-(--primary-color) bg-[#faf4eb]" : "border-[#dadde2]"
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

export default ReplyDialog;
