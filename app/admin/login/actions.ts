"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearLoginAttempts, takeLoginAttempt } from "@/lib/login-throttle";
import { createAdminSession } from "@/lib/session";

export type LoginState = { error?: string } | undefined;

export async function loginAction(_state: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");

  // Di Vercel header ini ditimpa platform. Kalau pindah server sendiri, pakai header dari proxy tepercaya
  // (mis. cf-connecting-ip di belakang Cloudflare), karena x-forwarded-for bisa dipalsukan.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

  let allowed: boolean;
  try {
    allowed = await takeLoginAttempt(ip);
  } catch (err) {
    console.error("[login] pembatas login gagal (sudah migrasi?):", err instanceof Error ? err.message : err);
    return { error: "Login password sedang tidak tersedia. Masuk lewat dashboard." };
  }
  if (!allowed) return { error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." };

  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return { error: "Password salah." };
  }

  await clearLoginAttempts(ip);
  await createAdminSession();
  redirect("/admin");
}
