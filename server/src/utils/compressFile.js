import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import fsSync from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import logger from "./logger.js";
import { optimizeOfficeImages } from "./officeImageOptimizer.js";
import { convertToPdf } from "./convertOffice.js";

const execFileAsync = promisify(execFile);

// Below this size, compression overhead isn't worth the CPU cost — small
// files are left exactly as uploaded.
const COMPRESS_THRESHOLD_BYTES = 2 * 1024 * 1024; // 2MB

// pdf-lib has no streaming API — it always loads the whole PDF into memory
// to parse the object graph. By the time we'd run it, Ghostscript (disk to
// disk, never touching Node's heap) has usually already done the heavy
// lifting, so this only ever buffers the already-shrunk result. If
// Ghostscript is unavailable and the file is still huge, we skip this pass
// entirely rather than risk a multi-hundred-MB buffer allocation.
const SAFE_BUFFER_CEILING_BYTES = 80 * 1024 * 1024;

export const TMP_DIR = path.join(os.tmpdir(), "nssec-uploads");
fsSync.mkdirSync(TMP_DIR, { recursive: true });

function tmpPath(ext) {
  return path.join(TMP_DIR, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`);
}

async function fileSize(p) {
  return (await fs.stat(p)).size;
}

const fmtSize = (bytes) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// ── Ghostscript (the real engine behind most "compress PDF" tools) ──────────
// This is what actually shrinks scanned/image-heavy PDFs — it downsamples
// and recompresses the embedded images, which pdf-lib cannot do. Falls back
// gracefully to pdf-lib-only compression if Ghostscript isn't installed on
// this host (e.g. a production server that hasn't installed it yet).

let cachedGsBin; // undefined = not yet resolved, null = resolved to "unavailable"

function candidateWindowsGsPaths() {
  const roots = ["C:\\Program Files\\gs", "C:\\Program Files (x86)\\gs"];
  const found = [];
  for (const root of roots) {
    if (!fsSync.existsSync(root)) continue;
    for (const dir of fsSync.readdirSync(root)) {
      for (const exe of ["bin\\gswin64c.exe", "bin\\gswin32c.exe"]) {
        const full = path.join(root, dir, exe);
        if (fsSync.existsSync(full)) found.push(full);
      }
    }
  }
  return found;
}

async function resolveGhostscriptBin() {
  if (cachedGsBin !== undefined) return cachedGsBin;

  const candidates = [
    process.env.GHOSTSCRIPT_PATH,
    "gs", // Linux/macOS, or Windows if added to PATH under this name
    "gswin64c",
    "gswin32c",
    ...candidateWindowsGsPaths(),
  ].filter(Boolean);

  for (const bin of candidates) {
    try {
      await execFileAsync(bin, ["--version"], { timeout: 5000 });
      cachedGsBin = bin;
      logger.info(`Ghostscript found: ${bin}`);
      return cachedGsBin;
    } catch {
      // try next candidate
    }
  }

  logger.warn(
    "Ghostscript not found on this host — falling back to pdf-lib-only PDF compression (weaker, won't shrink embedded images). Install Ghostscript to enable full compression."
  );
  cachedGsBin = null;
  return cachedGsBin;
}

// Disk-to-disk: Ghostscript reads inputPath and writes outputPath itself —
// the (potentially huge) file content never passes through Node's memory.
async function compressPdfWithGhostscript(inputPath, preset, gsBin) {
  const outPath = tmpPath(".pdf");
  try {
    await execFileAsync(
      gsBin,
      [
        "-sDEVICE=pdfwrite",
        "-dCompatibilityLevel=1.4",
        `-dPDFSETTINGS=${preset}`,
        "-dNOPAUSE",
        "-dQUIET",
        "-dBATCH",
        "-dSAFER",
        `-sOutputFile=${outPath}`,
        inputPath,
      ],
      { timeout: 900_000, maxBuffer: 1024 * 1024 * 10 } // 15 min — a large scanned PDF (100MB+) can genuinely take this long
    );
    return outPath;
  } catch (err) {
    await fs.unlink(outPath).catch(() => {});
    throw err;
  }
}

async function compressPdfLibFile(inputPath) {
  const bytes = await fs.readFile(inputPath);
  const pdfDoc = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  const saved = await pdfDoc.save({ useObjectStreams: true });
  const outPath = tmpPath(".pdf");
  await fs.writeFile(outPath, Buffer.from(saved));
  return outPath;
}

/**
 * Compresses a PDF file (by path) as much as needed to get under
 * targetBytes, without going further than necessary. Tries Ghostscript's
 * /ebook preset first (good quality, solid compression); only escalates to
 * /screen (aggressive, downsamples images to 72dpi) if /ebook isn't enough.
 * Never deletes `inputPath` — only cleans up its own intermediate attempts.
 *
 * @returns {Promise<{ path: string }>} the winning candidate's path —
 *   equal to inputPath if nothing helped, or a new temp file otherwise.
 */
async function compressPdf(inputPath, targetBytes) {
  const gsBin = await resolveGhostscriptBin();
  let bestPath = inputPath;
  let bestIsTemp = false;

  if (gsBin) {
    for (const preset of ["/ebook", "/screen"]) {
      try {
        const candidatePath = await compressPdfWithGhostscript(bestPath, preset, gsBin);
        const [candidateSize, bestSize] = await Promise.all([fileSize(candidatePath), fileSize(bestPath)]);
        if (candidateSize < bestSize) {
          if (bestIsTemp) await fs.unlink(bestPath).catch(() => {});
          bestPath = candidatePath;
          bestIsTemp = true;
        } else {
          await fs.unlink(candidatePath).catch(() => {});
        }
        if ((await fileSize(bestPath)) <= targetBytes) break;
      } catch (err) {
        logger.warn(`Ghostscript compression (${preset}) failed: ${err.message}`);
      }
    }
  }

  const currentSize = await fileSize(bestPath);
  if (currentSize <= SAFE_BUFFER_CEILING_BYTES) {
    try {
      const viaLibPath = await compressPdfLibFile(bestPath);
      const viaLibSize = await fileSize(viaLibPath);
      if (viaLibSize < currentSize) {
        if (bestIsTemp) await fs.unlink(bestPath).catch(() => {});
        bestPath = viaLibPath;
        bestIsTemp = true;
      } else {
        await fs.unlink(viaLibPath).catch(() => {});
      }
    } catch (err) {
      logger.warn(`pdf-lib pass failed: ${err.message}`);
    }
  }

  return { path: bestPath };
}

async function compressImageFile(inputPath, ext, targetBytes) {
  const format = { ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png", ".webp": "webp" }[ext];
  if (!format) return { path: inputPath };

  let bestPath = inputPath;
  let bestIsTemp = false;

  for (const quality of [78, 55, 35]) {
    try {
      const outPath = tmpPath(ext);
      const pipeline = sharp(bestPath, { failOn: "none" });
      if (format === "jpeg") await pipeline.jpeg({ quality, mozjpeg: true }).toFile(outPath);
      else if (format === "png") await pipeline.png({ quality, compressionLevel: 9 }).toFile(outPath);
      else await pipeline.webp({ quality }).toFile(outPath);

      const [outSize, bestSize] = await Promise.all([fileSize(outPath), fileSize(bestPath)]);
      if (outSize < bestSize) {
        if (bestIsTemp) await fs.unlink(bestPath).catch(() => {});
        bestPath = outPath;
        bestIsTemp = true;
      } else {
        await fs.unlink(outPath).catch(() => {});
      }
      if ((await fileSize(bestPath)) <= targetBytes) break;
    } catch (err) {
      logger.warn(`Image compression pass failed: ${err.message}`);
    }
  }

  return { path: bestPath };
}

/**
 * Compresses/optimizes a publication file already sitting on disk (from a
 * multer diskStorage upload), choosing a strategy by file type. Never
 * throws — degrades to "left unchanged" on any failure. Never deletes the
 * original `inputPath`; the caller owns that file's lifecycle.
 *
 * @param {object} opts
 * @param {string} opts.inputPath - path to the uploaded file on disk
 * @param {string} opts.ext - lowercase extension with leading dot, e.g. ".pdf"
 * @param {string} opts.mimetype - the file's mimetype
 * @param {number} [opts.targetBytes] - stop escalating compression once under this size
 * @param {boolean} [opts.convertToPdfRequested] - explicit opt-in to convert Office docs to PDF
 * @returns {Promise<{
 *   path: string, ext: string, mimetype: string, isTemp: boolean,
 *   compressed: boolean, originalSize: number, finalSize: number, notes: string[]
 * }>}
 */
export async function compressPublicationFile({
  inputPath,
  ext,
  mimetype,
  targetBytes = Infinity,
  convertToPdfRequested = false,
}) {
  const originalSize = await fileSize(inputPath);
  const notes = [];

  let workingPath = inputPath;
  let workingIsTemp = false;
  let workingExt = ext.toLowerCase();
  let workingMimetype = mimetype;

  const isOfficeZip = workingExt === ".docx" || workingExt === ".pptx";
  const isLegacyOffice = workingExt === ".doc";
  const isImage = [".jpg", ".jpeg", ".png", ".webp"].includes(workingExt);

  // 1) Optional, explicit-only conversion to PDF (never silent).
  if ((isOfficeZip || isLegacyOffice) && convertToPdfRequested) {
    try {
      const converted = await convertToPdf(workingPath, TMP_DIR);
      if (converted) {
        workingPath = converted;
        workingIsTemp = true;
        workingExt = ".pdf";
        workingMimetype = "application/pdf";
        notes.push("Converted to PDF as requested.");
      } else {
        notes.push("PDF conversion unavailable on this server (LibreOffice not installed) — original format kept.");
      }
    } catch (err) {
      notes.push(`PDF conversion failed, original format kept: ${err.message}`);
    }
  }

  // 2) Format-specific compression.
  if (workingExt === ".pdf") {
    if (originalSize >= COMPRESS_THRESHOLD_BYTES || workingIsTemp) {
      const result = await compressPdf(workingPath, targetBytes);
      if (result.path !== workingPath) {
        if (workingIsTemp) await fs.unlink(workingPath).catch(() => {});
        workingPath = result.path;
        workingIsTemp = true;
      }
    }
  } else if (isOfficeZip) {
    notes.push(
      "DOCX/PPTX is already a ZIP container — generic re-compression saves nothing. Only embedded images were recompressed; the document structure is untouched."
    );
    if (originalSize >= COMPRESS_THRESHOLD_BYTES) {
      const outPath = tmpPath(workingExt);
      try {
        const changed = await optimizeOfficeImages(workingPath, outPath);
        if (changed && (await fileSize(outPath)) < (await fileSize(workingPath))) {
          if (workingIsTemp) await fs.unlink(workingPath).catch(() => {});
          workingPath = outPath;
          workingIsTemp = true;
          notes.push("Embedded images were recompressed.");
        } else {
          await fs.unlink(outPath).catch(() => {});
        }
      } catch (err) {
        await fs.unlink(outPath).catch(() => {});
        notes.push(`Embedded image optimization failed: ${err.message}`);
      }
    }
  } else if (isLegacyOffice) {
    notes.push(
      "Legacy .doc has no safe in-place compression (it's a monolithic OLE binary, not a zip of parts) — request PDF conversion for a meaningfully smaller file."
    );
  } else if (isImage) {
    if (originalSize >= COMPRESS_THRESHOLD_BYTES) {
      const result = await compressImageFile(workingPath, workingExt, targetBytes);
      if (result.path !== workingPath) {
        if (workingIsTemp) await fs.unlink(workingPath).catch(() => {});
        workingPath = result.path;
        workingIsTemp = true;
      }
    }
  }

  const finalSize = await fileSize(workingPath);
  if (finalSize < originalSize) {
    logger.info(
      `Compressed publication file: ${fmtSize(originalSize)} → ${fmtSize(finalSize)} ` +
        `(saved ${fmtSize(originalSize - finalSize)}, ${Math.round((1 - finalSize / originalSize) * 100)}%)`
    );
  }

  return {
    path: workingPath,
    ext: workingExt,
    mimetype: workingMimetype,
    isTemp: workingIsTemp,
    compressed: workingPath !== inputPath,
    originalSize,
    finalSize,
    notes,
  };
}
