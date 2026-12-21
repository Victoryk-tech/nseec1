/**
 * Article body. `html` was sanitized by the API on save (allow-listed tags only,
 * heading ids added for the table of contents), so it is safe to render as-is.
 * Typography lives in globals.css under `.nssec-article-body`.
 */
export default function ArticleContent({html}) {
  if (!html) return null
  return <div className="nssec-article-body" dangerouslySetInnerHTML={{__html: html}} />
}
