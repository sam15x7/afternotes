import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { opsEnabled } from "@/lib/ops-guard";

export const metadata: Metadata = {
  title: "Floor",
  robots: { index: false, follow: false, nocache: true, noarchive: true },
};
export const dynamic = "force-dynamic";

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  if (!opsEnabled()) notFound();
  return children;
}
