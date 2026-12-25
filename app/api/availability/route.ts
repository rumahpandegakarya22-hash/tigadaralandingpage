import { NextRequest, NextResponse } from "next/server";
import { getAvailability, getKamarTypes } from "@/lib/data";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const tipe_kamar = searchParams.get("tipe_kamar");
  const check_in_date = searchParams.get("check_in_date");

  if (!tipe_kamar || !check_in_date) {
    return NextResponse.json({ error: "Parameter tidak lengkap" }, { status: 400 });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(check_in_date)) {
    return NextResponse.json({ error: "Format tanggal tidak valid" }, { status: 400 });
  }

  try {
    // Tipe di luar daftar ditolak dulu, supaya tidak bisa membuat entri cache/query baru sesukanya.
    if (!(await getKamarTypes()).includes(tipe_kamar)) {
      return NextResponse.json({ error: "Tipe kamar tidak dikenal" }, { status: 400 });
    }
    const { available, total } = await getAvailability(tipe_kamar);
    return NextResponse.json({ available, total, tipe_kamar, check_in_date });
  } catch (err) {
    console.error("Availability check error:", err);
    return NextResponse.json({ error: "Gagal mengecek ketersediaan" }, { status: 500 });
  }
}
