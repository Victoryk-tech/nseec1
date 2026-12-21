import * as MandE from "../repositories/mandERepository.js";
import { uploadToCloudinary } from "../config/cloudinary.js";
import { sendMandEConfirmationEmail } from "../emails/services/mandEEmail.js";
import { deliverMandEToInbox } from "../emails/services/adminInbox.js";
import { notifyRoles } from "../utils/notificationHelper.js";
import { success, created, error, badRequest, notFound } from "../utils/response.js";
import logger from "../utils/logger.js";

// ── POST /api/v1/mande/submit ─────────────────────────────────────────────
export const submitWebForm = async (req, res) => {
  try {
    const body = req.body;

    if (!body.schoolName?.trim()) {
      return badRequest(res, "School name is required");
    }

    // Only known form fields are stored; admin fields (status, reviewer …) can't be set by submitters.
    const submission = await MandE.createWeb(body);

    // Send emails (non-blocking)
    const emailData = {
      schoolName: submission.schoolName,
      schoolEmail: submission.schoolEmail,
      state: submission.state,
      submissionType: "web",
      submissionId: String(submission._id),
    };

    sendMandEConfirmationEmail(emailData).catch((e) => logger.error("M&E confirmation email failed", e));
    deliverMandEToInbox(submission._id); // full details to the NSSEC inbox (tracked + retried)

    notifyRoles(["superAdmin", "admin"], {
      type: "MANDE_SUBMITTED",
      title: "New M&E Submission",
      message: `${submission.schoolName} (${submission.state || "N/A"}) submitted a web M&E form`,
      link: "/dashboard/mande",
      resource: "mande",
      resourceId: String(submission._id),
    }).catch(() => {});

    return created(res, "M&E form submitted successfully", {
      submissionId: submission._id,
      schoolName: submission.schoolName,
    });
  } catch (err) {
    logger.error("submitWebForm error", err);
    return error(res, "Failed to submit M&E form. Please try again.");
  }
};

// ── POST /api/v1/mande/submit-pdf ─────────────────────────────────────────
export const submitPdf = async (req, res) => {
  try {
    const { schoolName, schoolEmail, state, evaluatorName } = req.body;

    if (!schoolName?.trim()) {
      return badRequest(res, "School name is required");
    }
    if (!req.file) {
      return badRequest(res, "PDF file is required");
    }
    // The declared mimetype is client-controlled — check the actual bytes too.
    if (req.file.mimetype !== "application/pdf" || req.file.buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
      return badRequest(res, "Only PDF files are accepted");
    }

    let pdfUrl = "";
    let pdfCloudinaryId = "";

    try {
      const result = await uploadToCloudinary(req.file.buffer, {
        folder: "nssec/mande-submissions",
        resource_type: "raw",
        format: "pdf",
        public_id: `mande_${Date.now()}_${schoolName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 60)}`,
      });
      pdfUrl = result.secure_url;
      pdfCloudinaryId = result.public_id;
    } catch (uploadErr) {
      logger.error("Cloudinary PDF upload failed", uploadErr);
      return error(res, "Failed to upload PDF. Please try again.");
    }

    const submission = await MandE.createPdf({
      schoolName: schoolName.trim(),
      schoolEmail: schoolEmail?.trim()?.toLowerCase() || "",
      state: state?.trim() || "",
      evaluatorName: evaluatorName?.trim() || "",
      pdfUrl,
      pdfCloudinaryId,
    });

    const emailData = {
      schoolName: submission.schoolName,
      schoolEmail: submission.schoolEmail,
      state: submission.state,
      submissionType: "pdf",
      submissionId: String(submission._id),
    };

    sendMandEConfirmationEmail(emailData).catch((e) => logger.error("M&E PDF confirmation email failed", e));
    deliverMandEToInbox(submission._id); // full details to the NSSEC inbox (tracked + retried)

    notifyRoles(["superAdmin", "admin"], {
      type: "MANDE_SUBMITTED",
      title: "New M&E PDF Submission",
      message: `${submission.schoolName} (${submission.state || "N/A"}) uploaded a PDF M&E form`,
      link: "/dashboard/mande",
      resource: "mande",
      resourceId: String(submission._id),
    }).catch(() => {});

    return created(res, "M&E PDF submitted successfully", {
      submissionId: submission._id,
      schoolName: submission.schoolName,
      pdfUrl,
    });
  } catch (err) {
    logger.error("submitPdf error", err);
    return error(res, "Failed to submit M&E PDF. Please try again.");
  }
};

// ── GET /api/v1/mande (admin) ─────────────────────────────────────────────
export const listSubmissions = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const { status, state, type, search } = req.query;

    const { data: submissions, total } = await MandE.list({ status, state, type, search }, { limit, skip });

    return success(res, "Submissions retrieved", {
      submissions,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    logger.error("listSubmissions error", err);
    return error(res, "Failed to retrieve submissions");
  }
};

// ── GET /api/v1/mande/:id (admin) ─────────────────────────────────────────
export const getSubmission = async (req, res) => {
  try {
    const submission = await MandE.getById(req.params.id);
    if (!submission) return notFound(res, "Submission not found");
    return success(res, "Submission retrieved", { submission });
  } catch (err) {
    logger.error("getSubmission error", err);
    return error(res, "Failed to retrieve submission");
  }
};

// ── PATCH /api/v1/mande/:id/status (admin) ────────────────────────────────
export const updateSubmissionStatus = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    const allowed = ["pending", "reviewed", "archived"];
    if (!allowed.includes(status)) {
      return badRequest(res, `Status must be one of: ${allowed.join(", ")}`);
    }

    const submission = await MandE.updateStatus(req.params.id, {
      status,
      adminNotes,
      reviewedBy: req.user?._id,
    });

    if (!submission) return notFound(res, "Submission not found");
    return success(res, "Status updated", { submission });
  } catch (err) {
    logger.error("updateSubmissionStatus error", err);
    return error(res, "Failed to update submission status");
  }
};
