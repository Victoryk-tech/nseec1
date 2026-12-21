// Shared validation for bulk endpoints: POST { action, ids: [...] }.
export const MAX_BULK = 500;
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

/** Returns { action, ids } or { error } (a message suitable for a 400). */
export function parseBulk(body, allowedActions) {
  const action = body?.action;
  if (!allowedActions.includes(action)) {
    return { error: `action must be one of: ${allowedActions.join(", ")}` };
  }
  const raw = Array.isArray(body?.ids) ? body.ids : null;
  if (!raw?.length) return { error: "Select at least one item" };
  const ids = [...new Set(raw.map(String))];
  if (ids.length > MAX_BULK) return { error: `You can act on at most ${MAX_BULK} items at once` };
  if (!ids.every((id) => ID_RE.test(id))) return { error: "Invalid item id" };
  return { action, ids };
}
