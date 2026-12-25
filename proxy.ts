import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, ADMIN_SESSION_COOKIE } from "@/lib/session";

// CSP berbasis nonce. Sumber luar yang dipakai halaman: gambar/video https (Cloudinary dan URL isian admin),
// embed Google Maps, dan Cloudflare Turnstile. 'unsafe-inline' di style karena framer-motion memakai atribut style.
function contentSecurityPolicy(nonce: string) {
  const dev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "media-src 'self' https:",
    "font-src 'self'",
    "connect-src 'self' https://challenges.cloudflare.com",
    "frame-src https://www.google.com https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  // /admin/sso memverifikasi tiketnya sendiri (lihat app/admin/sso/route.ts), jadi tidak butuh sesi lebih dulu.
  if (isAdmin && pathname !== "/admin/login" && pathname !== "/admin/sso") {
    const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    if (!(await verifySessionToken(token))) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(nonce);
  // Next.js membaca nonce dari header CSP pada request lalu memasangnya di script miliknya.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Sengaja tanpa pengecualian prefetch: cek sesi admin harus jalan untuk semua permintaan.
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};
