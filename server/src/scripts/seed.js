// Creates the first super admin from SEED_SUPER_ADMIN_* in .env (idempotent).
//   npm run seed
import "dotenv/config";
import * as Users from "../repositories/userRepository.js";
import { closeDB } from "../config/db.js";
import logger from "../utils/logger.js";

const seed = async () => {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL;
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;
  const name = process.env.SEED_SUPER_ADMIN_NAME || "Super Admin";

  if (!email || !password) {
    logger.error("SEED_SUPER_ADMIN_EMAIL and SEED_SUPER_ADMIN_PASSWORD must be set in .env");
    process.exit(1);
  }

  if (await Users.getByEmail(email)) {
    logger.info(`SuperAdmin already exists: ${email}`);
    return;
  }

  await Users.create({ name, email, password, role: "superAdmin" });
  logger.info(`SuperAdmin created: ${email}`);
};

seed()
  .catch((err) => {
    logger.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(closeDB);
