import pg from "pg";
import logger from "../utils/logger.js";

// int8 (COUNT(*), SUM, bigint columns) arrives as a string by default; every
// bigint we store (counts, file sizes) fits safely in a JS number.
pg.types.setTypeParser(pg.types.builtins.INT8, (v) => (v === null ? null : Number(v)));

const isPostgresUrl = (v) => /^postgres(ql)?:\/\//i.test(String(v || ""));

/**
 * Connection string for the running API.
 *   DATABASE_URL         Supabase "Session pooler" string (IPv4 — works locally and on Render)
 *   SUPABASE_DIRECT_URL  fallback; direct host is IPv6-only, fine for local dev
 * SUPABASE_URL is Supabase's https:// API URL and is never used as a database address.
 */
export function runtimeDatabaseUrl() {
  if (isPostgresUrl(process.env.DATABASE_URL)) return process.env.DATABASE_URL;
  if (isPostgresUrl(process.env.SUPABASE_URL)) return process.env.SUPABASE_URL; // legacy setups
  if (isPostgresUrl(process.env.SUPABASE_DIRECT_URL)) return process.env.SUPABASE_DIRECT_URL;
  return null;
}

/**
 * Connection string for migrations/imports. The session pooler handles DDL and
 * advisory locks and is reachable over IPv4; the IPv6-only direct host stalled
 * on large statements, so it is only a fallback.
 */
export function migrationDatabaseUrl() {
  return runtimeDatabaseUrl();
}

/** Build pg pool options for a Supabase connection string. */
export function poolConfig(connectionString, overrides = {}) {
  if (!isPostgresUrl(connectionString)) {
    throw new Error(
      "No Postgres connection string found. Set DATABASE_URL in server/.env to the Supabase " +
        "\"Session pooler\" string (postgresql://postgres.<ref>:<password>@aws-…pooler.supabase.com:5432/postgres). " +
        "SUPABASE_URL is the https:// API URL and cannot be used to connect to the database."
    );
  }
  const sslOff = String(process.env.DATABASE_SSL).toLowerCase() === "false";
  return {
    connectionString,
    // Supabase requires TLS; its certificate chain isn't in Node's default store.
    ssl: sslOff ? false : { rejectUnauthorized: false },
    max: Number(process.env.DATABASE_POOL_MAX) || 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    statement_timeout: Number(process.env.DATABASE_STATEMENT_TIMEOUT_MS) || 15_000,
    application_name: "nssec-api",
    ...overrides,
  };
}

let pool;

/** The shared runtime pool (DATABASE_URL — the Supabase session pooler). */
export function getPool() {
  if (!pool) {
    pool = new pg.Pool(poolConfig(runtimeDatabaseUrl()));
    pool.on("error", (err) => logger.error(`Postgres pool error: ${err.message}`));
  }
  return pool;
}

/** Run one parameterised query. */
export const query = (text, params) => getPool().query(text, params);

/**
 * Run `fn(client)` inside a transaction. Commits on success, rolls back on
 * any thrown error, and always releases the connection.
 */
export async function transaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** Verify connectivity at startup (fail fast with a clear message). */
const connectDB = async () => {
  try {
    const { rows } = await query("select current_database() as db, version() as version");
    logger.info(`Supabase Postgres connected: ${rows[0].db} (${rows[0].version.split(",")[0]})`);
  } catch (err) {
    logger.error(`Supabase connection error: ${err.message}`);
    process.exit(1);
  }
};

export const closeDB = async () => {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
};

export default connectDB;
