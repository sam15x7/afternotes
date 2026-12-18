export const SITE = {
  name: "Afternotes",
  tagline: "Best things linger long after they're gone",
  instagramHandle: "@afternotes.ccu",
  instagramUrl: "https://www.instagram.com/afternotes.ccu",
  address: ["DL 5, Salt Lake Bypass, DL Block", "Sector 2, Bidhannagar", "Kolkata, West Bengal 700091"],
  addressOneLine: "DL 5, Salt Lake Bypass, DL Block, Sector 2, Bidhannagar, Kolkata, West Bengal 700091",
  phoneDisplay: "+91 79802 94901",
  phoneTel: "+917980294901",
  whatsappNumber: "917980294901",
  hoursLabel: "Daily, 7:30 AM – 11:30 PM",
  priceForTwo: "₹1,300 – ₹2,000 for two",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent("Afternotes, DL 5, Salt Lake Bypass, DL Block, Sector 2, Bidhannagar, Kolkata 700091"),
} as const;

export function whatsappLink(text: string) {
  return `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
