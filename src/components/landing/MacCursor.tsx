/** macOS-style arrow pointer. */
export default function MacCursor({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="26" height="26" className={`pointer-events-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)] ${className}`} style={style}>
      <path d="M5.5 2.5v17.2l4.3-4.1 2.9 6.6 2.9-1.3-2.9-6.5h6z" fill="#0b0b0f" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
