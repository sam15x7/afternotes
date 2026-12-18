import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MobileBar } from "@/components/MobileBar";
import { SITE } from "@/lib/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CafeOrCoffeeShop",
  name: "Afternotes by Eden",
  description: SITE.tagline,
  url: "https://afternotes.in",
  telephone: SITE.phoneTel,
  image: "https://afternotes.in/og.jpg",
  servesCuisine: ["Vegetarian", "Coffee", "Asian", "North Indian", "Continental"],
  priceRange: "₹₹₹",
  sameAs: [SITE.instagramUrl],
  address: {
    "@type": "PostalAddress",
    streetAddress: "DL 5, Salt Lake Bypass, DL Block, Sector 2, Bidhannagar",
    addressLocality: "Kolkata",
    addressRegion: "West Bengal",
    postalCode: "700091",
    addressCountry: "IN",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "07:30",
      closes: "23:30",
    },
  ],
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      {children}
      <Footer />
      <MobileBar />
    </>
  );
}
