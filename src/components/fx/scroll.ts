/** One shared scroll/resize loop for every scroll-linked effect (parallax, progress, pinned gallery). */
type Fn = () => void;
const subs = new Set<Fn>();
let queued = false;
let bound = false;

function run() {
  queued = false;
  subs.forEach((f) => f());
}
function queue() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(run);
  }
}

export function onFrame(fn: Fn): () => void {
  if (typeof window === "undefined") return () => {};
  if (!bound) {
    bound = true;
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
  }
  subs.add(fn);
  queue();
  return () => {
    subs.delete(fn);
  };
}

export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
