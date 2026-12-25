import { z } from "zod";

/** URL isian admin yang tampil di halaman publik: hanya https. */
export const httpsUrl = (message: string) => z.url({ protocol: /^https$/, error: message });

/** Embed peta dibatasi ke Google Maps (sama dengan frame-src di proxy.ts). */
export const mapsEmbed = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "www.google.com" && url.pathname.startsWith("/maps/");
  } catch {
    return false;
  }
}, "URL embed maps harus dari https://www.google.com/maps/");
