import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MobileBar } from "@/components/MobileBar";
import { ScrollProgress } from "@/components/fx/ScrollProgress";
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

/**
 * Runs before first paint: turns on the scroll-reveal styles (html.js) and decides whether the door entrance plays
 * (home page, first visit this session, no #anchor, motion allowed).
 */
const BOOT = `(function(){var d=document.documentElement;d.classList.add("js");try{var rm=window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(!rm&&location.pathname==="/"&&!location.hash&&!sessionStorage.getItem("an_intro")){d.classList.add("intro-play","intro-lock")}}catch(e){}})();`;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ScrollProgress />
      <Header />
      {children}
      <Footer />
      <MobileBar />
      <div className="film-grain" aria-hidden />
    </>
  );
}
