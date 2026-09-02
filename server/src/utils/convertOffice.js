import { execFile } from "child_process";
import { promisify } from "util";
import fsSync from "fs";
import path from "path";
import logger from "./logger.js";

const execFileAsync = promisify(execFile);

let cachedSofficeBin; // undefined = not yet resolved, null = unavailable

function candidateWindowsSofficePaths() {
  return [
    "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
    "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe",
  ].filter((p) => fsSync.existsSync(p));
}

async function resolveSofficeBin() {
  if (cachedSofficeBin !== undefined) return cachedSofficeBin;

  const candidates = [
    process.env.LIBREOFFICE_PATH,
    "soffice", // Linux/macOS, or Windows if added to PATH
    ...candidateWindowsSofficePaths(),
  ].filter(Boolean);

  for (const bin of candidates) {
    try {
      await execFileAsync(bin, ["--version"], { timeout: 8000 });
      cachedSofficeBin = bin;
      logger.info(`LibreOffice found: ${bin}`);
      return bin;
    } catch {
      // try next
    }
  }

  logger.warn(
    "LibreOffice (soffice) not found — DOC/DOCX/PPTX → PDF conversion is unavailable on this host. " +
      "Install LibreOffice to enable it (this is only used when a user explicitly requests format conversion)."
  );
  cachedSofficeBin = null;
  return null;
}

export async function isConversionAvailable() {
  return (await resolveSofficeBin()) !== null;
}

/**
 * Converts a DOC/DOCX/PPTX file to PDF using headless LibreOffice.
 * Returns the output PDF path, or null if LibreOffice isn't installed on
 * this host. This is ONLY ever called when the caller has explicitly opted
 * in (e.g. a `convertToPdf: true` flag from the client) — it must never run
 * silently, since it changes the document's format.
 */
export async function convertToPdf(inputPath, outDir) {
  const bin = await resolveSofficeBin();
  if (!bin) return null;

  await execFileAsync(
    bin,
    ["--headless", "--norestore", "--convert-to", "pdf", "--outdir", outDir, inputPath],
    { timeout: 120_000 }
  );

  const base = path.basename(inputPath, path.extname(inputPath));
  const outPath = path.join(outDir, `${base}.pdf`);
  return fsSync.existsSync(outPath) ? outPath : null;
}
