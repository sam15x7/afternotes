import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/jost/wght.css";
import "./globals.css";
import { SITE } from "@/lib/site";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://afternotes.in";

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: "Afternotes | Coffee & Kitchen, Salt Lake Kolkata", template: "%s | Afternotes" },
  description:
    "Afternotes by Eden: a pure vegetarian coffee & kitchen in Salt Lake, Kolkata. Specialty coffee, a zero-proof bar, live teppanyaki and a chef's counter. Reserve a table or browse the live menu.",
  openGraph: {
    title: "Afternotes | Coffee & Kitchen, Salt Lake Kolkata",
    description: SITE.tagline,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "The afternotes sign glowing at night" }],
    type: "website",
    locale: "en_IN",
    siteName: "Afternotes",
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#0f3b2a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
