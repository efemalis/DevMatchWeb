export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
        <path d="M10 4 3 13l7 9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m16 4 7 9-7 9" stroke="currentColor" strokeOpacity=".45" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="13" cy="13" r="2" fill="currentColor" />
      </svg>
      <span className="text-[17px] font-semibold tracking-tight text-fg">DevMatch</span>
    </span>
  );
}
