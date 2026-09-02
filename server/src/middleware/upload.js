import multer from "multer";
import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { badRequest } from "../utils/response.js";

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

// Dedicated temp directory for disk-based uploads (large files that need
// compression before their final size can be known — see uploadFieldsToDisk
// below). Files land here, get processed, then MUST be deleted by the
// controller once it's done with them.
export const UPLOAD_TMP_DIR = path.join(os.tmpdir(), "nssec-uploads");
fs.mkdirSync(UPLOAD_TMP_DIR, { recursive: true });

const ALLOWED_TYPES = {
  image: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"],
  video: ["video/mp4", "video/webm", "video/mpeg", "video/quicktime"],
  document: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  audio: ["audio/mpeg", "audio/wav", "audio/ogg"],
};

const ALL_ALLOWED = Object.values(ALLOWED_TYPES).flat();

const storage = multer.memoryStorage();

const fileFilter = (allowedMimes) => (req, file, cb) => {
  const mimes = allowedMimes || ALL_ALLOWED;
  if (mimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} not allowed`), false);
  }
};

export const uploadSingle = (fieldName = "file", allowedMimes) =>
  multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: fileFilter(allowedMimes),
  }).single(fieldName);

export const uploadMultiple = (fieldName = "files", maxCount = 10, allowedMimes) =>
  multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: fileFilter(allowedMimes),
  }).array(fieldName, maxCount);

export const uploadFields = (fields, allowedMimes, maxFileSize = MAX_FILE_SIZE) =>
  multer({
    storage,
    limits: { fileSize: maxFileSize },
    fileFilter: fileFilter(allowedMimes),
  }).fields(fields);

// Disk-backed variant for large files (e.g. publications) — writes straight
// to a temp file on disk instead of buffering the whole upload in RAM.
// req.files.<field>[0].path points at the temp file; the controller is
// responsible for deleting it once done (compression + cloud upload).
const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_TMP_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`);
  },
});

export const uploadFieldsToDisk = (fields, allowedMimes, maxFileSize = MAX_FILE_SIZE) =>
  multer({
    storage: diskStorage,
    limits: { fileSize: maxFileSize },
    fileFilter: fileFilter(allowedMimes),
  }).fields(fields);

export const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return badRequest(res, "File too large to upload, even before compression.");
    }
    return badRequest(res, err.message);
  }
  if (err?.message?.includes("not allowed")) {
    return badRequest(res, err.message);
  }
  next(err);
};
