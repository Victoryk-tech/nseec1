import { query } from "../config/db.js";
import * as Users from "../repositories/userRepository.js";
import * as Subscribers from "../repositories/subscriberRepository.js";
import * as Contacts from "../repositories/contactRepository.js";
import * as AuditLogs from "../repositories/auditRepository.js";
import { success, error } from "../utils/response.js";
import logger from "../utils/logger.js";

/** Publication, M&E and content totals in one round-trip. */
async function contentStats() {
  const { rows } = await query(`
    select
      (select count(*) from publications)::int                                  as publications,
      (select coalesce(sum(download_count), 0) from publications)::int          as publication_downloads,
      (select count(*) from mande_submissions)::int                             as mande,
      (select count(*) from mande_submissions where status = 'pending')::int    as mande_pending,
      (select count(*) from posts where type = 'news' and status = 'published')::int          as news,
      (select count(*) from posts where type = 'press-release' and status = 'published')::int as press`);
  return rows[0];
}

export const getDashboardStats = async (req, res) => {
  try {
    const [totalUsers, activeUsers, subs, contacts, content, recentActivity, subscriberGrowth] = await Promise.all([
      Users.count(),
      Users.count({ isActive: true }),
      Subscribers.stats(),
      Contacts.stats(),
      contentStats(),
      AuditLogs.recent(15),
      Subscribers.growthLast7Days(),
    ]);

    return success(res, "Dashboard stats retrieved", {
      users: { total: totalUsers, active: activeUsers },
      subscribers: {
        total: subs.total,
        active: subs.active,
        newThisMonth: subs.last_30_days,
        growth: subscriberGrowth,
      },
      contacts: {
        total: contacts.total,
        newThisWeek: contacts.new_this_week,
        unread: contacts.new,
        unreplied: contacts.new, // legacy key
      },
      publications: { total: content.publications, downloads: content.publication_downloads },
      mande: { total: content.mande, pending: content.mande_pending },
      posts: { news: content.news, press: content.press },
      recentActivity,
    });
  } catch (err) {
    logger.error("Dashboard stats error:", err);
    return error(res);
  }
};
