import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Seo from "../../components/shared/Seo";
import { getLegalDocument } from "../../api/store";
import { markdownToHtml } from "../../utils/markdown";
import { DEFAULT_MARKDOWN, DEFAULT_TITLES } from "./defaults";
import { LEGAL_PROSE_CLS, formatLegalDate } from "./format";

const DESCRIPTIONS = {
  terms: "The terms that apply to orders placed on the Zeedara store.",
  privacy: "How Zeedara collects, uses and protects your personal information.",
  cookies: "What the Zeedara website stores in your browser and why.",
};

const DOCUMENTS = ["terms", "privacy", "cookies"];

// /terms, /privacy and /cookies. Store-written Markdown from the API, or the default
// wording while the store hasn't written its own (or the API is unreachable).
function LegalPage({ document }) {
  const [result, setResult] = useState({ document: null, data: null });

  useEffect(() => {
    let active = true;
    getLegalDocument(document)
      .then((data) => active && setResult({ document, data }))
      .catch(() => active && setResult({ document, data: null }));
    return () => {
      active = false;
    };
  }, [document]);

  const isLoading = result.document !== document;
  const data = isLoading ? null : result.data;
  const title = data?.title || DEFAULT_TITLES[document];
  const markdown = data?.markdown?.trim() ? data.markdown : DEFAULT_MARKDOWN[document];
  const updated = formatLegalDate(data?.markdown?.trim() ? data.updated_at : null);
  const html = useMemo(() => markdownToHtml(markdown), [markdown]);
  const others = DOCUMENTS.filter((key) => key !== document);

  return (
    <>
      <Seo title={title} description={DESCRIPTIONS[document]} canonical={`/${document}`} />
      <div className="mx-auto w-full max-w-[1920px] px-[clamp(1rem,6.25vw,7.5rem)] py-12 md:py-16">
        <article className="mx-auto w-full max-w-[760px]">
          <header className="border-b border-[#eaecf0] pb-6">
            <h1 className="text-[28px] font-semibold leading-[1.3] text-black md:text-[34px]">{title}</h1>
            {updated && (
              <p className="pt-2 text-[13px] font-medium text-[#667085]">Last updated {updated}</p>
            )}
          </header>
          {isLoading ? (
            <div className="flex flex-col gap-3 pt-8" aria-busy="true" aria-label="Loading">
              {[100, 92, 96, 70].map((width) => (
                <div key={width} className="h-4 animate-pulse rounded bg-[#f2f4f7]" style={{ width: `${width}%` }} />
              ))}
            </div>
          ) : (
            <div
              className={`pt-4 ${LEGAL_PROSE_CLS}`}
              // Sanitised by markdownToHtml (escaped source + DOMPurify whitelist).
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )}
          <p className="mt-10 border-t border-[#eaecf0] pt-6 text-[13px] text-[#667085]">
            See also our{" "}
            {others.map((key, index) => (
              <span key={key}>
                {index > 0 && " and "}
                <Link to={`/${key}`} className="font-medium text-(--primary-color) underline">
                  {DEFAULT_TITLES[key]}
                </Link>
              </span>
            ))}
            .
          </p>
        </article>
      </div>
    </>
  );
}

export default LegalPage;
