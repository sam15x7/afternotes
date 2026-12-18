import { Photo } from "../Photo";
import { Parallax } from "./Parallax";
import { Reveal } from "./Reveal";

/** An arched photograph that opens like the door as it scrolls into view, with a slow parallax inside the frame. */
export function ArchPhoto({
  name,
  alt,
  sizes,
  ratio = "aspect-[4/5]",
  position,
  speed = 0.07,
  delay = 0,
  frame = false,
  className = "",
  hover = false,
}: {
  name: string;
  alt: string;
  sizes: string;
  ratio?: string;
  position?: string;
  speed?: number;
  delay?: number;
  frame?: boolean;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div className={`${frame ? "arch-frame" : ""} ${className}`}>
      <Reveal variant="door" delay={delay} className={`arch relative ${ratio} bg-night`}>
        <Parallax speed={speed} className="absolute inset-[-9%]">
          <Photo name={name} alt={alt} sizes={sizes} position={position} className={hover ? "transition-transform duration-[1400ms] ease-out group-hover:scale-[1.05]" : ""} />
        </Parallax>
      </Reveal>
    </div>
  );
}
