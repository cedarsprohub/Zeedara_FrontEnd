import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { Field, SaveBar, SettingsCard, inputCls } from "./ui";
import { useSectionForm } from "./useStoreSettings";
import { markdownToHtml } from "../../../utils/markdown";
import { LEGAL_PROSE_CLS, formatLegalDate } from "../../Legal/format";

// Mirrors LEGAL_MARKDOWN_MAX / LEGAL_TITLE_MAX on the API.
const MARKDOWN_MAX = 50000;
const TITLE_MAX = 120;

const DOCUMENTS = [
  { key: "terms", label: "Terms & Conditions", path: "/terms" },
  { key: "privacy", label: "Privacy Policy", path: "/privacy" },
  { key: "cookies", label: "Cookie Policy", path: "/cookies" },
];

function DocumentEditor({ doc, values, errors, set, savedAt }) {
  const [mode, setMode] = useState("write");
  const titleKey = `${doc.key}_title`;
  const bodyKey = `${doc.key}_markdown`;
  const body = values[bodyKey] ?? "";
  const preview = useMemo(() => (mode === "preview" ? markdownToHtml(body) : ""), [mode, body]);
  const updated = formatLegalDate(savedAt);
  const tooLong = body.length > MARKDOWN_MAX;

  return (
    <div className="flex flex-col gap-4 border-b border-[#eaecf0] p-4 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[14px] font-semibold text-black">{doc.label}</p>
          <p className="text-[12px] font-medium text-[#828a9b]">
            {updated ? `Last updated ${updated}` : "Not written yet — the storefront shows default wording."}
          </p>
        </div>
        <a
          href={doc.path}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[12px] font-semibold text-(--primary-color) hover:underline"
        >
          View page <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      </div>

      <Field label="Page title" htmlFor={`legal-${titleKey}`} required error={errors[titleKey]} className="sm:max-w-[396px]">
        <input
          id={`legal-${titleKey}`}
          type="text"
          maxLength={TITLE_MAX}
          value={values[titleKey] ?? ""}
          onChange={(event) => set(titleKey, event.target.value)}
          className={inputCls}
        />
      </Field>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <label htmlFor={`legal-${bodyKey}`} className="text-[12px] font-semibold text-[#48505e]">
            Content (Markdown)
          </label>
          <div role="tablist" aria-label={`${doc.label} editor`} className="flex rounded-[6px] border border-[#dadde2] p-0.5">
            {["write", "preview"].map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => setMode(value)}
                className={`cursor-pointer rounded-[4px] px-3 py-1 text-[12px] font-semibold capitalize ${
                  mode === value ? "bg-[#fbf4e6] text-(--primary-color)" : "text-[#667085] hover:text-black"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
        {mode === "write" ? (
          <textarea
            id={`legal-${bodyKey}`}
            rows={16}
            value={body}
            onChange={(event) => set(bodyKey, event.target.value)}
            placeholder={"## Heading\n\nA paragraph of text.\n\n- A bulleted point\n- **Bold** and *italic* text, [links](https://example.com)"}
            className="w-full min-w-0 resize-y border border-[#dadde2] bg-white px-[17px] py-3 font-mono text-[13px] leading-[1.6] text-black outline-none transition-colors placeholder:text-[#9fa5b2] hover:border-[#9fa5b2] focus:border-(--primary-color)"
          />
        ) : (
          <div className="max-h-[480px] min-h-[200px] overflow-y-auto border border-[#dadde2] bg-white px-[17px] py-2">
            {body.trim() ? (
              <div className={LEGAL_PROSE_CLS} dangerouslySetInnerHTML={{ __html: preview }} />
            ) : (
              <p className="py-3 text-[13px] text-[#9fa5b2]">Nothing written yet.</p>
            )}
          </div>
        )}
        <p className={`text-[12px] font-medium ${tooLong || errors[bodyKey] ? "text-[#cf251f]" : "text-[#828a9b]"}`}>
          {errors[bodyKey] ||
            `${body.length.toLocaleString()} / ${MARKDOWN_MAX.toLocaleString()} characters. Headings (##), lists (-, 1.), **bold**, *italic* and [links](url) are supported.`}
        </p>
      </div>
    </div>
  );
}

function LegalTab({ settings, onSaved, savedMessage }) {
  const legal = settings.legal ?? {};
  const form = useSectionForm("legal", legal, onSaved);
  const { values, errors } = form;
  const tooLong = DOCUMENTS.some((doc) => (values[`${doc.key}_markdown`] ?? "").length > MARKDOWN_MAX);

  return (
    <SettingsCard
      title="Legal"
      description="The Terms & Conditions, Privacy Policy and Cookie Policy pages on your storefront. Checkout links to the terms."
      footer={
        <SaveBar
          dirty={form.dirty}
          saving={form.saving}
          onDiscard={form.discard}
          onSave={() =>
            // Dates are stamped by the server when a document changes.
            !tooLong &&
            form.save((v) => ({
              terms_title: (v.terms_title ?? "").trim(),
              terms_markdown: v.terms_markdown ?? "",
              privacy_title: (v.privacy_title ?? "").trim(),
              privacy_markdown: v.privacy_markdown ?? "",
              cookies_title: (v.cookies_title ?? "").trim(),
              cookies_markdown: v.cookies_markdown ?? "",
            }))
          }
          error={form.error || (tooLong ? "A document is over the character limit." : "")}
          message={form.dirty ? "" : savedMessage}
        />
      }
    >
      {DOCUMENTS.map((doc) => (
        <DocumentEditor
          key={doc.key}
          doc={doc}
          values={values}
          errors={errors}
          set={form.set}
          savedAt={legal[`${doc.key}_updated_at`]}
        />
      ))}
    </SettingsCard>
  );
}

export default LegalTab;
