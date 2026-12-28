export function DailyFlowLogo({ size = 48 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-xl bg-[#0e1422] border border-slate-700/80 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(77,145,255,0.18)]"
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.7)}
        height={Math.round(size * 0.7)}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M18 30V14M18 22L10 15M18 22L26 15M18 18L13 10M18 18L23 10M12 30H24"
          stroke="#64748b"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="18" cy="8" r="2.6" fill="#4ade80" />
        <circle cx="12.5" cy="10" r="2.2" fill="#f472b6" />
        <circle cx="23.5" cy="10" r="2.2" fill="#38bdf8" />
        <circle cx="9" cy="15" r="2.3" fill="#fb7185" />
        <circle cx="27" cy="15" r="2.3" fill="#a78bfa" />
        <circle cx="18" cy="14" r="2.4" fill="#fbbf24" />
      </svg>
    </div>
  );
}
