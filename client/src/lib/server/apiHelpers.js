// Small helpers shared by the /api route handlers.

/** Reject anything but the listed methods with a 405. Returns true when handled. */
export function rejectMethod(req, res, methods) {
  if (methods.includes(req.method)) return false;
  res.setHeader("Allow", methods.join(", "));
  res.status(405).json({ error: `Method ${req.method} not allowed` });
  return true;
}

export const firstQueryValue = (v) => (Array.isArray(v) ? v[0] : v);
