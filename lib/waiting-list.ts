import { z } from "zod";
import { pmsClient } from "@/lib/db/client";
import { esc, normalizePhone, saveLead } from "@/lib/leads";

// Tulis ke `waiting_list` (dibaca dashboard) + `leads` (sumber Landing Page). Struktur tabel tidak diubah.
export const waitingSchema = z.object({
  slug: z.string().trim().min(1).max(80),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(20),
  roomType: z.string().trim().min(1).max(60),
  moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  budgetMax: z.number().int().min(0).max(100_000_000).nullable().default(null),
  website: z.string().default(""), // honeypot
});
export type WaitingInput = z.infer<typeof waitingSchema>;

export type WaitingResult = { status: "created" | "duplicate" | "capped"; phone: string };

export async function saveWaiting(w: WaitingInput, propertyName: string): Promise<WaitingResult> {
  const phone = normalizePhone(w.phone);

  // leads dulu: ikut batas harian & dedup-nya; "capped" menghentikan semuanya.
  const lead = await saveLead(
    { slug: w.slug, name: w.name, phone: w.phone, roomType: w.roomType, moveInDate: w.moveInDate, message: "Daftar waiting list (kamar penuh)", website: "" },
    propertyName,
  );
  if (lead.status === "capped") return { status: "capped", phone };

  // Satu pendaftaran aktif per nomor + tipe. Cek dan simpan dalam satu perintah supaya
  // permintaan bersamaan tidak bisa lolos ganda. Route menolak tipe di luar daftar,
  // jadi maksimal per nomor = jumlah tipe kamar.
  const link = `https://wa.me/${phone}`;
  const res = await pmsClient.execute({
    sql: `INSERT INTO waiting_list (nama, nomor_whatsapp, link_whatsapp, tipe, rencana_tanggal, budget_max, status, keterangan)
          SELECT ?, ?, ?, ?, ?, ?, 'Menunggu', ?
          WHERE NOT EXISTS (
            SELECT 1 FROM waiting_list WHERE link_whatsapp = ? AND tipe = ? AND status IN ('Menunggu','Belum FU','Sudah di FU')
          )`,
    args: [w.name, "0" + phone.slice(2), link, w.roomType, w.moveInDate, w.budgetMax, `Landing Page · ${propertyName}`, link, w.roomType],
  });
  return { status: res.rowsAffected ? "created" : "duplicate", phone };
}

export function buildWaitingMessage(w: WaitingInput, phone: string, propertyName: string): string {
  const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(`${w.moveInDate}T00:00:00`));
  return [
    "⏳ <b>Waiting list baru dari Landing Page</b>",
    `🏠 ${esc(propertyName)}`,
    `👤 ${esc(w.name)}`,
    `📱 +${phone}`,
    `🛏 ${esc(w.roomType)}`,
    `📅 Rencana masuk: ${date}`,
    w.budgetMax ? `💰 Budget maks: Rp${w.budgetMax.toLocaleString("id-ID")}` : "",
  ].filter(Boolean).join("\n");
}
