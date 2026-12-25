import test from "node:test";
import assert from "node:assert/strict";

test("satu nomor hanya bisa satu pendaftaran aktif per tipe, juga saat bersamaan", async () => {
  process.env.TURSO_DATABASE_URL = ":memory:";
  process.env.TURSO_PMS_DATABASE_URL = ":memory:";
  const { pmsClient } = await import("./db/client");
  const { saveWaiting, waitingSchema } = await import("./waiting-list");

  await pmsClient.execute(
    "CREATE TABLE leads (id INTEGER PRIMARY KEY, tanggal, nama_leads, no_hp_wa, sumber_leads, platform, kamar_dicari, checkin_rencana, status_leads, tindak_lanjut, pic, keterangan)",
  );
  await pmsClient.execute(
    "CREATE TABLE waiting_list (id INTEGER PRIMARY KEY, nama, nomor_whatsapp, link_whatsapp, tipe, rencana_tanggal, budget_max, status, keterangan)",
  );

  const daftar = (roomType: string) =>
    saveWaiting(waitingSchema.parse({ slug: "s", name: "Uji", phone: "081200000001", roomType, moveInDate: "2027-01-01" }), "P");

  const hasil = await Promise.all([daftar("A"), daftar("A"), daftar("A"), daftar("B")]);
  assert.equal(hasil.filter((h) => h.status === "created").length, 2);
});
