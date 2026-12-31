import { card } from "../../utils/ui";

const TONES = {
  emerald: {
    iconBg: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 ring-emerald-500/25",
    bar: "bg-emerald-500",
    stroke: "#10b981",
    soft: "#34d399",
  },
  teal: {
    iconBg: "bg-teal-500/12 text-teal-600 dark:text-teal-400 ring-teal-500/25",
    bar: "bg-teal-500",
    stroke: "#14b8a6",
    soft: "#2dd4bf",
  },
  amber: {
    iconBg: "bg-amber-500/12 text-amber-600 dark:text-amber-400 ring-amber-500/25",
    bar: "bg-amber-500",
    stroke: "#f59e0b",
    soft: "#fbbf24",
  },
  indigo: {
    iconBg: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 ring-indigo-500/25",
    bar: "bg-indigo-500",
    stroke: "#6366f1",
    soft: "#818cf8",
  },
};

export function FeatureCard({ num, title, desc, icon: Icon, tone = "emerald", shape = "triangle" }) {
  const t = TONES[tone] || TONES.emerald;

  return (
    <div
      className={`${card} relative overflow-hidden border border-slate-200/80 dark:border-white/[0.08] p-6 sm:p-7 transition-transform duration-200 hover:-translate-y-1 flex flex-col justify-between gap-5`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 180 120"
        className="pointer-events-none absolute -top-1 -right-1 w-44 h-28 opacity-75 dark:opacity-60"
        fill="none"
      >
        <g fill="currentColor" className="text-slate-300/80 dark:text-white/10">
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4].map((c) => (
              <circle key={`${r}-${c}`} cx={116 + c * 11} cy={14 + r * 11} r="1.4" />
            ))
          )}
        </g>
        <path
          d="M150 10 H170 V30"
          stroke="currentColor"
          className="text-slate-300 dark:text-white/15"
          strokeWidth="1.5"
        />
        {shape === "triangle" && (
          <polygon
            points="92,16 106,38 78,38"
            stroke={t.stroke}
            strokeWidth="2"
            fill={t.soft}
            fillOpacity="0.16"
          />
        )}
        {shape === "circle" && (
          <circle
            cx="92"
            cy="28"
            r="11"
            stroke={t.stroke}
            strokeWidth="2"
            fill={t.soft}
            fillOpacity="0.16"
          />
        )}
        {shape === "diamond" && (
          <rect
            x="83"
            y="18"
            width="18"
            height="18"
            rx="3"
            transform="rotate(45 92 27)"
            stroke={t.stroke}
            strokeWidth="2"
            fill={t.soft}
            fillOpacity="0.16"
          />
        )}
        {shape === "ring" && (
          <circle
            cx="92"
            cy="28"
            r="10"
            stroke={t.stroke}
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        )}
        <line
          x1="126"
          y1="72"
          x2="144"
          y2="62"
          stroke={t.stroke}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />
        <path
          d="M64 62 Q70 56 76 62 T88 62"
          stroke="currentColor"
          className="text-slate-300 dark:text-white/15"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      <div className="relative z-10 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className={`size-11 rounded-xl ring-1 ring-inset flex items-center justify-center ${t.iconBg}`}>
            <Icon size={20} />
          </div>
          {num && (
            <span className="text-xs font-semibold tabular-nums text-slate-400 dark:text-zinc-500">
              {num}
            </span>
          )}
        </div>

        <h3 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-zinc-50">
          {title}
        </h3>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
          {desc}
        </p>
      </div>

      <div className="relative z-10 pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between">
        <span className={`h-1 w-10 rounded-full ${t.bar}`} />
        <svg aria-hidden="true" viewBox="0 0 80 12" className="w-20 h-3 text-slate-300 dark:text-white/15" fill="none">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <line
              key={i}
              x1={4 + i * 9}
              y1="10"
              x2={10 + i * 9}
              y2="2"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
