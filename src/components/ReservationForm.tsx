"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatLongDate, formatSlot, addDays, ALL_SLOTS } from "@/lib/time";
import { fetchJson } from "@/lib/fetch-json";
import { reservationIcs } from "@/lib/ics";
import { OCCASIONS, ZONES, ZONE_INFO, type Zone } from "@/lib/zones";
import { SITE, whatsappLink } from "@/lib/site";
import type { SlotAvailability } from "@/lib/capacity";
import { Photo } from "./Photo";

interface Confirmed {
  code: string;
  name: string;
  date: string;
  slot: string;
  party: number;
  zone: Zone;
  jain: boolean;
}

const ZONE_PHOTO: Record<Zone, { img: string; pos: string }> = {
  glasshouse: { img: "glasshouse-sip", pos: "64% 50%" },
  courtyard: { img: "palm-lamp", pos: "50% 45%" },
  indoor: { img: "space-studio", pos: "50% 55%" },
};

const DAY_PARTS: { label: string; test: (slot: string) => boolean }[] = [
  { label: "Morning", test: (s) => s < "12:00" },
  { label: "Afternoon", test: (s) => s >= "12:00" && s < "17:00" },
  { label: "Evening", test: (s) => s >= "17:00" },
];

function weekday(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** A titled group of controls. The legend floats so it sits above its controls instead of straddling the divider. */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0 border-t hairline pt-8 first:border-t-0 first:pt-0">
      <legend className="float-left mb-4 w-full p-0 font-display text-[1.75rem] font-medium leading-tight text-door">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

export function ReservationForm({ todayIst, maxDate, defaultZone }: { todayIst: string; maxDate: string; defaultZone?: Zone }) {
  const [date, setDate] = useState(todayIst);
  const [party, setParty] = useState(2);
  const [zone, setZone] = useState<Zone>(defaultZone ?? "glasshouse");
  const [slot, setSlot] = useState("");
  const [jain, setJain] = useState(false);
  const [occasions, setOccasions] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [slots, setSlots] = useState<SlotAvailability[] | null>(null);
  const [slotsError, setSlotsError] = useState("");
  // When the booking system can't be reached we still take the request, by WhatsApp, rather than show an error.
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errTick, setErrTick] = useState(0);
  const errRef = useRef<HTMLParagraphElement>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Confirmed | null>(null);

  useEffect(() => {
    if (defaultZone) setZone(defaultZone);
  }, [defaultZone]);

  // A failed submit can reshape the form (the time list becomes a picker), so show the guest the message.
  useEffect(() => {
    if (errTick > 0) errRef.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [errTick]);

  // Live capacity check: every change re-asks the database which slots are still open.
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    if (!date) return;
    const ctl = new AbortController();
    setSlots(null);
    setSlotsError("");
    fetchJson<{ slots: SlotAvailability[] }>(`/api/slots?date=${date}&zone=${zone}&party=${party}`, { signal: ctl.signal })
      .then((r) => {
        if (r.offline) {
          setOffline(true);
          return;
        }
        setOffline(false);
        if (!r.ok) {
          setSlotsError(r.data.error ?? "Couldn't load times");
          return;
        }
        const list = r.data.slots;
        setSlots(list);
        setSlot((cur) => (cur && list.find((x) => x.slot === cur)?.state === "available" ? cur : ""));
      })
      .catch((e) => {
        if (e?.name !== "AbortError") setSlotsError("Couldn't load times");
      });
    return () => ctl.abort();
  }, [date, zone, party, reloadKey]);

  const quickDates = useMemo(() => {
    const t = todayIst;
    const sat = addDays(t, (6 - weekday(t) + 7) % 7 || 7);
    return [
      { label: "Today", value: t },
      { label: "Tomorrow", value: addDays(t, 1) },
      ...(weekday(t) !== 6 ? [{ label: "Saturday", value: sat }] : []),
    ].filter((d) => d.value <= maxDate);
  }, [todayIst, maxDate]);

  const toggleOcc = (id: string) => setOccasions((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  const fail = (msg: string) => {
    setError(msg);
    setErrTick((t) => t + 1);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFields({});
    if (!slot) return fail("Pick a time to continue.");
    if (offline) {
      if (name.trim().length < 2) return fail("Add your name so we know who to look for.");
      if (!/^(\+91|91|0)?[6-9]\d{9}$/.test(phone.replace(/[\s\-().]/g, ""))) return fail("Enter a valid Indian mobile number.");
      const msg = `Hi Afternotes! I'd like to book a table. ${party} ${party === 1 ? "guest" : "guests"}, ${ZONE_INFO[zone].label}, ${formatLongDate(date)} at ${formatSlot(slot)}. Name: ${name.trim()}, phone ${phone.trim()}.${jain ? " Jain / no onion-garlic." : ""}${occasions.length ? ` Occasion: ${occasions.join(", ").replace(/_/g, " ")}.` : ""}${notes.trim() ? ` Notes: ${notes.trim()}` : ""}`;
      window.open(whatsappLink(msg), "_blank", "noopener,noreferrer");
      return;
    }
    setBusy(true);
    const res = await fetchJson<{ reservation: Confirmed }>("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, email, date, slot, party, zone, jain, occasions, notes, website }),
    });
    setBusy(false);
    if (res.status === 201) {
      setDone(res.data.reservation);
      return;
    }
    if (res.offline) {
      setOffline(true);
      return fail("We couldn't reach the booking system just now. Your choices are kept: send the request on WhatsApp below and we'll confirm your table there, or check again in a moment.");
    }
    fail(res.data.error ?? "Something went wrong. Please try again or call us.");
    if (res.data.fields) setFields(res.data.fields);
    if (res.status === 409) setReloadKey((k) => k + 1);
  }

  if (done) {
    return (
      <Ticket
        data={done}
        onAgain={() => {
          setDone(null);
          setSlot("");
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  return (
    <form onSubmit={submit} className="space-y-8" noValidate aria-describedby={error ? "res-error" : undefined}>
      <Group title="When">
        <div className="flex flex-wrap items-center gap-2">
          {quickDates.map((d) => (
            <button key={d.label} type="button" className="chip" aria-pressed={date === d.value} onClick={() => setDate(d.value)}>
              {d.label}
            </button>
          ))}
          <label className="sr-only" htmlFor="res-date">Date</label>
          <input id="res-date" type="date" className="field !w-auto" min={todayIst} max={maxDate} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </div>
        {date && <p className="mt-2.5 font-display text-xl italic text-ink/65">{formatLongDate(date)}</p>}
      </Group>

      <Group title="Party size">
        <div className="inline-flex items-center rounded-full border border-door/30 bg-white/40">
          <button type="button" className="grid h-12 w-12 place-items-center text-2xl transition-colors hover:text-moss disabled:opacity-30" aria-label="Fewer guests" disabled={party <= 1} onClick={() => setParty((p) => Math.max(1, p - 1))}>
            −
          </button>
          <output className="min-w-28 text-center text-lg" aria-live="polite">{party} {party === 1 ? "guest" : "guests"}</output>
          <button type="button" className="grid h-12 w-12 place-items-center text-2xl transition-colors hover:text-moss disabled:opacity-30" aria-label="More guests" disabled={party >= 12} onClick={() => setParty((p) => Math.min(12, p + 1))}>
            +
          </button>
        </div>
        {party >= 10 && <p className="mt-2.5 text-sm text-ink/60">Larger group? Our private events team can plan the evening around you. See Private events below.</p>}
      </Group>

      <Group title="Where would you like to sit?">
        <div role="radiogroup" aria-label="Seating zone" className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {ZONES.map((z) => {
            const on = zone === z;
            return (
              <button
                key={z}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setZone(z)}
                className={`group relative aspect-[3/4] overflow-hidden rounded-2xl text-left text-paper outline-offset-2 transition-all duration-500 ${
                  on ? "shadow-[0_0_0_2px_var(--color-brass),0_16px_34px_-14px_rgba(15,59,42,0.7)]" : "opacity-75 saturate-[0.7] hover:opacity-100 hover:saturate-100"
                }`}
              >
                <Photo name={ZONE_PHOTO[z].img} alt="" sizes="(min-width: 640px) 200px, 30vw" position={ZONE_PHOTO[z].pos} className="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.06]" />
                <span className="absolute inset-0 bg-gradient-to-t from-lacquer/90 via-lacquer/25 to-transparent" aria-hidden />
                <span className="absolute inset-x-0 bottom-0 p-2.5 sm:p-4">
                  <span className="block font-display text-[1.05rem] font-medium leading-tight sm:text-xl">{ZONE_INFO[z].label}</span>
                </span>
                {on && (
                  <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-brass text-night" aria-hidden>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.500" /></svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-ink/70">{ZONE_INFO[zone].blurb}</p>
      </Group>

      <Group title="Time">
        <div className="space-y-5" aria-live="polite">
          {offline ? (
            <div className="space-y-3">
              <p className="rounded-xl border border-[#b7791f]/50 bg-[#fdf0cf] px-4 py-3 text-[#6b4208]">
                Live availability is reconnecting. Pick the time you&apos;d like and we&apos;ll confirm it with you on WhatsApp.{" "}
                <button type="button" className="font-medium underline underline-offset-4" onClick={() => setReloadKey((k) => k + 1)}>
                  Check again
                </button>
              </p>
              <label className="sr-only" htmlFor="res-time">Preferred time</label>
              <select id="res-time" className="field !w-auto" value={slot} onChange={(e) => setSlot(e.target.value)}>
                <option value="">Choose a time</option>
                {ALL_SLOTS.map((t) => (
                  <option key={t} value={t}>{formatSlot(t)}</option>
                ))}
              </select>
            </div>
          ) : slotsError ? (
            <p className="text-[#a3382a]">{slotsError}</p>
          ) : !slots ? (
            <p className="text-ink/55">Checking tables…</p>
          ) : slots.every((s) => s.state !== "available") ? (
            <p className="text-ink/70">
              No tables left in {ZONE_INFO[zone].short} for {party} on this day. Try another zone or date, or message us on{" "}
              <a className="underline" href={whatsappLink("Hi Afternotes! I'd like a table but I can't see availability online.")}>WhatsApp</a>.
            </p>
          ) : (
            DAY_PARTS.map((part) => {
              const list = slots.filter((s) => part.test(s.slot) && s.state !== "past");
              if (!list.length) return null;
              return (
                <div key={part.label}>
                  <p className="mb-2 font-display text-lg italic text-ink/60">{part.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {list.map((s) => (
                      <button
                        key={s.slot}
                        type="button"
                        className="chip"
                        aria-pressed={slot === s.slot}
                        disabled={s.state !== "available"}
                        title={s.state === "full" ? "Full" : s.state === "blackout" ? "Not taking bookings" : undefined}
                        onClick={() => setSlot(s.slot)}
                      >
                        {formatSlot(s.slot)}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
        <p className="mt-4 text-sm text-ink/55">Open 7:30 AM – 11:30 PM. Last seating 10:30 PM. Tables are held for about 90 minutes.</p>
      </Group>

      <Group title="Good to know">
        <label className={`flex cursor-pointer items-start gap-4 rounded-2xl border-2 p-4 transition-colors ${jain ? "border-[#8fa81a] bg-[#eef3c4]" : "border-door/25 hover:border-door/60"}`}>
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[#4d6a00]" checked={jain} onChange={(e) => setJain(e.target.checked)} />
          <span>
            <span className="block font-medium">Jain / No Onion-Garlic</span>
            <span className="block text-sm text-ink/70">We flag your table to the kitchen so every dish is prepared without onion and garlic.</span>
          </span>
        </label>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Occasion">
          {OCCASIONS.map((o) => (
            <button key={o.id} type="button" className="chip" aria-pressed={occasions.includes(o.id)} onClick={() => toggleOcc(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Your details">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="res-name" className="mb-1.5 block text-sm text-ink/70">Name</label>
            <input id="res-name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required aria-invalid={!!fields.name} />
            {fields.name && <p className="mt-1 text-sm text-[#a3382a]">{fields.name}</p>}
          </div>
          <div>
            <label htmlFor="res-phone" className="mb-1.5 block text-sm text-ink/70">Mobile (for WhatsApp)</label>
            <input id="res-phone" className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="98300 12345" value={phone} onChange={(e) => setPhone(e.target.value)} required aria-invalid={!!fields.phone} />
            {fields.phone && <p className="mt-1 text-sm text-[#a3382a]">{fields.phone}</p>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="res-email" className="mb-1.5 block text-sm text-ink/70">Email (optional)</label>
            <input id="res-email" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!fields.email} />
            {fields.email && <p className="mt-1 text-sm text-[#a3382a]">{fields.email}</p>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="res-notes" className="mb-1.5 block text-sm text-ink/70">Anything else? (optional)</label>
            <textarea id="res-notes" className="field min-h-24" maxLength={400} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="A window table, a high chair, a surprise cake…" />
          </div>
          {/* Honeypot: hidden from people, irresistible to bots */}
          <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
            <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
          </div>
        </div>
      </Group>

      {error && (
        <p id="res-error" ref={errRef} role="alert" className="rounded-xl border border-[#a3382a]/40 bg-[#a3382a]/10 px-4 py-3 text-[#7d2a1f]">
          {error}
        </p>
      )}

      <div className="rounded-2xl bg-door px-5 py-5 text-paper sm:px-7">
        <p className="font-display text-xl font-light leading-snug" aria-live="polite">
          {slot ? (
            <>
              {formatLongDate(date)}, {formatSlot(slot)}. {party} {party === 1 ? "guest" : "guests"} in {ZONE_INFO[zone].short}.
            </>
          ) : (
            "Choose a time and your table is nearly held."
          )}
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" className="btn btn-brass sm:min-w-56" disabled={busy}>
            {busy ? "Holding your table…" : offline ? "Send request on WhatsApp" : "Reserve table"}
          </button>
          <p className="text-sm text-paper/70">{offline ? "We\u2019ll reply on WhatsApp to confirm your table." : "Free to book. You\u2019ll get a confirmation code straight away."}</p>
        </div>
      </div>
    </form>
  );
}

function Ticket({ data, onAgain }: { data: Confirmed; onAgain: () => void }) {
  const msg = `Hi Afternotes! Confirming my reservation ${data.code}: ${data.party} ${data.party === 1 ? "guest" : "guests"}, ${ZONE_INFO[data.zone].label}, ${formatLongDate(data.date)} at ${formatSlot(data.slot)}. Name: ${data.name}.${data.jain ? " Jain / no onion-garlic." : ""}`;
  const [ics, setIcs] = useState("");
  const root = useRef<HTMLDivElement>(null);
  // The form is far taller than the ticket, so the page shrinks under the guest's feet. Bring the ticket to them.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.scrollIntoView({ block: "start", behavior: "instant" });
    el.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([reservationIcs(data)], { type: "text/calendar;charset=utf-8" }));
    setIcs(url);
    return () => URL.revokeObjectURL(url);
  }, [data]);
  return (
    <div ref={root} tabIndex={-1} className="scroll-mt-28 text-center outline-none" role="status">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-brass/70 font-display text-4xl text-door" style={{ animation: "rise 0.9s var(--ease-door) both" }} aria-hidden>
        a
      </div>
      <p className="mt-5 font-display text-[2.4rem] font-light leading-none text-door" style={{ animation: "rise 0.9s var(--ease-door) 0.1s both" }}>Your table is held</p>
      <p className="mt-3 text-ink/70" style={{ animation: "rise 0.9s var(--ease-door) 0.2s both" }}>Show this code when you arrive.</p>
      <p
        className="mx-auto mt-7 inline-block whitespace-nowrap rounded-2xl border-2 border-dashed border-brass px-5 py-4 font-display text-[2.15rem] font-medium tracking-[0.12em] text-door sm:px-8 sm:text-5xl sm:tracking-[0.14em]"
        style={{ animation: "rise 1s var(--ease-door) 0.3s both" }}
        aria-label={`Confirmation code ${data.code.split("").join(" ")}`}
      >
        {data.code}
      </p>
      <dl className="mx-auto mt-8 grid max-w-sm grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-left">
        <dt className="text-ink/55">Name</dt><dd>{data.name}</dd>
        <dt className="text-ink/55">When</dt><dd>{formatLongDate(data.date)}, <span className="whitespace-nowrap">{formatSlot(data.slot)}</span></dd>
        <dt className="text-ink/55">Guests</dt><dd>{data.party}</dd>
        <dt className="text-ink/55">Seating</dt><dd>{ZONE_INFO[data.zone].label}</dd>
      </dl>
      {data.jain && (
        <p className="mx-auto mt-5 max-w-sm rounded-xl bg-[#eef3c4] px-4 py-3 text-sm text-[#2a3a05]">
          Marked for the kitchen: <strong>Jain / No Onion-Garlic</strong>.
        </p>
      )}
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <a className="btn btn-door" href={whatsappLink(msg)} target="_blank" rel="noopener noreferrer">
          Confirm on WhatsApp
        </a>
        {ics && (
          <a className="btn border border-door/40 text-door" href={ics} download={`afternotes-${data.code}.ics`}>
            Add to calendar
          </a>
        )}
        <a className="btn border border-door/40 text-door" href={`tel:${SITE.phoneTel}`}>
          Call {SITE.phoneDisplay}
        </a>
      </div>
      <p className="mt-4 text-sm text-ink/55">The host will confirm your booking. Message us on WhatsApp for the fastest reply.</p>
      <button type="button" className="mt-6 text-sm text-ink/70 underline underline-offset-4 hover:text-door" onClick={onAgain}>
        Book another table
      </button>
    </div>
  );
}
