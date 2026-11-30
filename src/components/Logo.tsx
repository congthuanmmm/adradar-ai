export function OwlMark({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id="vo-owl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38e8d0" />
          <stop offset="1" stopColor="#7c6bff" />
        </linearGradient>
      </defs>
      <path d="M12 10 L24 19 Q32 16.5 40 19 L52 10 L52 37 Q52 59 32 59 Q12 59 12 37 Z" fill="url(#vo-owl)" />
      <circle cx="23" cy="31" r="9.5" fill="#f4f4f8" />
      <circle cx="41" cy="31" r="9.5" fill="#f4f4f8" />
      <circle cx="24" cy="32" r="4.6" fill="#07070c" />
      <circle cx="40" cy="32" r="4.6" fill="#07070c" />
      <circle cx="25.4" cy="30.6" r="1.4" fill="#f4f4f8" />
      <circle cx="41.4" cy="30.6" r="1.4" fill="#f4f4f8" />
      <path d="M11 18 L32 31 L53 18" fill="none" stroke="#07070c" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M28.6 36.5 H35.4 L32 42 Z" fill="#07070c" />
      <g fill="none" stroke="#07070c" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M25 48 l3 2.2 l3 -2.2" />
        <path d="M33 48 l3 2.2 l3 -2.2" />
        <path d="M29 53 l3 2.2 l3 -2.2" />
      </g>
    </svg>
  );
}
