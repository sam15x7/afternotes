"use client";
import { useEffect, useRef, useState } from "react";
import { ArchPhoto } from "./fx/ArchPhoto";
import { Reveal } from "./fx/Reveal";
import { EVENT_TYPES, type EventType } from "@/lib/event-meta";
import { SITE, whatsappLink } from "@/lib/site";
import { fetchJson } from "@/lib/fetch-json";

const OFFERS: { type: EventType; title: string; text: string }[] = [
  { type: "glasshouse_dinner", title: "Glasshouse private dinners", text: "Take the glass-walled room for a seated dinner, set menu or chef's-counter evening." },
  { type: "birthday", title: "Birthdays & celebrations", text: "A reserved corner and a menu planned around your table, with Jain preparations if you need them." },
  { type: "sector_v_lunch", title: "Sector V team lunches", text: "A short drive from Sector V. Set lunches for teams, planned around your headcount and schedule." },
];

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function EventsSection() {
  const ref = useRef<HTMLDialogElement>(null);
  const [type, setType] = useState<EventType>("glasshouse_dinner");
  const open = (t: EventType) => {
    setType(t);
    ref.current?.showModal();
  };
  return (
    <section id="events" aria-labelledby="events-title" className="relative overflow-clip bg-night px-5 py-28 md:px-12 md:py-40">
      <div className="pointer-events-none absolute inset-0" aria-hidden style={{ background: "radial-gradient(50% 45% at 8% 20%, rgb(232 185 106 / 0.1), transparent 70%)" }} />
      <div className="relative mx-auto grid max-w-[90rem] gap-16 md:grid-cols-[0.82fr_1.18fr] md:items-center md:gap-24">
        <div className="mx-auto w-full max-w-[34rem] md:max-w-none">
          <ArchPhoto
            name="space-hall"
            alt="The Hall at afternotes, set for a long table of guests"
            sizes="(min-width: 768px) 38vw, 90vw"
            ratio="aspect-[4/5]"
            position="50% 60%"
            frame
          />
          <p className="mt-6 text-center font-display text-xl italic text-candle/80">The Hall, set for a long table.</p>
        </div>

        <div>
          <Reveal variant="fade">
            <h2 id="events-title" className="display-lg">Private events &amp; team gatherings</h2>
            <p className="prose-soft mt-6 text-lg text-paper/75">
              Whether it&apos;s thirty people from Sector V or twelve for a birthday, we&apos;ll plan the room, the menu and the evening with you.
            </p>
          </Reveal>
          <ul className="mt-12 border-t hairline">
            {OFFERS.map((o, i) => (
              <Reveal as="li" key={o.type} variant="rise" delay={i * 0.1} className="border-b hairline">
                <button
                  type="button"
                  onClick={() => open(o.type)}
                  className="group relative flex w-full items-start justify-between gap-6 py-7 text-left after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:scale-x-0 after:bg-brass after:transition-transform after:duration-700 after:ease-[var(--ease-door)] hover:after:scale-x-100 focus-visible:after:scale-x-100"
                >
                  <span>
                    <span className="block font-display text-[1.7rem] font-light leading-tight transition-colors group-hover:text-amber md:text-[2rem]">{o.title}</span>
                    <span className="mt-1.5 block max-w-md text-paper/65">{o.text}</span>
                  </span>
                  <span className="mt-2 shrink-0 rounded-full border border-paper/30 px-4 py-1.5 text-sm transition-colors group-hover:border-amber group-hover:bg-amber/10 group-hover:text-amber">Enquire</span>
                </button>
              </Reveal>
            ))}
          </ul>
          <Reveal variant="fade" delay={0.2} className="mt-10 flex flex-col gap-3 sm:flex-row">
            <button type="button" className="btn btn-brass" onClick={() => open("glasshouse_dinner")}>
              Plan an event
            </button>
            <a className="btn btn-ghost" href={whatsappLink("Hi Afternotes! I'd like to plan a private event.")} target="_blank" rel="noopener noreferrer">
              WhatsApp the events team
            </a>
          </Reveal>
        </div>
      </div>
      <EventDialog dialogRef={ref} initialType={type} />
    </section>
  );
}

function EventDialog({ dialogRef, initialType }: { dialogRef: React.RefObject<HTMLDialogElement | null>; initialType: EventType }) {
  const [step, setStep] = useState<"details" | "deposit" | "done">("details");
  const [form, setForm] = useState({ name: "", phone: "", email: "", company: "", eventType: initialType, guests: 20, preferredDate: "", message: "" });
  const [cfg, setCfg] = useState<{ upiId: string; depositAmount: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ depositStatus: string; depositRef: string | null; depositAmount: number } | null>(null);
  const [website, setWebsite] = useState("");

  useEffect(() => setForm((f) => ({ ...f, eventType: initialType })), [initialType]);
  useEffect(() => {
    fetchJson<{ upiId: string; depositAmount: number }>("/api/events").then((r) => {
      if (r.ok && r.data.upiId) setCfg({ upiId: r.data.upiId, depositAmount: r.data.depositAmount });
    });
  }, []);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const close = () => {
    dialogRef.current?.close();
  };
  const reset = () => {
    setStep("details");
    setError("");
    setResult(null);
  };

  async function submit(demoDeposit: boolean) {
    setBusy(true);
    setError("");
    const res = await fetchJson<{ inquiry: { depositStatus: string; depositRef: string | null; depositAmount: number } }>("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, guests: Number(form.guests), demoDeposit, website }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.data.error ?? "Something went wrong.");
      setStep("details");
      return;
    }
    setResult(res.data.inquiry);
    setStep("done");
  }

  function toDeposit(e: React.FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) return setError("Add your name so we know who to call back.");
    if (!/^(\+91|91|0)?[6-9]\d{9}$/.test(form.phone.replace(/[\s\-().]/g, ""))) return setError("Enter a valid Indian mobile number.");
    setError("");
    setStep("deposit");
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={reset}
      onClick={(e) => e.target === dialogRef.current && close()}
      className="on-paper paper-card m-auto max-h-[92dvh] w-[min(40rem,94vw)] overflow-y-auto rounded-[1.75rem] p-0 text-ink shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)]"
      aria-labelledby="event-title"
    >
      <div className="relative p-6 sm:p-10">
        <span className="pointer-events-none absolute inset-2 rounded-[1.4rem] border border-brass/45" aria-hidden />
        <div className="flex items-start justify-between gap-4">
          <h3 id="event-title" className="font-display text-[2rem] font-light leading-tight text-door sm:text-[2.4rem]">
            {step === "done" ? "Enquiry received" : step === "deposit" ? "Secure your date" : "Plan your event"}
          </h3>
          <button type="button" onClick={close} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-door/25 text-xl" aria-label="Close">
            ×
          </button>
        </div>

        {step === "details" && (
          <form onSubmit={toDeposit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm text-ink/70" htmlFor="ev-type">Occasion</label>
              <select id="ev-type" className="field" value={form.eventType} onChange={(e) => set("eventType", e.target.value as EventType)}>
                {Object.entries(EVENT_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-ink/70" htmlFor="ev-name">Name</label>
              <input id="ev-name" className="field" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-ink/70" htmlFor="ev-phone">Mobile</label>
              <input id="ev-phone" className="field" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-ink/70" htmlFor="ev-guests">Guests</label>
              <input id="ev-guests" className="field" type="number" min={1} max={300} value={form.guests} onChange={(e) => set("guests", Number(e.target.value))} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-ink/70" htmlFor="ev-date">Preferred date (optional)</label>
              <input id="ev-date" className="field" type="date" value={form.preferredDate} onChange={(e) => set("preferredDate", e.target.value)} />
            </div>
            {form.eventType === "sector_v_lunch" && (
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm text-ink/70" htmlFor="ev-co">Company</label>
                <input id="ev-co" className="field" autoComplete="organization" value={form.company} onChange={(e) => set("company", e.target.value)} />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm text-ink/70" htmlFor="ev-email">Email (optional)</label>
              <input id="ev-email" className="field" type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm text-ink/70" htmlFor="ev-msg">Tell us about it</label>
              <textarea id="ev-msg" className="field min-h-24" maxLength={800} value={form.message} onChange={(e) => set("message", e.target.value)} placeholder="Dietary needs (Jain, vegan), timings, décor, anything else." />
            </div>
            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
              <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
            </div>
            {error && <p role="alert" className="sm:col-span-2 rounded-xl bg-[#a3382a]/10 px-4 py-3 text-[#7d2a1f]">{error}</p>}
            <div className="sm:col-span-2">
              <button type="submit" className="btn btn-door w-full sm:w-auto">Continue</button>
            </div>
          </form>
        )}

        {step === "deposit" && (
          <div className="mt-6">
            <p className="rounded-xl border border-[#b7791f] bg-[#fdf0cf] px-4 py-3 font-medium text-[#6b4208]" role="note">
              Demo mode. No real charge.
            </p>
            <p className="mt-5 text-ink/75">
              A deposit holds your date. This is a preview of the UPI step: nothing is charged and no money moves.
            </p>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-2xl border border-door/20 p-5">
              <dt className="text-ink/55">Deposit</dt>
              <dd className="font-display text-2xl">{rupees(cfg?.depositAmount ?? 5000)}</dd>
              <dt className="text-ink/55">Pay to (UPI ID)</dt>
              <dd className="break-all font-mono text-[0.95rem]">{cfg?.upiId ?? "…"}</dd>
            </dl>
            {error && <p role="alert" className="mt-4 rounded-xl bg-[#a3382a]/10 px-4 py-3 text-[#7d2a1f]">{error}</p>}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button type="button" className="btn btn-door" disabled={busy} onClick={() => submit(true)}>
                {busy ? "Sending…" : `Simulate UPI deposit of ${rupees(cfg?.depositAmount ?? 5000)}`}
              </button>
              <button type="button" className="btn border border-door/40 text-door" disabled={busy} onClick={() => submit(false)}>
                Skip. Send enquiry only
              </button>
            </div>
            <button type="button" className="mt-4 text-sm underline underline-offset-4 text-ink/60" onClick={() => setStep("details")}>
              Back to details
            </button>
          </div>
        )}

        {step === "done" && result && (
          <div className="mt-6">
            <p className="text-lg text-ink/80">
              Thank you, {form.name.split(" ")[0]}. Our events team will call you on {form.phone} shortly.
            </p>
            {result.depositStatus === "demo_paid" && (
              <p className="mt-4 rounded-xl border border-[#b7791f] bg-[#fdf0cf] px-4 py-3 text-[#6b4208]">
                Demo mode. No real charge. Reference {result.depositRef}.
              </p>
            )}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a className="btn btn-door" href={whatsappLink(`Hi Afternotes! I just sent an event enquiry (${EVENT_TYPES[form.eventType]}, ${form.guests} guests).`)} target="_blank" rel="noopener noreferrer">
                Message us on WhatsApp
              </a>
              <a className="btn border border-door/40 text-door" href={`tel:${SITE.phoneTel}`}>Call {SITE.phoneDisplay}</a>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
