import { rejectMethod, firstQueryValue, sanityQuery, sanityMutate } from "@/lib/server/apiHelpers";

// POST /api/downloads/:slug — increment a publication's download counter.
export default async function handler(req, res) {
  if (rejectMethod(req, res, ["POST"])) return;
  const slug = firstQueryValue(req.query.slug);

  try {
    const result = await sanityQuery(`*[_type == "publications" && slug.current == $slug][0]{ _id }`, { slug });
    if (!result?._id) return res.status(404).json({ message: "Publication not found" });

    const { data } = await sanityMutate([{ patch: { id: result._id, inc: { downloadCount: 1 } } }]);
    return res.status(200).json(data);
  } catch {
    return res.status(500).json({ message: "Failed to update download count" });
  }
}
