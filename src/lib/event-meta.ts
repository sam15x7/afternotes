export const EVENT_TYPES = {
  glasshouse_dinner: "Glasshouse private dinner",
  birthday: "Birthday / celebration",
  sector_v_lunch: "Sector V team lunch",
  other: "Something else",
} as const;
export type EventType = keyof typeof EVENT_TYPES;
export const EVENT_STATUSES = ["new", "contacted", "confirmed", "closed"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export interface EventInquiry {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  eventType: EventType;
  guests: number;
  preferredDate: string | null;
  message: string;
  depositStatus: "none" | "demo_paid";
  depositAmount: number;
  depositRef: string | null;
  status: EventStatus;
  createdAt: string;
}
