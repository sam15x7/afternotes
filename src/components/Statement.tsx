import { ScrollWords } from "./fx/ScrollWords";

/** One sentence, lit word by word as you scroll: the house in a breath. */
export function Statement() {
  return (
    <section id="statement" className="relative bg-lacquer px-5 py-32 md:px-12 md:py-48">
      <div className="mx-auto max-w-5xl">
        <ScrollWords
          className="font-display text-[clamp(2rem,5.2vw,4.4rem)] font-light leading-[1.12] tracking-[-0.01em] text-paper"
          text="Behind one green door in Salt Lake, a pure vegetarian kitchen, a zero-proof bar and fourteen seats at the chef's counter. Come for the coffee. Stay for the afternoon."
        />
      </div>
    </section>
  );
}
