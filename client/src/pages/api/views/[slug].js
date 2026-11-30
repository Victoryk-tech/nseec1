import { rejectMethod, firstQueryValue, sanityConfig, sanityQuery, sanityMutate } from "@/lib/server/apiHelpers";

const DOC_TYPE_MAP = {
  nssecnews: "nssecnews",
  publication: "publications",
  mediaPost: "mediaPost",
};

// POST /api/views/:slug?type=nssecnews|publication|mediaPost — increment a view counter.
export default async function handler(req, res) {
  if (rejectMethod(req, res, ["POST"])) return;

  const { projectId, dataset, token } = sanityConfig();
  if (!projectId || !dataset || !token) {
    return res.status(500).json({ message: "Server configuration error" });
  }

  const slug = firstQueryValue(req.query.slug);
  const docType = DOC_TYPE_MAP[firstQueryValue(req.query.type)] || "mediaPost";

  try {
    const result = await sanityQuery(`*[_type == $type && slug.current == $slug][0]{ _id, views }`, {
      type: docType,
      slug,
    });
    if (!result?._id) return res.status(404).json({ message: "Document not found" });

    const { data } = await sanityMutate([{ patch: { id: result._id, inc: { views: 1 } } }]);
    return res.status(200).json(data);
  } catch {
    return res.status(500).json({ message: "Failed to update views" });
  }
}
