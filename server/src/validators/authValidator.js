import { body } from "express-validator";

// Emails are trimmed + lower-cased only. Not normalizeEmail(): it strips dots and
// +tags from Gmail addresses, so "first.last@gmail.com" could never match its account.

export const loginValidator = [
  body("email").trim().toLowerCase().isEmail().withMessage("Valid email required"),
  body("password").notEmpty().withMessage("Password required"),
];

export const forgotPasswordValidator = [
  body("email").trim().toLowerCase().isEmail().withMessage("Valid email required"),
];

export const resetPasswordValidator = [
  body("token").notEmpty().withMessage("Reset token required"),
  body("password")
    .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("Password must contain uppercase, lowercase, and a number"),
  body("confirmPassword").custom((val, { req }) => {
    if (val !== req.body.password) throw new Error("Passwords do not match");
    return true;
  }),
];

export const changePasswordValidator = [
  // Optional here: a first-login (forced) change has no current password to give.
  // The controller requires it for every other change.
  body("currentPassword").optional({ values: "falsy" }).isString(),
  body("newPassword")
    .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("Password must contain uppercase, lowercase, and a number"),
];
