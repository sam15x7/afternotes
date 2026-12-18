import { redirect } from "next/navigation";

/** Short link for QR codes and WhatsApp replies: /reserve goes to the booking form on the home page. */
export default function ReservePage() {
  redirect("/#reserve");
}
