import { rejectMethod, sanityConfig } from "@/lib/server/apiHelpers";

// Multipart upload: read the raw stream ourselves instead of the JSON body parser.
export const config = { api: { bodyParser: false } };

// POST /api/sanity/assets  (multipart form, field "file") — uploads an image to Sanity.
export default async function handler(req, res) {
  if (rejectMethod(req, res, ["POST"])) return;

  const { projectId, dataset, token } = sanityConfig();
  if (!projectId || !dataset || !token) {
    return res.status(500).json({ error: "Sanity credentials not configured" });
  }

  try {
    // Re-wrap the Node request as a Web Request to reuse the platform's multipart parser.
    const webReq = new Request(`http://localhost${req.url}`, {
      method: "POST",
      headers: { "content-type": req.headers["content-type"] || "" },
      body: req,
      duplex: "half",
    });
    const file = (await webReq.formData()).get("file");
    if (!file || typeof file === "string") return res.status(400).json({ error: "No file provided" });

    const upstream = await fetch(
      `https://${projectId}.api.sanity.io/v2024-01-01/assets/images/${dataset}?filename=${encodeURIComponent(file.name || "upload")}`,
      {
        method: "POST",
        headers: { "Content-Type": file.type || "image/jpeg", Authorization: `Bearer ${token}` },
        body: Buffer.from(await file.arrayBuffer()),
      }
    );
    const data = await upstream.json();
    return res.status(upstream.ok ? 200 : upstream.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
