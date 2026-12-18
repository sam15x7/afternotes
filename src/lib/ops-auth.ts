import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE, opsBase } from "./ops-config";
import { opsEnabled } from "./ops-guard";
import { verifySession, type Session } from "./session";

/** For server components inside the portal. Redirects to the login page when signed out. */
export async function requireOpsPage(): Promise<Session> {
  if (!opsEnabled()) notFound();
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) redirect(`${opsBase()}/login`);
  return session;
}
