import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";
import { appMode } from "@/lib/ops-config";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://afternotes.in";

export default function sitemap(): MetadataRoute.Sitemap {
  if (appMode() === "ops") return [];
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/menu`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
  ];
}
