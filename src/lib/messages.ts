import { SITE } from "./site";

/** Shown when the database can't be reached. Safe to import from client components. */
export const UNAVAILABLE_MESSAGE = `We can't reach our booking system for a moment. Please try again shortly, or call or WhatsApp us on ${SITE.phoneDisplay}.`;
export const OPS_UNAVAILABLE_MESSAGE = "The portal can't reach the database. Check the Neon connection in the Vercel project settings, then try again.";
