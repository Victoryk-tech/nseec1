import { fileTypeFromFile } from "file-type";

// Legacy Office formats (.doc/.xls/.ppt) all share the same outer container
// — an OLE Compound File Binary. Magic-byte sniffing can confirm the file
// IS a CFB container, but can't distinguish .doc from .xls from .ppt without
// parsing the internal stream directory, which is unnecessary here: we only
// need to catch "this isn't really an Office document at all".
const OLE_EXTENSIONS = new Set(["doc"]);

const EXPECTED_MIME_BY_EXT = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/**
 * Confirms a file's actual bytes match what its extension claims, by
 * reading its magic-byte signature — not just trusting the client-supplied
 * mimetype/extension (which are trivial to spoof by renaming a file).
 *
 * @param {string} filePath
 * @param {string} declaredExt - without the dot, e.g. "pdf"
 * @returns {Promise<{ valid: boolean, reason?: string, detected?: object }>}
 */
export async function verifyFileSignature(filePath, declaredExt) {
  const ext = declaredExt.toLowerCase().replace(/^\./, "");
  const detected = await fileTypeFromFile(filePath);

  if (OLE_EXTENSIONS.has(ext)) {
    if (!detected || detected.mime !== "application/x-cfb") {
      return { valid: false, reason: "File content does not match a legacy Office document (.doc)" };
    }
    return { valid: true, detected };
  }

  const expectedMime = EXPECTED_MIME_BY_EXT[ext];
  if (!expectedMime) {
    // Extension not in our signature table (shouldn't happen given the
    // upload route's own allowlist) — don't block, but don't pretend we
    // verified it either.
    return { valid: true, detected };
  }

  if (!detected || detected.mime !== expectedMime) {
    return {
      valid: false,
      reason: `File content does not match its .${ext} extension (detected: ${detected?.mime || "unrecognized binary data"})`,
    };
  }
  return { valid: true, detected };
}
