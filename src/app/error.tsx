"use client";
import { SITE, whatsappLink } from "@/lib/site";

export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-[70vh] place-items-center bg-door px-6 py-32 text-center text-paper">
      <div className="max-w-md">
        <h1 className="display-lg">This page stepped out</h1>
        <p className="mt-4 text-lg text-paper/75">Something went wrong on our side. Try again, or reach us directly and we&apos;ll look after you.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" className="btn btn-brass" onClick={reset}>
            Try again
          </button>
          <a className="btn btn-ghost" href={whatsappLink("Hi Afternotes!")} target="_blank" rel="noopener noreferrer">
            WhatsApp {SITE.phoneDisplay}
          </a>
        </div>
      </div>
    </main>
  );
}
