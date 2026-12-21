// Rich-text pipeline for post bodies, run on every save.
//   input : HTML from the dashboard editor (TipTap)
//   output: { html, toc, readingTime, plainText }
// The HTML is sanitized with an allow-list, so nothing an editor pastes can
// inject scripts into the public site.
import sanitizeHtml from "sanitize-html";

const ALLOWED = {
  allowedTags: [
    "p", "br", "hr", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "mark", "sub", "sup",
    "a", "ul", "ol", "li", "blockquote", "code", "pre", "figure", "figcaption", "img",
    "table", "thead", "tbody", "tr", "th", "td", "iframe",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    iframe: ["src", "title", "allow", "allowfullscreen", "frameborder"],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
    h2: ["id"], h3: ["id"], h4: ["id"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["https", "http"] },
  // Video embeds only from trusted players.
  allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"],
  transformTags: {
    h1: "h2", // one <h1> per page: the article title
    b: "strong",
    i: "em",
    a: (tagName, attribs) => {
      const external = /^https?:\/\//i.test(attribs.href || "") && !/nssec\.gov\.ng/i.test(attribs.href || "");
      return {
        tagName,
        attribs: external ? { ...attribs, target: "_blank", rel: "noopener noreferrer" } : attribs,
      };
    },
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
  },
  exclusiveFilter: (frame) => frame.tag === "p" && !frame.text.trim() && !frame.mediaChildren?.length,
};

const decode = (s) =>
  s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

const slugify = (text) =>
  decode(text).toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9\s-]/g, "").trim()
    .replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80) || "section";

export function toPlainText(html) {
  // Block boundaries become spaces first, so "<h2>Intro</h2><p>Hello" → "Intro Hello".
  const spaced = String(html || "").replace(/<\/(p|h[1-6]|li|blockquote|div|figcaption|td|th|tr|pre)>|<br\s*\/?>|<hr\s*\/?>/gi, "$& ");
  return decode(sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} }))
    .replace(/\s+/g, " ")
    .trim();
}

/** Sanitize, give h2/h3 stable ids, and derive the table of contents + reading time. */
export function processBody(rawHtml) {
  const clean = sanitizeHtml(String(rawHtml || ""), ALLOWED);

  const used = new Set();
  const toc = [];
  const html = clean.replace(/<(h[234])(?:\s+id="[^"]*")?>([\s\S]*?)<\/\1>/g, (_, tag, inner) => {
    const text = toPlainText(inner);
    let id = slugify(text);
    for (let n = 2; used.has(id); n++) id = `${slugify(text)}-${n}`;
    used.add(id);
    if (tag !== "h4" && text) toc.push({ id, text, level: tag });
    return `<${tag} id="${id}">${inner}</${tag}>`;
  });

  const plainText = toPlainText(html);
  const words = plainText ? plainText.split(/\s+/).length : 0;
  return { html, toc, plainText, readingTime: Math.max(1, Math.ceil(words / 200)) };
}

/** First ~`max` characters of text, cut on a word boundary. */
export function excerptFrom(text, max = 220) {
  const t = String(text || "").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** Plain-text fields (titles, summaries): strip any markup. */
export const cleanText = (v) => (v === undefined || v === null ? v : toPlainText(String(v)));
