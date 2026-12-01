import { useId } from "react";

export function OwlMark({ size = 24, className = "" }: { size?: number; className?: string }) {
  const g = useId();
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 64 64" fill="none" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38e8d0" />
          <stop offset="1" stopColor="#7c6bff" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${g})`} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 12 L22 21" />
        <path d="M52 12 L42 21" />
        <circle cx="21" cy="32" r="10" />
        <circle cx="43" cy="32" r="10" />
        <path d="M48.5 39.5 L56 47" />
      </g>
      <path d="M28 46 H36 L32 52 Z" fill={`url(#${g})`} />
      <circle cx="21" cy="32" r="3.5" fill="#38e8d0" />
      <circle cx="43" cy="32" r="3.5" fill="#7c6bff" />
    </svg>
  );
}
