import { NextRequest, NextResponse } from "next/server";
import { verifyTurnstile } from "@/lib/turnstile";
import { getAllProperties, getKamarTypes } from "@/lib/data";
import { notifyTelegram } from "@/lib/leads";
import { buildWaitingMessage, saveWaiting, waitingSchema } from "@/lib/waiting-list";

export async function POST(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID" }, { status: 400 });
  }

  const parsed = waitingSchema.safeParse(raw);
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0] ?? "");
    return NextResponse.json({ error: "INVALID", field }, { status: 400 });
  }
  const w = parsed.data;
  if (w.website) return NextResponse.json({ ok: true });
  if (!(await verifyTurnstile(raw))) return NextResponse.json({ error: "CAPTCHA" }, { status: 403 });

  const property = (await getAllProperties()).find((p) => p.slug === w.slug);
  if (!property) return NextResponse.json({ error: "INVALID", field: "slug" }, { status: 400 });

  try {
    if (!(await getKamarTypes()).includes(w.roomType)) {
      return NextResponse.json({ error: "INVALID", field: "roomType" }, { status: 400 });
    }

    const saved = await saveWaiting(w, property.name);
    if (saved.status === "capped") return NextResponse.json({ error: "BUSY" }, { status: 429 });
    if (saved.status === "created") {
      await notifyTelegram(buildWaitingMessage(w, saved.phone, property.name), saved.phone);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "PHONE_INVALID") {
      return NextResponse.json({ error: "INVALID", field: "phone" }, { status: 400 });
    }
    console.error("[waiting-list] gagal menyimpan:", err);
    return NextResponse.json({ error: "SERVER" }, { status: 500 });
  }
}
