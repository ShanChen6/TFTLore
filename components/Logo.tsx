/** Logo TFTLore: lục giác Hextech với dải màu Kim Cương. */
export default function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="tftlore-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a5f3fc" />
          <stop offset="0.5" stopColor="#f0abfc" />
          <stop offset="1" stopColor="#f3c969" />
        </linearGradient>
      </defs>
      <path d="M16 1.5 29 9v14L16 30.5 3 23V9z" fill="#0f1120" stroke="url(#tftlore-logo)" strokeWidth="2" />
      <path d="M10 11h12M16 11v11" stroke="#f3c969" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="16" cy="24.5" r="1.4" fill="#f0abfc" />
    </svg>
  );
}
