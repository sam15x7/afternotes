import type { ReservationStatus } from "./validators";
import type { Zone } from "./zones";

export interface Reservation {
  id: number;
  code: string;
  name: string;
  phone: string;
  email: string | null;
  date: string;
  slot: string;
  party: number;
  zone: Zone;
  jain: boolean;
  occasions: string[];
  notes: string;
  status: ReservationStatus;
  createdAt: string;
}

export const STATUS_LABEL: Record<ReservationStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  seated: "Seated",
  completed: "Completed",
  no_show: "No-show",
  cancelled: "Cancelled",
};

export interface BoardStats {
  covers: number;
  byZone: Record<Zone, number>;
  pending: number;
  jainParties: number;
  bookings: number;
}

export function computeBoardStats(list: Reservation[]): BoardStats {
  const live = list.filter((r) => r.status !== "cancelled" && r.status !== "no_show");
  const byZone: Record<Zone, number> = { glasshouse: 0, courtyard: 0, indoor: 0 };
  for (const r of live) byZone[r.zone] += r.party;
  return {
    covers: live.reduce((n, r) => n + r.party, 0),
    byZone,
    pending: list.filter((r) => r.status === "pending").length,
    jainParties: live.filter((r) => r.jain).length,
    bookings: live.length,
  };
}
