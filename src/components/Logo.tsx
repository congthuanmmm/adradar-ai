/** The ViralOwl app icon. One raster source keeps the header, app shell, footer, favicon and share images identical. */
export function OwlMark({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={size > 64 ? "/viralowl-256.png" : "/viralowl-128.png"} alt="" aria-hidden width={size} height={size} decoding="async" className={`shrink-0 ${className}`} />
  );
}
