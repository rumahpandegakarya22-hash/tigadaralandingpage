import test from "node:test";
import assert from "node:assert/strict";

test("5 percobaan per IP per 15 menit, juga saat bersamaan", async () => {
  process.env.TURSO_DATABASE_URL = ":memory:";
  process.env.TURSO_PMS_DATABASE_URL = ":memory:";
  const { client } = await import("./db/client");
  const { takeLoginAttempt, clearLoginAttempts } = await import("./login-throttle");
  await client.execute(
    "CREATE TABLE landing_login_attempts (ip TEXT PRIMARY KEY, failed_count INTEGER NOT NULL, window_start INTEGER NOT NULL)",
  );

  const serentak = await Promise.all(Array.from({ length: 20 }, () => takeLoginAttempt("a", 1000)));
  assert.equal(serentak.filter(Boolean).length, 5);
  assert.equal(await takeLoginAttempt("b", 1000), true, "IP lain tidak ikut diblokir");
  assert.equal(await takeLoginAttempt("a", 1000 + 899), false);
  assert.equal(await takeLoginAttempt("a", 1000 + 900), true, "jendela baru setelah 15 menit");
  await clearLoginAttempts("a");
  assert.equal(await takeLoginAttempt("a", 2000), true);
});
