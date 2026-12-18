import Image from "next/image";
import { IG_POSTS, igPostUrl } from "@/lib/instagram";
import { SITE } from "@/lib/site";
import { Photo } from "./Photo";
import { Reveal } from "./fx/Reveal";

const IgGlyph = ({ size = 20 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
  </svg>
);

/** The one light section on the page: a cream breath before the final dark. Real posts, each opening its own post on Instagram. */
export function InstagramSection() {
  return (
    <section id="instagram" aria-labelledby="ig-title" className="on-paper relative overflow-clip bg-bone px-5 py-28 text-ink md:px-12 md:py-40">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px brass-rule" aria-hidden />
      <div className="mx-auto max-w-[90rem]">
        <Reveal variant="fade" className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-block self-start">
            <h2
              id="ig-title"
              className="display-xl !text-[clamp(2.7rem,8vw,7rem)] text-door underline decoration-brass decoration-1 underline-offset-[0.14em] transition-[text-decoration-thickness] hover:decoration-[3px]"
            >
              {SITE.instagramHandle}
            </h2>
          </a>
          <div className="flex flex-col gap-6 md:items-end md:text-right">
            <div className="flex items-center gap-4 md:flex-row-reverse">
              <Image src="/media/img/logo-card.webp" alt="" width={64} height={64} className="rounded-full ring-1 ring-brass/60 ring-offset-2 ring-offset-bone" />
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
        </Reveal>

        <ul className="mt-16 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4 md:gap-6">
          {IG_POSTS.map((p, i) => (
            <Reveal as="li" key={p.code} variant="rise" delay={(i % 4) * 0.08} className={i % 2 === 1 ? "md:mt-16" : ""}>
              <a
                href={igPostUrl(p.code)}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block overflow-hidden rounded-2xl bg-door/15 shadow-[0_24px_50px_-28px_rgba(15,59,42,0.55)]"
                aria-label={`${p.caption}. Open on Instagram`}
              >
                <div className="relative aspect-[4/5] w-full">
                  <Photo name={p.img} alt={p.alt} sizes="(min-width: 768px) 24vw, 48vw" className="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.06]" />
                </div>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-lacquer/90 via-lacquer/45 to-transparent p-3.5 pt-16 text-paper md:translate-y-2 md:opacity-0 md:transition-all md:duration-500 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-visible:translate-y-0 md:group-focus-visible:opacity-100">
                  <span className="flex items-end justify-between gap-3">
                    <span className="text-[0.92rem] leading-snug">{p.caption}</span>
                    <span className="shrink-0"><IgGlyph size={18} /></span>
                  </span>
                </span>
              </a>
            </Reveal>
          ))}
        </ul>
        <p className="mt-14 text-center text-ink/65 md:mt-24">
          More on{" "}
          <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className="u-link text-door">
            {SITE.instagramHandle}
          </a>
          . Tag your table and we&apos;ll find you.
        </p>
      </div>
    </section>
  );
}
