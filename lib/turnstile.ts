/**
 * Verifikasi token Cloudflare Turnstile untuk formulir publik.
 * Aktif hanya bila KEDUA key terisi, supaya deploy sebelum env dipasang tidak mematikan formulir.
 * Kalau aktif dan Cloudflare tidak bisa dihubungi, permintaan ditolak (pengunjung masih bisa lewat WhatsApp).
 */
export async function verifyTurnstile(body: unknown): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    console.warn("[turnstile] key belum diisi, verifikasi dilewati.");
    return true;
  }

  const token = (body as { turnstileToken?: unknown } | null)?.turnstileToken;
  if (typeof token !== "string" || !token || token.length > 2048) return false;

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    return ((await res.json()) as { success?: boolean }).success === true;
  } catch (err) {
    console.error("[turnstile] verifikasi gagal:", err instanceof Error ? err.message : err);
    return false;
  }
}
