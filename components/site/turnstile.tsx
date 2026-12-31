"use client";

import { useCallback, useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<void> | undefined;
function loadScript() {
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error("turnstile gagal dimuat"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Token bisa belum siap saat tombol kirim ditekan, jadi getToken menunggunya (maksimal 10 detik). */
export function useTurnstileToken() {
  const token = useRef("");
  const onToken = useCallback((t: string) => {
    token.current = t;
  }, []);
  const getToken = useCallback(async () => {
    for (let i = 0; SITE_KEY && !token.current && i < 50; i++) await new Promise((r) => setTimeout(r, 200));
    return token.current;
  }, []);
  return { onToken, getToken };
}

/** CAPTCHA tak terlihat. Token sekali pakai: ganti `key` setelah submit untuk minta yang baru. */
export function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!SITE_KEY) return;
    let id: string | undefined;
    let cancelled = false;
    onToken("");
    loadScript()
      .then(() => {
        if (cancelled || !box.current) return;
        id = window.turnstile?.render(box.current, {
          sitekey: SITE_KEY,
          appearance: "interaction-only",
          callback: (token: string) => onToken(token),
          "expired-callback": () => onToken(""),
          // Kode error dikirim sebagai "err-<kode>" supaya tercatat di log server; token asli tidak pernah berawalan itu.
          "error-callback": (code: string) => onToken(`err-${code}`),
        });
      })
      .catch(() => onToken(""));
    return () => {
      cancelled = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [onToken]);

  return SITE_KEY ? <div ref={box} /> : null;
}
