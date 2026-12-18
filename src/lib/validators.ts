import { z } from "zod";
import { ALL_SLOTS, isIsoDate } from "./time";
import { ZONES } from "./zones";

export const phoneSchema = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s\-().]/g, ""))
  .refine((s) => /^(\+91|91|0)?[6-9]\d{9}$/.test(s), "Enter a valid Indian mobile number")
  .transform((s) => `+91${s.slice(-10)}`);

const optionalEmail = z
  .string()
  .trim()
  .max(120)
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => v === undefined || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email");

export const reservationInput = z.object({
  name: z.string().trim().min(2, "Tell us the name for the table").max(80),
  phone: phoneSchema,
  email: optionalEmail,
  date: z.string().refine(isIsoDate, "Pick a valid date"),
  slot: z.string().refine((s) => ALL_SLOTS.includes(s), "Pick a time between 7:30 AM and 10:30 PM"),
  party: z.coerce.number().int().min(1, "At least 1 guest").max(12, "For parties above 12, please enquire about a private event"),
  zone: z.enum(ZONES),
  jain: z.boolean().default(false),
  occasions: z.array(z.enum(["date_night", "celebration", "work_coffee"])).max(3).default([]),
  notes: z.string().trim().max(400).default(""),
  /** Honeypot: real people never fill this in. */
  website: z.string().max(0).optional(),
});
export type ReservationInput = z.infer<typeof reservationInput>;

export const eventInput = z.object({
  name: z.string().trim().min(2).max(80),
  phone: phoneSchema,
  email: optionalEmail,
  company: z.string().trim().max(100).optional(),
  eventType: z.enum(["glasshouse_dinner", "birthday", "sector_v_lunch", "other"]),
  guests: z.coerce.number().int().min(1).max(300),
  preferredDate: z.string().refine((s) => s === "" || isIsoDate(s), "Pick a valid date").optional(),
  message: z.string().trim().max(800).default(""),
  demoDeposit: z.boolean().default(false),
  website: z.string().max(0).optional(),
});
export type EventInput = z.infer<typeof eventInput>;

export const menuCategories = ["coffee", "small", "teppanyaki", "mains", "desserts"] as const;
export type MenuCategory = (typeof menuCategories)[number];

export const menuItemInput = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).default(""),
  category: z.enum(menuCategories),
  priceInr: z.coerce.number().int().min(0).max(100000),
  veg: z.boolean().default(false),
  jain: z.boolean().default(false),
  signature: z.boolean().default(false),
});

export const menuItemPatch = z
  .object({
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(240),
    priceInr: z.coerce.number().int().min(0).max(100000),
    soldOut: z.boolean(),
    active: z.boolean(),
    veg: z.boolean(),
    jain: z.boolean(),
    signature: z.boolean(),
  })
  .partial()
  .refine((o) => Object.keys(o).length > 0, "Nothing to update");

export const reservationStatuses = ["pending", "confirmed", "seated", "completed", "no_show", "cancelled"] as const;
export type ReservationStatus = (typeof reservationStatuses)[number];
