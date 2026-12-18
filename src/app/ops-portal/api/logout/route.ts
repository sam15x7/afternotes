import { guarded } from "@/lib/http";
import { NextResponse } from "next/server";
import { opsBase, SESSION_COOKIE } from "@/lib/ops-config";

export const dynamic = "force-dynamic";

export const POST = guarded(async () => {
  const res = NextResponse.json({ ok: true, next: `${opsBase()}/login` }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: opsBase() || "/", maxAge: 0 });
  return res;
}, "ops");
