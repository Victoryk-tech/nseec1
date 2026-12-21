import { body, param } from "express-validator";

// Phone numbers as people actually type them: +234 803 123 4567, 0803-123-4567, (09) 123 4567…
const PHONE = /^\+?[\d\s()-]{7,20}$/;

// Optional text fields: an empty value is treated as "not provided" (it clears
// the field) instead of failing validation — so a form never has to be filled
// completely just to save one change.
const optionalDepartment = () =>
  body("department").optional({ values: "falsy" }).trim().isLength({ max: 100 }).withMessage("Department is too long");
const optionalPhone = () =>
  body("phone").optional({ values: "falsy" }).trim().matches(PHONE).withMessage("Enter a valid phone number");

export const createUserValidator = [
  body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
  body("email").trim().toLowerCase().isEmail().withMessage("Valid email required"),
  body("role")
    .isIn(["superAdmin", "admin", "editor", "viewer"])
    .withMessage("Invalid role"),
  optionalDepartment(),
  optionalPhone(),
];

export const updateUserValidator = [
  param("id").isMongoId().withMessage("Invalid user ID"),
  body("name").optional().trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
  body("role").optional().isIn(["superAdmin", "admin", "editor", "viewer"]).withMessage("Invalid role"),
  optionalDepartment(),
  optionalPhone(),
  body("isActive").optional().isBoolean(),
];

/** PATCH /users/me — your own profile. Every field optional; empty clears it (except name). */
export const updateMeValidator = [
  body("name").optional().trim().isLength({ min: 2, max: 100 }).withMessage("Name must be at least 2 characters"),
  optionalDepartment(),
  optionalPhone(),
];
