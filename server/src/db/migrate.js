// Applies src/db/migrations/*.sql in filename order, once each.
//   npm run db:migrate
// Uses DATABASE_URL (Supabase session pooler, IPv4) — works from any network and
// on Render. Safe to run on every deploy: applied files are skipped.
import "dotenv/config";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import { poolConfig, migrationDatabaseUrl } from "../config/db.js";

const MIGRATIONS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrations");
const LOCK_ID = 727_301; // arbitrary constant: serialises concurrent migrators

export async function runMigrations({ connectionString, log = console.log } = {}) {
  const url = connectionString || migrationDatabaseUrl();
  const client = new pg.Client(poolConfig(url));
  // Surface dropped connections instead of letting the process exit silently.
  client.on("error", (err) => log(`✗ connection error: ${err.message}`));
  await client.connect();
  try {
    // pg ignores statement_timeout: 0 in its config, so lift Supabase's role default explicitly.
    await client.query("set statement_timeout = 0");
    const { rows: lock } = await client.query("select pg_try_advisory_lock($1) as ok", [LOCK_ID]);
    if (!lock[0].ok) {
      throw new Error("Another migration is already running (advisory lock held). Try again shortly.");
    }
    await client.query(`
      create table if not exists schema_migrations (
        name        text primary key,
        applied_at  timestamptz not null default now()
      )`);
    await client.query("alter table schema_migrations enable row level security");

    const { rows } = await client.query("select name from schema_migrations");
    const applied = new Set(rows.map((r) => r.name));
    const files = (await fs.readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();

    let count = 0;
    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
      log(`→ applying ${file}`);
      try {
        await client.query("begin");
        await client.query(sql);
        await client.query("insert into schema_migrations (name) values ($1)", [file]);
        await client.query("commit");
        count++;
      } catch (err) {
        await client.query("rollback").catch(() => {});
        throw new Error(`Migration ${file} failed: ${err.message}`);
      }
    }
    log(count ? `✓ ${count} migration(s) applied` : "✓ database schema is up to date");
    return count;
  } finally {
    await client.query("select pg_advisory_unlock($1)", [LOCK_ID]).catch(() => {});
    await client.end();
  }
}

// CLI entry point
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runMigrations().catch((err) => {
    console.error(`✗ ${err.message}`);
    process.exit(1);
  });
}
