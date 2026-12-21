import * as AuditLogs from "../repositories/auditRepository.js";
import { success, error, badRequest } from "../utils/response.js";
import { parseBulk } from "../utils/bulk.js";
import { paginate, paginatedResponse } from "../utils/pagination.js";
import logger from "../utils/logger.js";

const validDate = (v) => (v && !Number.isNaN(new Date(v).getTime()) ? v : undefined);

export const getAuditLogs = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const { data, total } = await AuditLogs.list(
      {
        userId: req.query.userId,
        action: req.query.action,
        resource: req.query.resource,
        status: req.query.status,
        search: req.query.search,
        from: validDate(req.query.from),
        to: validDate(req.query.to),
      },
      { limit, skip }
    );
    return success(res, "Audit logs retrieved", paginatedResponse(data, total, page, limit));
  } catch (err) {
    logger.error("Get audit logs error:", err);
    return error(res);
  }
};

export const getAuditStats = async (req, res) => {
  try {
    const { total, failures, logins, topActions, topUsers } = await AuditLogs.stats30d();
    return success(res, "Audit stats", { period: "30d", total, failures, logins, topActions, topUsers });
  } catch (err) {
    logger.error("Audit stats error:", err);
    return error(res);
  }
};

export const getUserActivity = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const { data, total } = await AuditLogs.listForUser(req.params.userId, { limit, skip });
    return success(res, "User activity retrieved", paginatedResponse(data, total, page, limit));
  } catch (err) {
    return error(res);
  }
};

/**
 * POST /audit/bulk-delete { ids } — superAdmin only. The deletion itself is
 * recorded as a new audit entry, so removing logs never goes unnoticed.
 */
export const bulkDeleteAuditLogs = async (req, res) => {
  const { ids, error: invalid } = parseBulk({ ...req.body, action: "delete" }, ["delete"]);
  if (invalid) return badRequest(res, invalid);
  try {
    const count = await AuditLogs.bulkDelete(ids);
    await AuditLogs.create({
      userId: req.user._id, userName: req.user.name, userEmail: req.user.email, userRole: req.user.role,
      action: "BULK_ACTION", resource: "audit", details: { operation: "delete", count, ids: ids.slice(0, 50) },
      ipAddress: req.ip, userAgent: req.headers["user-agent"],
    });
    return success(res, `${count} log entr${count === 1 ? "y" : "ies"} deleted`, { count });
  } catch (err) {
    logger.error("Bulk delete audit error:", err);
    return error(res);
  }
};
