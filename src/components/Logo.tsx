export function OwlMark({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 ${className}`}>
      <rect width="64" height="64" rx="14" fill="#f4f4f8" />
      <path transform="skewX(-12) translate(8 0)" d="M8 15 H21 L30 40 L39 15 H52 L37 51 H23 Z" fill="#07070c" />
      <g stroke="#f4f4f8" strokeWidth="2.6">
        <path d="M6 38 L58 19" />
        <path d="M6 45 L58 26" />
      </g>
    </svg>
  );
}
