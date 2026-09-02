import AdmZip from "adm-zip";
import sharp from "sharp";
import logger from "./logger.js";

const MIN_IMAGE_BYTES = 100 * 1024; // don't bother touching tiny images

/**
 * Recompresses the embedded raster images inside a DOCX/PPTX (both are ZIP
 * containers under word/media/ or ppt/media/) without touching the document
 * XML/structure — the file remains a fully valid, openable .docx/.pptx.
 *
 * DOCX/PPTX are already ZIP-compressed at the container level, so generic
 * re-zipping saves nothing; the actual size usually comes from unoptimized
 * embedded photos, which is what this targets.
 *
 * @returns {Promise<boolean>} whether any image was actually changed
 */
export async function optimizeOfficeImages(inputPath, outputPath) {
  const zip = new AdmZip(inputPath);
  const entries = zip.getEntries();
  let changedAny = false;

  for (const entry of entries) {
    const lower = entry.entryName.toLowerCase();
    const inMediaFolder = lower.includes("/media/");
    const isJpeg = lower.endsWith(".jpg") || lower.endsWith(".jpeg");
    const isPng = lower.endsWith(".png");
    if (!inMediaFolder || (!isJpeg && !isPng)) continue;

    try {
      const original = entry.getData();
      if (original.length < MIN_IMAGE_BYTES) continue;

      const compressed = isJpeg
        ? await sharp(original, { failOn: "none" }).jpeg({ quality: 72, mozjpeg: true }).toBuffer()
        : await sharp(original, { failOn: "none" }).png({ quality: 75, compressionLevel: 9 }).toBuffer();

      if (compressed.length < original.length) {
        zip.updateFile(entry.entryName, compressed);
        changedAny = true;
      }
    } catch (err) {
      logger.warn(`Skipping office image optimization for ${entry.entryName}: ${err.message}`);
    }
  }

  if (changedAny) {
    zip.writeZip(outputPath);
  }
  return changedAny;
}
