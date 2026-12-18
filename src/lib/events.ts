import { randomInt } from "node:crypto";
import { query } from "./db";
import { getSettings } from "./settings";
import type { EventInput } from "./validators";

export { EVENT_TYPES, EVENT_STATUSES, type EventType, type EventStatus, type EventInquiry } from "./event-meta";
import type { EventInquiry, EventStatus, EventType } from "./event-meta";

type Row = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  event_type: EventType;
  guests: number;
  preferred_date: string | null;
  message: string;
  deposit_status: "none" | "demo_paid";
  deposit_amount: number;
  deposit_ref: string | null;
  status: EventStatus;
  created_at: Date | string;
};

const map = (r: Row): EventInquiry => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  email: r.email,
  company: r.company,
  eventType: r.event_type,
  guests: r.guests,
  preferredDate: r.preferred_date,
  message: r.message,
  depositStatus: r.deposit_status,
  depositAmount: r.deposit_amount,
  depositRef: r.deposit_ref,
  status: r.status,
  createdAt: new Date(r.created_at).toISOString(),
});

export async function createEventInquiry(input: EventInput): Promise<EventInquiry> {
  const settings = await getSettings();
  // Demo only: no money moves. The reference is clearly fake so it can't be mistaken for a UTR.
  const ref = input.demoDeposit ? `DEMO-${randomInt(100000, 999999)}` : null;
  const rows = await query<Row>(
    `INSERT INTO event_inquiries
       (name, phone, email, company, event_type, guests, preferred_date, message, deposit_status, deposit_amount, deposit_ref)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [
      input.name,
      input.phone,
      input.email ?? null,
      input.company ?? null,
      input.eventType,
      input.guests,
      input.preferredDate || null,
      input.message,
      input.demoDeposit ? "demo_paid" : "none",
      input.demoDeposit ? settings.depositAmount : 0,
      ref,
    ],
  );
  return map(rows[0]);
}

export async function listEventInquiries(): Promise<EventInquiry[]> {
  return (await query<Row>("SELECT * FROM event_inquiries ORDER BY created_at DESC, id DESC")).map(map);
}

export async function setEventStatus(id: number, status: EventStatus): Promise<EventInquiry | null> {
  const rows = await query<Row>("UPDATE event_inquiries SET status = $2 WHERE id = $1 RETURNING *", [id, status]);
  return rows[0] ? map(rows[0]) : null;
}
