"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle, Loader2 } from "lucide-react";
import { CtaButton } from "./cta-button";
import { Turnstile, useTurnstileToken } from "./turnstile";
import type { LandingCopy } from "@/lib/copy";

const inputCls =
  "h-11 w-full rounded-sm border border-hairline bg-canvas px-3 text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export function WaitlistForm({
  slug,
  roomType,
  moveInDate,
  whatsappLink,
  copy,
}: {
  slug: string;
  roomType: string;
  moveInDate: string;
  whatsappLink: string;
  copy: LandingCopy;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [budget, setBudget] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const { onToken, getToken } = useTurnstileToken();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/waiting-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name,
          phone,
          roomType,
          moveInDate,
          budgetMax: budget ? Number(budget.replace(/\D/g, "")) || null : null,
          website,
          turnstileToken: await getToken(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.field === "phone" ? copy.waitlist_error_phone : copy.waitlist_error_server);
        setState("idle");
        setAttempt((n) => n + 1);
        return;
      }
      setState("done");
    } catch {
      setError(copy.waitlist_error_server);
      setState("idle");
      setAttempt((n) => n + 1);
    }
  }

  if (state === "done") {
    return (
      <p className="mt-4 flex items-start gap-2 text-sm text-ink">
        <CheckCircle className="mt-0.5 size-4 shrink-0 text-green-600" aria-hidden="true" />
        {copy.waitlist_success}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="wl-name" className="text-sm font-medium text-ink">{copy.waitlist_name_label}</label>
        <input id="wl-name" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="wl-phone" className="text-sm font-medium text-ink">{copy.waitlist_phone_label}</label>
        <input id="wl-phone" required type="tel" inputMode="tel" placeholder="08xxxxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="wl-budget" className="text-sm font-medium text-ink">{copy.waitlist_budget_label}</label>
        <input id="wl-budget" inputMode="numeric" placeholder="850000" value={budget} onChange={(e) => setBudget(e.target.value)} className={inputCls} />
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" />
      <Turnstile key={attempt} onToken={onToken} />
      {error ? <p className="text-sm text-red-700 dark:text-red-300">{error}</p> : null}
      <CtaButton type="submit" variant="primary" disabled={state === "sending"}>
        {state === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {copy.waitlist_submit}
      </CtaButton>
      <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="text-center text-sm text-ink underline">
        {copy.waitlist_wa_alt}
      </a>
    </form>
  );
}
