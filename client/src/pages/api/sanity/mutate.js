import { rejectMethod, sanityConfig, sanityMutate } from "@/lib/server/apiHelpers";

// Rich-text documents can exceed the 1 MB default.
export const config = { api: { bodyParser: { sizeLimit: "4mb" } } };

// POST /api/sanity/mutate  { mutations } — proxies writes so the token stays server-side.
export default async function handler(req, res) {
  if (rejectMethod(req, res, ["POST"])) return;

  const { projectId, dataset, token } = sanityConfig();
  if (!projectId || !dataset || !token) {
    return res.status(500).json({ error: "Sanity credentials not configured" });
  }

  try {
    const { mutations } = req.body || {};
    const { ok, status, data } = await sanityMutate(mutations, "v2024-01-01");
    return res.status(ok ? 200 : status).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
