/**
 * Pure capacity maths (no I/O) so it can be tested exhaustively.
 *
 * A party occupies its zone from its slot for `dwellMinutes` (default 90 → three 30-min steps).
 * A new party fits when, at every 30-min step of its own stay, covers already seated/expected
 * plus the new party stay within the zone capacity.
 */
import { ALL_SLOTS, SLOT_STEP, fromMinutes, toMinutes } from "./time";

export interface Held {
  slot: string; // HH:MM
  party: number;
}

export interface Blackout {
  zone: string | null;
  fromSlot: string | null;
  toSlot: string | null;
}

export function occupancyAt(held: Held[], stepMin: number, dwellMinutes: number): number {
  let total = 0;
  for (const h of held) {
    const start = toMinutes(h.slot);
    if (stepMin >= start && stepMin < start + dwellMinutes) total += h.party;
  }
  return total;
}

/** Fewest free covers across every step of a stay starting at `slot`. */
export function remainingCovers(held: Held[], slot: string, capacity: number, dwellMinutes: number): number {
  const start = toMinutes(slot);
  let min = capacity;
  for (let t = start; t < start + dwellMinutes; t += SLOT_STEP) {
    min = Math.min(min, capacity - occupancyAt(held, t, dwellMinutes));
  }
  return Math.max(0, min);
}

export function fits(held: Held[], slot: string, party: number, capacity: number, dwellMinutes: number): boolean {
  return remainingCovers(held, slot, capacity, dwellMinutes) >= party;
}

export function isBlackedOut(blackouts: Blackout[], zone: string, slot: string): boolean {
  const s = toMinutes(slot);
  return blackouts.some((b) => {
    if (b.zone && b.zone !== zone) return false;
    if (!b.fromSlot || !b.toSlot) return true; // whole day
    return s >= toMinutes(b.fromSlot) && s <= toMinutes(b.toSlot);
  });
}

export type SlotState = "available" | "full" | "too_large" | "blackout" | "past";

export interface SlotAvailability {
  slot: string;
  state: SlotState;
  remaining: number;
}

export function computeSlots(opts: {
  held: Held[];
  blackouts: Blackout[];
  zone: string;
  party: number;
  capacity: number;
  dwellMinutes: number;
  /** Slots earlier than this many minutes-since-midnight are in the past (today only). */
  earliestMinute?: number;
}): SlotAvailability[] {
  return ALL_SLOTS.map((slot) => {
    if (opts.earliestMinute !== undefined && toMinutes(slot) < opts.earliestMinute) {
      return { slot, state: "past" as const, remaining: 0 };
    }
    if (isBlackedOut(opts.blackouts, opts.zone, slot)) return { slot, state: "blackout" as const, remaining: 0 };
    const remaining = remainingCovers(opts.held, slot, opts.capacity, opts.dwellMinutes);
    if (opts.party > opts.capacity) return { slot, state: "too_large" as const, remaining };
    return { slot, state: remaining >= opts.party ? ("available" as const) : ("full" as const), remaining };
  });
}

export { fromMinutes };
