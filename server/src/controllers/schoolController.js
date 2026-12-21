import * as Schools from "../repositories/schoolRepository.js";
import { success, created, error, notFound, badRequest } from "../utils/response.js";
import { paginate, paginatedResponse } from "../utils/pagination.js";
import logger from "../utils/logger.js";

const sendError = (res, err, fallback) => {
  if (err.status === 400) return badRequest(res, err.message);
  logger.error(`${fallback}:`, err);
  return error(res, fallback);
};

export const listSchools = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const isAdmin = !!req.user;
    const { data, total } = await Schools.list(
      {
        state: req.query.state,
        ownership: req.query.ownership,
        search: req.query.search?.slice(0, 100),
        status: isAdmin ? req.query.status : "active",
      },
      { limit, skip }
    );
    return success(res, "Schools retrieved", paginatedResponse(data, total, page, limit));
  } catch (err) {
    return sendError(res, err, "Failed to load schools");
  }
};

export const listStates = async (_req, res) => {
  try {
    return success(res, "States retrieved", { states: await Schools.states() });
  } catch (err) {
    return sendError(res, err, "Failed to load states");
  }
};

export const createSchool = async (req, res) => {
  try {
    return created(res, "School added", { school: await Schools.create(req.body) });
  } catch (err) {
    return sendError(res, err, "Failed to add school");
  }
};

export const updateSchool = async (req, res) => {
  try {
    const school = await Schools.update(req.params.id, req.body);
    if (!school) return notFound(res, "School not found");
    return success(res, "School saved", { school });
  } catch (err) {
    return sendError(res, err, "Failed to save school");
  }
};

export const deleteSchool = async (req, res) => {
  try {
    if (!(await Schools.remove(req.params.id))) return notFound(res, "School not found");
    return success(res, "School deleted");
  } catch (err) {
    return sendError(res, err, "Failed to delete school");
  }
};

/** POST { schools: [{ name, state, lga, type, ownership, … }] } — max 2000 per request. */
export const importSchools = async (req, res) => {
  try {
    const rows = Array.isArray(req.body?.schools) ? req.body.schools : null;
    if (!rows?.length) return badRequest(res, "Provide a non-empty `schools` array");
    if (rows.length > 2000) return badRequest(res, "Import at most 2000 schools at a time");
    const result = await Schools.bulkCreate(rows);
    return created(res, `${result.created} school(s) imported`, result);
  } catch (err) {
    return sendError(res, err, "Import failed");
  }
};
