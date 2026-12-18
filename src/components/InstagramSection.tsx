import Image from "next/image";
import { IG_POSTS, igPostUrl } from "@/lib/instagram";
import { SITE } from "@/lib/site";
import { Photo } from "./Photo";

const IgGlyph = ({ size = 20 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export function InstagramSection() {
  return (
    <section id="instagram" className="on-paper bg-bone py-24 text-ink md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:items-end">
          <div>
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-block">
              <h2 className="display-xl !text-[clamp(2.6rem,7vw,5.5rem)] text-door underline decoration-brass decoration-1 underline-offset-[0.14em] hover:decoration-2">
                {SITE.instagramHandle}
              </h2>
            </a>
          </div>
          <div className="flex flex-col gap-6 md:items-end md:text-right">
            <div className="flex items-center gap-4 md:flex-row-reverse">
              <Image src="/media/img/logo-card.webp" alt="" width={64} height={64} className="rounded-full" />
              <div>
                <p className="font-display text-2xl leading-tight">Afternotes by Eden</p>
                <p className="text-ink/65">Coffee &amp; Kitchen · Zero-proof bar · Chef&apos;s teppan</p>
              </div>
            </div>
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-door w-full md:w-auto">
              <IgGlyph />
              Follow {SITE.instagramHandle}
            </a>
          </div>
        </div>

        <ul className="mt-14 grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-4">
          {IG_POSTS.map((p) => (
            <li key={p.code}>
              <a
                href={igPostUrl(p.code)}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block h-full min-h-0 overflow-hidden rounded-xl bg-door/15"
                aria-label={`${p.caption}. Open on Instagram`}
              >
                <div className="relative aspect-[4/5] w-full">
                  <Photo name={p.img} alt={p.alt} sizes="(min-width: 768px) 25vw, 50vw" className="transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
                </div>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/85 via-night/40 to-transparent p-3.5 pt-14 text-paper">
                  <span className="flex items-end justify-between gap-3">
                    <span className="text-[0.92rem] leading-snug">{p.caption}</span>
                    <span className="shrink-0 opacity-80 transition-opacity group-hover:opacity-100"><IgGlyph size={18} /></span>
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-center text-ink/60">
          More on{" "}
          <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className="text-door underline underline-offset-4">
            {SITE.instagramHandle}
          </a>
          . Tag your table and we&apos;ll find you.
        </p>
      </div>
    </section>
  );
}
