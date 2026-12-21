import crypto from "crypto";
import bcrypt from "bcryptjs";
import * as Users from "../repositories/userRepository.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generatePasswordResetToken,
  verifyPasswordResetToken,
  generateMfaSessionToken,
  verifyMfaSessionToken,
} from "../utils/jwt.js";
import { success, error, unauthorized, badRequest, notFound } from "../utils/response.js";
import { sendPasswordResetEmail, sendPasswordChangedEmail } from "../emails/services/passwordResetEmail.js";
import { sendMfaCodeEmail } from "../emails/services/mfaEmail.js";
import { createAuditLog } from "../middleware/audit.js";
import { notifyRoles, notifyUser } from "../utils/notificationHelper.js";
import logger from "../utils/logger.js";

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  // "strict" when the dashboard and API share a site (nssec.gov.ng + api.nssec.gov.ng).
  // If the API lives on another domain (e.g. *.onrender.com) set COOKIE_SAMESITE=none.
  sameSite: ["strict", "lax", "none"].includes(process.env.COOKIE_SAMESITE) ? process.env.COOKIE_SAMESITE : "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

const COOKIE_OPTS_LONG = {
  ...COOKIE_OPTS,
  maxAge: 14 * 24 * 60 * 60 * 1000,
};

const getClientInfo = (req) => ({
  ipAddress: req.ip || req.connection?.remoteAddress,
  userAgent: req.headers["user-agent"],
});

// Compared against when the email is unknown, so "no such user" takes as long
// as "wrong password" and response timing can't be used to find staff emails.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), 12);

// 6-digit one-time code from a cryptographically secure source.
const generateMfaCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
const MFA_CODE_TTL_MS = 5 * 60 * 1000;
const MFA_RESEND_COOLDOWN_MS = 30 * 1000;

/** Create, store (hashed) and email a fresh code. Returns true if the email went out. */
async function issueMfaCode(user) {
  const code = generateMfaCode();
  await Users.setMfaCode(user._id, await bcrypt.hash(code, 10), new Date(Date.now() + MFA_CODE_TTL_MS));
  try {
    await sendMfaCodeEmail({ name: user.name, email: user.email, code });
    logger.info(`[AUTH] Verification code emailed to ${user.email}`);
    return true;
  } catch (err) {
    logger.error(`[AUTH] Could not email verification code to ${user.email}: ${err.message}`);
    return false;
  }
}

/** Only what the verification screen needs before the user is fully signed in. */
const pendingUser = (u) => ({ _id: u._id, id: u._id, name: u.name, email: u.email });

/**
 * Step 1 of 2 — email + password. On success a 6-digit code is emailed and the
 * client receives a short-lived `mfaSession`; no access/refresh token is issued
 * until the code is verified in step 2.
 */
export const login = async (req, res) => {
  const { email, password } = req.body;
  const { ipAddress, userAgent } = getClientInfo(req);

  try {
    const record = await Users.getByEmailWithHash(email);
    const user = record?.user;
    if (!user) {
      await bcrypt.compare(String(password || ""), DUMMY_HASH);
      logger.warn(`[AUTH] Login failed: no account for "${email}"`);
      await createAuditLog({
        action: "FAILED_LOGIN", resource: "auth",
        details: { email }, ipAddress, userAgent,
        status: "failure", errorMessage: "User not found",
      });
      return unauthorized(res, "Invalid credentials");
    }

    const isValid = await bcrypt.compare(String(password || ""), record.passwordHash);

    // Only reveal "deactivated" to someone who knows the password.
    if (isValid && !user.isActive) {
      await createAuditLog({
        userId: user._id, userName: user.name, userEmail: user.email, userRole: user.role,
        action: "FAILED_LOGIN", resource: "auth", ipAddress, userAgent,
        status: "failure", errorMessage: "Account deactivated",
      });
      return unauthorized(res, "Your account has been deactivated. Contact your administrator.");
    }

    if (!isValid) {
      await createAuditLog({
        userId: user._id, userName: user.name, userEmail: user.email, userRole: user.role,
        action: "FAILED_LOGIN", resource: "auth", ipAddress, userAgent,
        status: "failure", errorMessage: "Wrong password",
      });

      await notifyRoles(["superAdmin"], {
        type: "FAILED_LOGIN",
        title: "Failed Login Attempt",
        message: `Failed login attempt for ${user.name} (${user.email}) — wrong password`,
        link: "/dashboard/audit",
        actorName: user.name,
        actorRole: user.role,
        resource: "auth",
        resourceId: String(user._id),
      }, user._id);

      return unauthorized(res, "Invalid credentials");
    }

    const codeSent = await issueMfaCode(user);
    const mfaSession = generateMfaSessionToken({ id: user._id });
    logger.info(`[AUTH] Password OK for ${user.email} — awaiting email code`);

    return success(
      res,
      codeSent
        ? `We sent a 6-digit code to ${user.email}.`
        : "We couldn't send your code just now. Please use \"Resend Code\".",
      { requiresMfa: true, mfaSession, codeSent, user: pendingUser(user) }
    );
  } catch (err) {
    logger.error("Login error:", err);
    return error(res);
  }
};

/** Resend the email code for a pending login (throttled). */
export const sendMfaCode = async (req, res) => {
  const { mfaSession } = req.body;
  if (!mfaSession) return badRequest(res, "MFA session required");

  try {
    const decoded = verifyMfaSessionToken(mfaSession);
    const user = await Users.getById(decoded.id);
    if (!user || !user.isActive) return unauthorized(res, "Invalid session");

    const current = await Users.getMfaCode(user._id);
    if (current?.sentAt && Date.now() - new Date(current.sentAt).getTime() < MFA_RESEND_COOLDOWN_MS) {
      return error(res, "Please wait a few seconds before requesting another code.", 429);
    }

    const sent = await issueMfaCode(user);
    if (!sent) return error(res, "We couldn't send the code. Please try again in a moment.", 503);
    return success(res, "Verification code sent to your email");
  } catch (err) {
    if (err.name === "TokenExpiredError") return unauthorized(res, "Session expired. Please log in again.");
    if (err.name === "JsonWebTokenError") return unauthorized(res, "Invalid session");
    logger.error("Send MFA code error:", err);
    return error(res);
  }
};

/** Step 2 of 2 — verify the emailed code, then issue the session. */
export const verifyMfa = async (req, res) => {
  const { mfaSession, code, remember = false } = req.body;
  const { ipAddress, userAgent } = getClientInfo(req);

  if (!mfaSession || !code) return badRequest(res, "Session and code required");

  try {
    const decoded = verifyMfaSessionToken(mfaSession);
    const user = await Users.getById(decoded.id);
    if (!user || !user.isActive) return unauthorized(res, "Invalid session");

    const mfa = await Users.getMfaCode(user._id);
    if (!mfa?.code || !mfa?.expires) {
      return badRequest(res, "No active code. Please request a new code.");
    }
    if (new Date() > new Date(mfa.expires)) {
      await Users.clearMfaCode(user._id);
      return badRequest(res, "Code has expired. Please request a new one.");
    }

    const isValid = /^\d{6}$/.test(String(code)) && (await bcrypt.compare(String(code), mfa.code));
    if (!isValid) {
      const left = await Users.recordFailedMfaAttempt(user._id);
      await createAuditLog({
        userId: user._id, userName: user.name, userEmail: user.email, userRole: user.role,
        action: "FAILED_LOGIN", resource: "auth", ipAddress, userAgent,
        status: "failure", errorMessage: "Wrong verification code",
      });
      return unauthorized(
        res,
        left > 0
          ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`
          : "Too many incorrect attempts. Please request a new code."
      );
    }

    // One-time: burn the code so it can't be replayed.
    await Users.clearMfaCode(user._id);

    const payload = { id: user._id, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await Users.addRefreshToken(user._id, refreshToken, userAgent);
    const loggedIn = await Users.recordLogin(user._id);

    res.cookie("refreshToken", refreshToken, remember ? COOKIE_OPTS_LONG : COOKIE_OPTS);

    await createAuditLog({
      userId: user._id, userName: user.name, userEmail: user.email, userRole: user.role,
      action: "LOGIN", resource: "auth", ipAddress, userAgent,
    });

    // Notify superAdmins of successful login (skip if the user IS a superAdmin)
    if (user.role !== "superAdmin") {
      await notifyRoles(["superAdmin"], {
        type: "LOGIN",
        title: "Staff Login",
        message: `${user.name} (${user.role}) logged into the dashboard`,
        link: "/dashboard/audit",
        actorId: user._id,
        actorName: user.name,
        actorRole: user.role,
        resource: "auth",
        resourceId: String(user._id),
      });
    }

    logger.info(`[AUTH] Login complete for ${user.email}`);
    return success(res, "Login successful", {
      accessToken,
      user: loggedIn,
      requiresPasswordChange: user.requiresPasswordChange || false,
    });
  } catch (err) {
    if (err.name === "TokenExpiredError") return unauthorized(res, "Session expired. Please log in again.");
    if (err.name === "JsonWebTokenError") return unauthorized(res, "Invalid session");
    logger.error("Verify MFA error:", err);
    return error(res);
  }
};

export const refresh = async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) return unauthorized(res, "No refresh token");

  try {
    const decoded = verifyRefreshToken(token);
    const user = await Users.getById(decoded.id);
    if (!user || !user.isActive) return unauthorized(res, "User not found");

    const stored = await Users.findRefreshToken(user._id, token);
    if (!stored) return unauthorized(res, "Invalid refresh token");

    const newAccess = generateAccessToken({ id: user._id, role: user.role });
    const newRefresh = generateRefreshToken({ id: user._id, role: user.role });

    // Atomic swap: if two tabs refresh at once, only one wins.
    const rotated = await Users.rotateRefreshToken(user._id, token, newRefresh, stored.device);
    if (!rotated) return unauthorized(res, "Invalid refresh token");

    res.cookie("refreshToken", newRefresh, COOKIE_OPTS);
    return success(res, "Token refreshed", { accessToken: newAccess });
  } catch {
    return unauthorized(res, "Invalid or expired refresh token");
  }
};

export const logout = async (req, res) => {
  const token = req.cookies?.refreshToken;
  const { ipAddress, userAgent } = getClientInfo(req);

  try {
    if (token && req.user) {
      await Users.removeRefreshToken(req.user._id, token);
    }

    res.clearCookie("refreshToken", {
      httpOnly: true, secure: COOKIE_OPTS.secure,
      sameSite: COOKIE_OPTS.sameSite, path: "/",
    });

    if (req.user) {
      await createAuditLog({
        userId: req.user._id, userName: req.user.name, userEmail: req.user.email, userRole: req.user.role,
        action: "LOGOUT", resource: "auth", ipAddress, userAgent,
      });
    }

    return success(res, "Logged out successfully");
  } catch (err) {
    logger.error("Logout error:", err);
    return error(res);
  }
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;
  const { ipAddress, userAgent } = getClientInfo(req);

  try {
    const user = await Users.getByEmail(email);
    if (!user || !user.isActive) return success(res, "If that email exists, a reset link has been sent.");

    const token = generatePasswordResetToken({ id: user._id });
    const resetUrl = `${process.env.DASHBOARD_URL}/staff-portal/reset-password?token=${token}`;

    // Send in the background: awaiting it would make known emails respond
    // noticeably slower than unknown ones (account enumeration by timing).
    sendPasswordResetEmail({ name: user.name, email: user.email, resetUrl })
      .catch((e) => logger.error(`Password reset email failed: ${e.message}`));
    await createAuditLog({
      userId: user._id, userName: user.name, userEmail: user.email, userRole: user.role,
      action: "PASSWORD_RESET_REQUEST", resource: "auth", ipAddress, userAgent,
    });

    return success(res, "If that email exists, a reset link has been sent.");
  } catch (err) {
    logger.error("Forgot password error:", err);
    return error(res);
  }
};

export const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  const { ipAddress, userAgent } = getClientInfo(req);

  try {
    const decoded = verifyPasswordResetToken(token);
    const existing = await Users.getById(decoded.id);
    if (!existing) return badRequest(res, "Invalid or expired reset token");
    // One use only: a link issued before the last password change is dead.
    if (existing.passwordChangedAt && decoded.iat * 1000 < new Date(existing.passwordChangedAt).getTime() - 1000) {
      return badRequest(res, "This reset link has already been used. Please request a new one.");
    }

    // A reset also signs out every existing session.
    const user = await Users.setPassword(existing._id, password, { endSessions: true });

    // The password is already changed; a failed confirmation email must not turn that into an error.
    await sendPasswordChangedEmail({ name: user.name, email: user.email }).catch((e) =>
      logger.error(`Password-changed email failed: ${e.message}`)
    );
    await createAuditLog({
      userId: user._id, userName: user.name, userEmail: user.email, userRole: user.role,
      action: "PASSWORD_CHANGED", resource: "auth", ipAddress, userAgent,
    });

    await notifyRoles(["superAdmin"], {
      type: "PASSWORD_CHANGED",
      title: "Password Reset",
      message: `${user.name} reset their password via the forgot password flow`,
      link: "/dashboard/audit",
      actorId: user._id, actorName: user.name, actorRole: user.role,
      resource: "auth", resourceId: String(user._id),
    }, user._id);

    return success(res, "Password reset successfully. Please log in.");
  } catch (err) {
    if (err.name === "TokenExpiredError") return badRequest(res, "Reset link has expired. Please request a new one.");
    if (err.name === "JsonWebTokenError") return badRequest(res, "Invalid reset token");
    logger.error("Reset password error:", err);
    return error(res);
  }
};

export const getMe = async (req, res) => {
  return success(res, "Profile retrieved", { user: req.user });
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const { ipAddress, userAgent } = getClientInfo(req);

  try {
    // First-login forced change: skip current password check if requiresPasswordChange is true
    if (!req.user.requiresPasswordChange) {
      if (!currentPassword) return badRequest(res, "Current password required");
      const isValid = await Users.verifyPassword(req.user._id, currentPassword);
      if (!isValid) return badRequest(res, "Current password is incorrect");
    }

    const user = await Users.setPassword(req.user._id, newPassword);

    // The password is already changed; a failed confirmation email must not turn that into an error.
    await sendPasswordChangedEmail({ name: user.name, email: user.email }).catch((e) =>
      logger.error(`Password-changed email failed: ${e.message}`)
    );
    await createAuditLog({
      userId: user._id, userName: user.name, userEmail: user.email, userRole: user.role,
      action: "PASSWORD_CHANGED", resource: "auth", ipAddress, userAgent,
    });

    // Notify superAdmins when any staff changes their password
    if (user.role !== "superAdmin") {
      await notifyRoles(["superAdmin"], {
        type: "PASSWORD_CHANGED",
        title: "Staff Password Changed",
        message: `${user.name} (${user.role}) changed their account password`,
        link: "/dashboard/audit",
        actorId: user._id, actorName: user.name, actorRole: user.role,
        resource: "auth", resourceId: String(user._id),
      });
    }

    return success(res, "Password changed successfully");
  } catch (err) {
    logger.error("Change password error:", err);
    return error(res);
  }
};
