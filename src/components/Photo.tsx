import Image from "next/image";

/** A brand-kit photo from /public/media/img, filling its (relatively positioned) parent. */
export function Photo({
  name,
  alt,
  sizes,
  className = "",
  priority = false,
  position = "center",
}: {
  name: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  position?: string;
}) {
  return (
    <Image
      src={`/media/img/${name}.webp`}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
      style={{ objectPosition: position }}
    />
  );
}
