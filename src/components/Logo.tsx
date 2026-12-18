import Image from "next/image";

/** The afternotes wordmark (cream, transparent) from the brand kit. Use on dark surfaces. */
export function Logo({ height = 34, className = "" }: { height?: number; className?: string }) {
  return (
    <Image
      src="/media/img/logo-wordmark.png"
      alt="afternotes by Eden"
      width={Math.round(height * 3.62)}
      height={height}
      className={className}
      priority
    />
  );
}
