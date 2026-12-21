import { validationResult } from "express-validator";
import { badRequest } from "./response.js";

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Never echo submitted values back (they can include passwords / codes).
    const list = errors.array().map(({ msg, path, location }) => ({ msg, path, location }));
    return badRequest(res, list[0].msg, { errors: list });
  }
  next();
};
