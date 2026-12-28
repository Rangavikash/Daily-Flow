interface GlowingSakuraTreeProps {
  percent: number;
  completedCount: number;
  totalCount: number;
}

const BLOSSOMS = [
  { cx: 160, cy: 76, r: 10, threshold: 10 },
  { cx: 132, cy: 90, r: 9, threshold: 18 },
  { cx: 188, cy: 90, r: 9, threshold: 25 },
  { cx: 112, cy: 112, r: 8.5, threshold: 33 },
  { cx: 208, cy: 112, r: 8.5, threshold: 40 },
  { cx: 148, cy: 108, r: 7.5, threshold: 48 },
  { cx: 176, cy: 106, r: 7.5, threshold: 55 },
  { cx: 96, cy: 136, r: 8, threshold: 62 },
  { cx: 224, cy: 134, r: 8, threshold: 70 },
  { cx: 126, cy: 132, r: 7, threshold: 77 },
  { cx: 194, cy: 130, r: 7, threshold: 84 },
  { cx: 160, cy: 56, r: 11, threshold: 90 },
  { cx: 140, cy: 66, r: 8.5, threshold: 95 },
  { cx: 180, cy: 66, r: 8.5, threshold: 100 },
];

function getStageLabel(percent: number): string {
  if (percent <= 0) return 'Dormant Seed';
  if (percent < 35) return 'Sprouting Seed';
  if (percent < 70) return 'Growing Sapling';
  if (percent < 100) return 'Flowering Sakura';
  return 'Full Sakura Bloom';
}

export function GlowingSakuraTree({
  percent,
  completedCount,
  totalCount,
}: GlowingSakuraTreeProps) {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
  const stage = getStageLabel(safePercent);
  const branchProgress = Math.max(0.18, safePercent / 100);

  return (
    <div className="relative rounded-2xl border border-slate-700/80 bg-[#0b101d] overflow-hidden min-h-[260px] flex flex-col items-center justify-between p-4">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 22% 90%, rgba(239, 83, 97, 0.14), transparent 55%), radial-gradient(circle at 80% 15%, rgba(244, 114, 182, 0.12), transparent 50%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full flex flex-wrap items-center justify-center gap-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-700/90 text-slate-200 font-medium tabular-nums">
          <span aria-hidden="true">🌱</span>
          {stage} · {safePercent}%
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-700/90 text-pink-200 font-medium">
          <span aria-hidden="true">🌸</span>
          Japan Sakura Pink
        </span>
      </div>

      <svg
        viewBox="0 0 320 200"
        className="relative z-10 w-full max-w-[320px] h-[180px]"
        role="img"
        aria-label={`Glowing sakura tree at ${safePercent}% growth (${completedCount} of ${totalCount} tasks completed)`}
      >
        <defs>
          <radialGradient id="sakuraGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f9a8d4" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#ec4899" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="groundAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f472b6" stopOpacity={0.14 + branchProgress * 0.25} />
            <stop offset="100%" stopColor="#0b101d" stopOpacity="0" />
          </radialGradient>
          <filter id="softGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Ground */}
        <ellipse cx="160" cy="176" rx="95" ry="14" fill="url(#groundAura)" />
        <line x1="90" y1="176" x2="230" y2="176" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />

        {/* Seed when 0% */}
        {safePercent === 0 ? (
          <g filter="url(#softGlow)">
            <ellipse cx="160" cy="171" rx="9" ry="6" fill="#f472b6" opacity="0.85" />
            <path d="M160 165 C158 156 150 153 148 159" stroke="#f9a8d4" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M160 165 C163 156 170 154 172 160" stroke="#f9a8d4" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        ) : (
          <g
            style={{
              opacity: 0.4 + branchProgress * 0.6,
              transition: 'opacity 300ms ease',
            }}
          >
            {/* Trunk */}
            <path
              d="M160 176 Q158 148 160 120 Q162 96 160 76"
              stroke="#64748b"
              strokeWidth={4 + branchProgress * 3}
              strokeLinecap="round"
              fill="none"
            />
            {/* Branches */}
            <path
              d="M160 132 Q132 126 112 112"
              stroke="#64748b"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
              opacity={safePercent >= 15 ? 1 : 0.25}
            />
            <path
              d="M160 130 Q188 125 208 112"
              stroke="#64748b"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
              opacity={safePercent >= 20 ? 1 : 0.25}
            />
            <path
              d="M160 108 Q144 98 132 90"
              stroke="#64748b"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
              opacity={safePercent >= 30 ? 1 : 0.2}
            />
            <path
              d="M160 106 Q176 98 188 90"
              stroke="#64748b"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
              opacity={safePercent >= 35 ? 1 : 0.2}
            />
            <path
              d="M126 122 Q110 126 96 136"
              stroke="#64748b"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
              opacity={safePercent >= 55 ? 1 : 0}
            />
            <path
              d="M194 122 Q210 126 224 134"
              stroke="#64748b"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
              opacity={safePercent >= 60 ? 1 : 0}
            />

            {/* Glowing Sakura Blossoms */}
            {BLOSSOMS.map((b, idx) => {
              const visible = safePercent >= b.threshold;
              if (!visible) return null;
              return (
                <g key={idx} filter="url(#softGlow)">
                  <circle cx={b.cx} cy={b.cy} r={b.r * 1.9} fill="url(#sakuraGlow)" />
                  <circle cx={b.cx} cy={b.cy} r={b.r * 0.72} fill="#fbcfe8" />
                </g>
              );
            })}
          </g>
        )}
      </svg>

      <p className="relative z-10 text-xs text-slate-400 tabular-nums">
        {totalCount === 0
          ? 'Add tasks to awaken your glowing sakura tree.'
          : `${completedCount} of ${totalCount} daily tasks completed`}
      </p>
    </div>
  );
}
