import * as Users from "../repositories/userRepository.js";
import * as Notifications from "../repositories/notificationRepository.js";
import logger from "./logger.js";

export const notifyUser = async (userId, data) => {
  if (!userId) return;
  try {
    await Notifications.createForRecipients([String(userId)], data);
  } catch (err) {
    logger.error("notifyUser failed:", err.message);
  }
};

export const notifyRoles = async (roles, data, excludeUserId = null) => {
  try {
    const ids = await Users.activeIdsByRoles(roles, excludeUserId);
    await Notifications.createForRecipients(ids, data);
  } catch (err) {
    logger.error("notifyRoles failed:", err.message);
  }
};
