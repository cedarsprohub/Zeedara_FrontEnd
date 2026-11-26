import DOMPurify from "dompurify";

// A small Markdown renderer for store-authored documents (Terms, Privacy).
// It covers what a policy page needs: headings, paragraphs, bulleted and
// numbered lists, block quotes, horizontal rules, bold, italics, inline code
// and links. Raw HTML in the source is escaped, never passed through, and the
// output is sanitised again with DOMPurify against a fixed whitelist, so the
// result is safe to hand to dangerouslySetInnerHTML.

const MARKDOWN_HTML_OPTIONS = {
  ALLOWED_TAGS: [
    "h2", "h3", "h4", "p", "br", "strong", "em", "code", "ul", "ol", "li",
    "blockquote", "hr", "a",
  ],
  ALLOWED_ATTR: ["href", "target", "rel"],
};

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Only web, mail and phone links, or paths on this site.
function safeHref(href) {
  const value = href.trim();
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (/^(\/(?!\/)|#)/.test(value)) return value;
  return null;
}

// Runs on already-escaped text.
function inline(text) {
  const codeSpans = [];
  let out = text.replace(/`([^`]+)`/g, (_, code) => {
    codeSpans.push(code);
    return `\uE000${codeSpans.length - 1}\uE001`;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, href) => {
    const url = safeHref(href.replace(/&amp;/g, "&"));
    if (!url) return label;
    const external = /^https?:/i.test(url);
    const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${escapeHtml(url)}"${attrs}>${label}</a>`;
  });
  out = out
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/(^|[^\w_])_([^_\s][^_]*)_(?!\w)/g, "$1<em>$2</em>");
  // Private-use characters mark code spans while the other rules run.
  return out.replace(/\uE000(\d+)\uE001/g, (_, i) => `<code>${codeSpans[Number(i)]}</code>`);
}

export function markdownToHtml(markdown) {
  const lines = escapeHtml(String(markdown ?? "").replace(/\r\n?/g, "\n")).split("\n");
  const html = [];
  let paragraph = [];
  let list = null; // { tag, items }
  let quote = [];

  const flushParagraph = () => {
    if (paragraph.length) html.push(`<p>${paragraph.map(inline).join("<br>")}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (list) {
      html.push(`<${list.tag}>${list.items.map((item) => `<li>${inline(item)}</li>`).join("")}</${list.tag}>`);
    }
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) html.push(`<blockquote><p>${quote.map(inline).join("<br>")}</p></blockquote>`);
    quote = [];
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushAll();
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line.trim());
    if (heading) {
      flushAll();
      // The page title is the h1, so document headings start at h2.
      const level = Math.min(Math.max(heading[1].length + 1, 2), 4);
      html.push(`<h${level}>${inline(heading[2].replace(/\s+#+$/, ""))}</h${level}>`);
      continue;
    }
    if (/^(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)[\s*_-]*$/.test(line.trim())) {
      flushAll();
      html.push("<hr>");
      continue;
    }
    const quoted = /^\s*&gt;\s?(.*)$/.exec(line);
    if (quoted) {
      flushParagraph();
      flushList();
      quote.push(quoted[1]);
      continue;
    }
    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (bullet || numbered) {
      flushParagraph();
      flushQuote();
      const tag = bullet ? "ul" : "ol";
      if (!list || list.tag !== tag) {
        flushList();
        list = { tag, items: [] };
      }
      list.items.push((bullet || numbered)[1]);
      continue;
    }
    if (list && /^\s{2,}\S/.test(line)) {
      // Continuation of the previous list item.
      list.items[list.items.length - 1] += ` ${line.trim()}`;
      continue;
    }
    flushList();
    flushQuote();
    paragraph.push(line.trim());
  }
  flushAll();

  return DOMPurify.sanitize(html.join("\n"), MARKDOWN_HTML_OPTIONS);
}
