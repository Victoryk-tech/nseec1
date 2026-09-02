import AdmZip from "adm-zip";

// DOCX/PPTX are ZIP containers. A malicious actor can craft a "zip bomb" —
// a tiny compressed file that decompresses into gigabytes — disguised with
// a .docx extension. These heuristics catch that before we ever try to
// read the decompressed contents into memory.
const MAX_UNCOMPRESSED_BYTES = 500 * 1024 * 1024; // 500MB decompressed ceiling
const MAX_COMPRESSION_RATIO = 150; // legitimate office docs rarely exceed ~50x

/**
 * Throws if a docx/pptx file looks like a zip bomb. Only reads ZIP central
 * directory metadata (entry sizes), never decompresses entry contents.
 */
export function assertSafeZipContainer(filePath) {
  const zip = new AdmZip(filePath);
  const entries = zip.getEntries();

  let totalUncompressed = 0;
  let totalCompressed = 0;
  for (const entry of entries) {
    totalUncompressed += entry.header.size;
    totalCompressed += entry.header.compressedSize;
  }

  if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
    throw new Error("Document contents are suspiciously large when decompressed — rejected for safety.");
  }
  const ratio = totalCompressed > 0 ? totalUncompressed / totalCompressed : 1;
  if (ratio > MAX_COMPRESSION_RATIO) {
    throw new Error("Document has a suspicious compression ratio (possible zip bomb) — rejected for safety.");
  }

  return { entryCount: entries.length, totalUncompressed, totalCompressed, ratio };
}
