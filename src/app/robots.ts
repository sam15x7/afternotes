import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";
import { appMode } from "@/lib/ops-config";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://afternotes.in";

export default function robots(): MetadataRoute.Robots {
  // An ops-only deployment must never be indexed. The public site lists nothing about the portal.
  if (appMode() === "ops") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }], sitemap: `${base}/sitemap.xml` };
}
