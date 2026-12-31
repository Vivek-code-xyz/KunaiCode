import { ArrowUpRight, CheckSquare, Compass, Cpu } from "lucide-react";
import { SURFACE, MUTED, SECTION_TITLE } from "./ui";

const TOOLS = [
  {
    index: "01",
    name: "NN Todo",
    category: "Daily to-do app",
    description:
      "Plan daily practice goals, track tasks, and keep your study routine focused in one clean list.",
    url: "https://nntodo.vercel.app/",
    host: "nntodo.vercel.app",
    Icon: CheckSquare,
  },
  {
    index: "02",
    name: "Codasem",
    category: "8085 simulator",
    description:
      "Write, assemble, and step through 8085 microprocessor programs directly in your browser.",
    url: "https://codasem.vercel.app/",
    host: "codasem.vercel.app",
    Icon: Cpu,
  },
];

export default function RecommendedToolsCard() {
  return (
    <section className={`${SURFACE} p-6`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass
            size={18}
            className="text-emerald-700 dark:text-emerald-400"
            aria-hidden="true"
          />
          <h2 className={SECTION_TITLE}>Recommended tools</h2>
          <p className={`text-sm ${MUTED}`}>Companion apps for daily practice</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {TOOLS.map(({ index, name, category, description, url, host, Icon }) => (
          <a
            key={url}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${name} (${category}) in a new tab`}
            className="group relative flex h-full flex-col justify-between gap-4 overflow-hidden rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-50/80 dark:bg-zinc-900/70 p-4 text-slate-900 dark:text-zinc-50 hover:border-slate-900/35 dark:hover:border-white/[0.28] hover:bg-slate-100/70 dark:hover:bg-zinc-900 active:scale-[0.992] motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:focus-visible:outline-zinc-100 transition-[background-color,border-color,transform] duration-150"
          >
            {/* Clutter-clear top hairline indicator */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-slate-900/80 dark:bg-zinc-100/80 origin-left scale-x-0 group-hover:scale-x-100 motion-reduce:transition-none transition-transform duration-200"
            />

            {/* Single quiet typographic anchor — zero clutter */}
            <span
              aria-hidden="true"
              style={{ fontFamily: "var(--nd-font-display)" }}
              className="pointer-events-none absolute right-3 top-1 select-none text-5xl font-black leading-none tracking-tighter text-slate-900/[0.06] dark:text-white/[0.06] group-hover:text-slate-900/[0.11] dark:group-hover:text-white/[0.1] transition-colors duration-200"
            >
              {index}
            </span>

            {/* Internal Swiss-grid content */}
            <div className="relative z-10 space-y-2.5 pr-12">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Icon
                    size={16}
                    className="shrink-0 text-emerald-700 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <h3
                    style={{ fontFamily: "var(--nd-font-display)" }}
                    className="text-xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-zinc-50 [text-wrap:balance]"
                  >
                    {name}
                  </h3>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  {category}
                </p>
              </div>

              <p className="max-w-[36ch] text-[13px] leading-relaxed text-slate-600 dark:text-zinc-300">
                {description}
              </p>
            </div>

            {/* Crisp bottom action rail */}
            <div className="relative z-10 flex items-center justify-between gap-3 border-t border-slate-200 dark:border-white/[0.09] pt-3">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400 truncate">
                {host}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-900 dark:bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-white dark:text-zinc-900 group-hover:opacity-85 transition-opacity duration-150">
                <span>Open</span>
                <ArrowUpRight
                  size={13}
                  aria-hidden="true"
                  className="transition-transform duration-150 motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
