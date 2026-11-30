// Small helpers shared by the /api route handlers.

/** Reject anything but the listed methods with a 405. Returns true when handled. */
export function rejectMethod(req, res, methods) {
  if (methods.includes(req.method)) return false;
  res.setHeader("Allow", methods.join(", "));
  res.status(405).json({ error: `Method ${req.method} not allowed` });
  return true;
}

export const firstQueryValue = (v) => (Array.isArray(v) ? v[0] : v);

export function sanityConfig() {
  return {
    projectId: process.env.SANITY_PROJECT_ID,
    dataset: process.env.SANITY_DATASET,
    token: process.env.SANITY_API_TOKEN,
  };
}

/**
 * Run a GROQ query over HTTP with bound parameters.
 * Values go through `$name` params (JSON-encoded), never string interpolation,
 * so user input can't change the query.
 */
export async function sanityQuery(query, params = {}) {
  const { projectId, dataset } = sanityConfig();
  const url = new URL(`https://${projectId}.api.sanity.io/v2021-06-07/data/query/${dataset}`);
  url.searchParams.set("query", query);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(`$${k}`, JSON.stringify(v));
  const res = await fetch(url);
  const { result } = await res.json();
  return result;
}

export async function sanityMutate(mutations, apiVersion = "v2021-06-07") {
  const { projectId, dataset, token } = sanityConfig();
  const res = await fetch(`https://${projectId}.api.sanity.io/${apiVersion}/data/mutate/${dataset}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ mutations }),
  });
  return { ok: res.ok, status: res.status, data: await res.json() };
}
