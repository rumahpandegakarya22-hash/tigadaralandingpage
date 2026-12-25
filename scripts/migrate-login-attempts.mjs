// Migration idempoten: tabel landing_login_attempts (pembatas login admin). Tabel lain tidak disentuh.
// Jalankan: node scripts/migrate-login-attempts.mjs
import { createClient } from "@libsql/client";
import { readFileSync } from "node:fs";

for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
  const i = line.indexOf("=");
  if (i === -1 || line.trim().startsWith("#")) continue;
  const key = line.slice(0, i).trim();
  if (!process.env[key]) process.env[key] = line.slice(i + 1).trim();
}

const c = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

await c.execute(`
  CREATE TABLE IF NOT EXISTS landing_login_attempts (
    ip TEXT PRIMARY KEY NOT NULL,
    failed_count INTEGER NOT NULL,
    window_start INTEGER NOT NULL
  )
`);
const cols = await c.execute("PRAGMA table_info(landing_login_attempts)");
console.log("landing_login_attempts: OK, kolom:", cols.rows.map((r) => r.name).join(", "));
