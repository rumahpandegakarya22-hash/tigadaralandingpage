import { client } from "@/lib/db/client";

export const MAX_ATTEMPTS = 5;
const WINDOW_SECONDS = 15 * 60;

/**
 * Catat satu percobaan login dan jawab apakah masih boleh. Dihitung SEBELUM password dicek
 * dalam satu perintah SQL, jadi permintaan bersamaan tidak bisa menyelinap.
 */
export async function takeLoginAttempt(ip: string, now = Math.floor(Date.now() / 1000)): Promise<boolean> {
  const expired = now - WINDOW_SECONDS;
  const res = await client.execute({
    sql: `INSERT INTO landing_login_attempts (ip, failed_count, window_start) VALUES (?, 1, ?)
          ON CONFLICT(ip) DO UPDATE SET
            failed_count = CASE WHEN window_start <= ? THEN 1 ELSE failed_count + 1 END,
            window_start = CASE WHEN window_start <= ? THEN excluded.window_start ELSE window_start END
          RETURNING failed_count`,
    args: [ip, now, expired, expired],
  });
  return Number(res.rows[0].failed_count) <= MAX_ATTEMPTS;
}

export async function clearLoginAttempts(ip: string) {
  await client.execute({ sql: "DELETE FROM landing_login_attempts WHERE ip = ?", args: [ip] });
}
