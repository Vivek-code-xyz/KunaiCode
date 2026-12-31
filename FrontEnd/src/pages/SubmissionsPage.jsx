import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import ThemeSelector from "../components/ThemeSelector.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import UserMenu from "../components/UserMenu.jsx";
import { CardBackdrop } from "../components/ui/CardBackdrop.jsx";
import axiosClient from "../utils/axiosClient.js";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  RotateCcw,
  AlertCircle,
  ArrowUpRight,
} from "lucide-react";

/* ───────────── constants & helpers ───────────── */

const DEFAULT_QUERY = {
  verdict: "all",
  language: "all",
  difficulty: "all",
  search: "",
  timeRange: "6m",
  page: 1,
  limit: 10,
};

const EMPTY_STATS = {
  totalSubmissions: 0,
  acceptedCount: 0,
  acceptanceRate: 0,
  avgRuntime: 0,
  languageDistribution: {},
  verdictDistribution: { accepted: 0, wrong: 0, tle: 0, runtimeError: 0, compileError: 0 },
  activityTimeline: [],
};

const RANGE_LABEL = {
  "30d": "the last 30 days",
  "6m": "the last 6 months",
  "1y": "the past year",
  all: "all time",
};

const VERDICT_TABS = [
  { id: "all", label: "All" },
  { id: "accepted", label: "Accepted" },
  { id: "wrong", label: "Wrong Answer" },
  { id: "tle", label: "Time Limit" },
  { id: "runtime", label: "Runtime Error" },
  { id: "compile", label: "Compile Error" },
];

const VERDICTS = {
  accepted: { label: "Accepted", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400" },
  wrong: { label: "Wrong Answer", dot: "bg-rose-500", text: "text-rose-700 dark:text-rose-400" },
  tle: { label: "Time Limit Exceeded", dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400" },
  runtime: { label: "Runtime Error", dot: "bg-blue-500", text: "text-blue-700 dark:text-blue-400" },
  compile: { label: "Compile Error", dot: "bg-zinc-400", text: "text-zinc-600 dark:text-zinc-400" },
  memory: { label: "Memory Limit Exceeded", dot: "bg-purple-500", text: "text-purple-700 dark:text-purple-400" },
  pending: { label: "Pending", dot: "bg-amber-400 animate-pulse", text: "text-amber-700 dark:text-amber-400" },
};

const DIFFICULTY_TEXT = {
  easy: "text-emerald-700 dark:text-emerald-400",
  medium: "text-amber-700 dark:text-amber-400",
  hard: "text-rose-700 dark:text-rose-400",
};

const LANG_COLORS = {
  cpp: "bg-emerald-500",
  python: "bg-sky-500",
  java: "bg-amber-500",
  javascript: "bg-yellow-400",
  c: "bg-indigo-400",
};

/* Shared design tokens (same as the other pages) */
const SURFACE =
  "bg-white dark:bg-[#1f1f23] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_16px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_6px_20px_-8px_rgba(0,0,0,0.5)]";
const BORDER = "border-slate-200/70 dark:border-white/[0.07]";
const MUTED = "text-slate-500 dark:text-zinc-400";
const SECTION_TITLE = "text-base font-semibold text-slate-900 dark:text-zinc-50";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-emerald-500";

const styles = `
@keyframes sp-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes sp-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
.sp-fade { animation: sp-fade .35s ease-out both; }
.sp-bar  { transform-origin: bottom; animation: sp-grow .5s cubic-bezier(.2,.7,.2,1) both; }
@media (prefers-reduced-motion: reduce) { .sp-fade, .sp-bar { animation: none; } }
`;

const langLabel = (l) => (!l ? "—" : l === "cpp" ? "C++" : l.charAt(0).toUpperCase() + l.slice(1));

const resolveVerdictText = (verdict, status, errorMessage = "") => {
  const rawVerdict = (verdict || "").trim();
  const rawStatus = (status || "").toLowerCase();
  const rawError = (errorMessage || "").toLowerCase();

  if (rawVerdict && rawVerdict.toLowerCase() !== "pending") return rawVerdict;
  if (rawStatus === "accepted") return "Accepted";
  if (rawStatus === "wrong") return "Wrong Answer";
  if (rawStatus === "error") {
    if (rawError.includes("compile") || rawError.includes("syntax")) return "Compile Error";
    if (rawError.includes("time limit") || rawError.includes("tle")) return "Time Limit Exceeded";
    if (rawError.includes("memory")) return "Memory Limit Exceeded";
    if (rawError.includes("output")) return "Output Limit Exceeded";
    return "Runtime Error";
  }
  return rawVerdict || "Pending";
};

const verdictKey = (text) => {
  const t = text.toLowerCase();
  if (t === "accepted") return "accepted";
  if (t.includes("wrong")) return "wrong";
  if (t.includes("time") || t.includes("tle")) return "tle";
  if (t.includes("runtime")) return "runtime";
  if (t.includes("compile")) return "compile";
  if (t.includes("memory")) return "memory";
  if (t.includes("pending")) return "pending";
  return null;
};

const pageWindow = (page, total) => {
  const size = Math.min(5, total);
  const start = Math.max(1, Math.min(page - 2, total - size + 1));
  return Array.from({ length: size }, (_, i) => start + i);
};

/* ───────────── small presentational pieces ───────────── */

function Select({ value, onChange, label, children, className = "" }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className={className}
    >
      {children}
    </select>
  );
}

function VerdictLabel({ verdict, status, errorMessage }) {
  const text = resolveVerdictText(verdict, status, errorMessage);
  const cfg = VERDICTS[verdictKey(text)] || {
    label: text,
    dot: "bg-slate-400",
    text: "text-slate-600 dark:text-slate-400",
  };
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${cfg.text}`}>
      <span className={`size-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function Stat({ label, children, hint }) {
  return (
    <div className="lg:pl-8 lg:border-l lg:first:border-l-0 lg:first:pl-0 lg:border-slate-200/70 lg:dark:border-white/[0.07]">
      <div className={`text-sm ${MUTED}`}>{label}</div>
      <div className="mt-2">{children}</div>
      {hint && <div className={`mt-1 text-sm ${MUTED}`}>{hint}</div>}
    </div>
  );
}

/* ───────────── page ───────────── */

export default function SubmissionsPage() {
  const { user } = useSelector((state) => state.auth);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [stats, setStats] = useState(EMPTY_STATS);

  const { page, limit } = query;

  // Any filter change goes back to page 1
  const update = useCallback((patch) => setQuery((q) => ({ ...q, page: 1, ...patch })), []);
  const goToPage = (p) => {
    if (p >= 1 && p <= pagination.totalPages) setQuery((q) => ({ ...q, page: p }));
  };

  // Debounce only the search box
  useEffect(() => {
    const t = setTimeout(() => {
      const s = searchInput.trim();
      setQuery((q) => (q.search === s ? q : { ...q, search: s, page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // One fetch, driven by the query. Older in-flight requests are cancelled,
  // so a slow response can never overwrite a newer one.
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(false);

    axiosClient
      .get("/submissions", { params: query, signal: ctrl.signal })
      .then((res) => {
        const d = res.data || {};
        setSubmissions(d.submissions || []);
        if (d.pagination) {
          setPagination({
            total: d.pagination.total ?? 0,
            totalPages: Math.max(1, d.pagination.totalPages ?? 1),
          });
        }
        if (d.stats) {
          setStats({
            ...EMPTY_STATS,
            ...d.stats,
            verdictDistribution: { ...EMPTY_STATS.verdictDistribution, ...d.stats.verdictDistribution },
          });
        }
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        console.error("Failed to load submissions:", err);
        setError(true);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });

    return () => ctrl.abort();
  }, [query]);

  const hasFilters =
    query.verdict !== "all" ||
    query.language !== "all" ||
    query.difficulty !== "all" ||
    query.search !== "";

  const resetFilters = () => {
    setSearchInput("");
    setQuery((q) => ({ ...DEFAULT_QUERY, timeRange: q.timeRange, limit: q.limit }));
  };

  const langEntries = useMemo(() => {
    const dist = stats.languageDistribution || {};
    const total = Object.values(dist).reduce((a, c) => a + c, 0);
    if (!total) return [];
    return Object.entries(dist)
      .map(([lang, count]) => ({
        lang: langLabel(lang),
        count,
        percent: Math.round((count / total) * 100),
        color: LANG_COLORS[lang.toLowerCase()] || "bg-slate-400",
      }))
      .sort((a, b) => b.count - a.count);
  }, [stats.languageDistribution]);

  // Donut uses r = 15.9155 so the circumference is exactly 100,
  // which makes the dash lengths below real percentages.
  const donut = useMemo(() => {
    const vd = stats.verdictDistribution;
    const items = [
      { key: "accepted", label: "Accepted", count: vd.accepted || 0, color: "#10b981" },
      { key: "wrong", label: "Wrong Answer", count: vd.wrong || 0, color: "#f43f5e" },
      { key: "tle", label: "Time Limit Exceeded", count: vd.tle || 0, color: "#f59e0b" },
      { key: "runtime", label: "Runtime Error", count: vd.runtimeError || 0, color: "#3b82f6" },
      { key: "compile", label: "Compile Error", count: vd.compileError || 0, color: "#94a3b8" },
    ];
    const total = items.reduce((a, it) => a + it.count, 0);
    let offset = 0;
    const segments = items
      .filter((it) => it.count > 0)
      .map((it) => {
        const pct = (it.count / total) * 100;
        const seg = { ...it, pct, dash: `${pct} ${100 - pct}`, offset: -offset };
        offset += pct;
        return seg;
      });
    return { segments, total };
  }, [stats.verdictDistribution]);

  const timeline = stats.activityTimeline || [];
  const maxCount = Math.max(1, ...timeline.map((t) => t.count));
  const CHART_H = 140;

  const initialLoad = loading && submissions.length === 0;
  const from = pagination.total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, pagination.total);

  return (
    <>
      <style>{styles}</style>

        <main className="flex-1 overflow-y-auto">
          <div className="sp-fade mx-auto w-full max-w-6xl px-4 sm:px-8 py-8 space-y-6">
            {/* Title */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">My submissions</h1>
                <p className={`text-base mt-1 ${MUTED}`}>Everything you've submitted, and how it went.</p>
              </div>
              <Select value={query.timeRange} onChange={(v) => update({ timeRange: v })} label="Time range">
                <option value="30d">Last 30 days</option>
                <option value="6m">Last 6 months</option>
                <option value="1y">Past year</option>
                <option value="all">All time</option>
              </Select>
            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className={`${SURFACE} relative overflow-hidden p-6`}>
                <CardBackdrop variant={0} />
                <div className="relative z-10">
                  <Stat label="Total submissions" hint={`In ${RANGE_LABEL[query.timeRange]}`}>
                    <div className="text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
                      {stats.totalSubmissions.toLocaleString()}
                    </div>
                  </Stat>
                </div>
              </div>

              <div className={`${SURFACE} relative overflow-hidden p-6`}>
                <CardBackdrop variant={1} />
                <div className="relative z-10">
                  <Stat label="Acceptance rate" hint={`${stats.acceptedCount} of ${stats.totalSubmissions} accepted`}>
                    <div className="flex items-center gap-3">
                      <div className="text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
                        {stats.acceptanceRate}%
                      </div>
                      <svg viewBox="0 0 36 36" className="size-9 -rotate-90" aria-hidden="true">
                        <circle cx="18" cy="18" r="15.9155" fill="none" strokeWidth="4" stroke="currentColor" className="text-slate-200 dark:text-white/10" />
                        <circle
                          cx="18"
                          cy="18"
                          r="15.9155"
                          fill="none"
                          strokeWidth="4"
                          stroke="currentColor"
                          className="text-emerald-500"
                          strokeDasharray={`${stats.acceptanceRate} 100`}
                        />
                      </svg>
                    </div>
                  </Stat>
                </div>
              </div>

              <div className={`${SURFACE} relative overflow-hidden p-6`}>
                <CardBackdrop variant={2} />
                <div className="relative z-10">
                  <Stat label="Average runtime" hint="Accepted solutions only">
                    <div className="text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
                      {stats.avgRuntime > 0 ? (
                        <>
                          {stats.avgRuntime}
                          <span className={`ml-1 text-base font-medium ${MUTED}`}>ms</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </div>
                  </Stat>
                </div>
              </div>

              <div className={`${SURFACE} relative overflow-hidden p-6`}>
                <CardBackdrop variant={0} />
                <div className="relative z-10">
                  <Stat label="Languages">
                    {langEntries.length > 0 ? (
                      <>
                        <div className="flex h-2 gap-px overflow-hidden rounded-full">
                          {langEntries.map((l) => (
                            <div key={l.lang} className={l.color} style={{ width: `${l.percent}%` }} title={`${l.lang} ${l.percent}%`} />
                          ))}
                        </div>
                        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                          {langEntries.slice(0, 4).map((l) => (
                            <li key={l.lang} className={`flex items-center gap-1.5 text-sm ${MUTED}`}>
                              <span className={`size-2 rounded-full ${l.color}`} />
                              {l.lang}
                              <span className="tabular-nums text-slate-700 dark:text-zinc-300">{l.percent}%</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <span className={`text-sm ${MUTED}`}>No submissions yet</span>
                    )}
                  </Stat>
                </div>
              </div>
            </div>

            {/* Activity + verdicts */}
            <div className="grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-6">
              <section className={`${SURFACE} relative overflow-hidden p-7`}>
                <CardBackdrop variant={1} />
                <div className="relative z-10">
                  <h2 className={SECTION_TITLE}>Activity</h2>
                  <p className={`text-sm mt-0.5 ${MUTED}`}>Submissions in {RANGE_LABEL[query.timeRange]}</p>

                  {timeline.length === 0 ? (
                    <p className={`mt-10 text-sm ${MUTED}`}>Nothing to chart yet.</p>
                  ) : (
                    <div className="mt-6">
                      <div className={`flex items-end justify-between gap-3 border-b ${BORDER}`} style={{ height: CHART_H + 24 }}>
                        {timeline.map((m, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center justify-end">
                            <span className={`mb-1 text-xs tabular-nums ${MUTED}`}>{m.count}</span>
                            <div
                              title={`${m.label}: ${m.count} submissions`}
                              className="sp-bar w-full max-w-10 rounded-t-sm bg-emerald-500 hover:bg-emerald-400 transition-colors"
                              style={{
                                height: m.count > 0 ? Math.max(3, Math.round((m.count / maxCount) * CHART_H)) : 0,
                                animationDelay: `${i * 40}ms`,
                              }}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 flex justify-between gap-3">
                        {timeline.map((m, i) => (
                          <span key={i} className={`flex-1 text-center text-xs ${MUTED}`}>
                            {m.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className={`${SURFACE} relative overflow-hidden p-7`}>
                <CardBackdrop variant={2} />
                <div className="relative z-10">
                  <h2 className={SECTION_TITLE}>Verdicts</h2>
                  <p className={`text-sm mt-0.5 ${MUTED}`}>How your submissions ended</p>

                  <div className="mt-6 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-6">
                    <div className="relative size-32 shrink-0">
                      <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden="true">
                        <circle cx="18" cy="18" r="15.9155" fill="none" strokeWidth="3.5" stroke="currentColor" className="text-slate-200 dark:text-white/10" />
                        {donut.segments.map((s) => (
                          <circle
                            key={s.key}
                            cx="18"
                            cy="18"
                            r="15.9155"
                            fill="none"
                            strokeWidth="3.5"
                            stroke={s.color}
                            strokeDasharray={s.dash}
                            strokeDashoffset={s.offset}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xl font-semibold tabular-nums text-slate-900 dark:text-white">{donut.total}</span>
                        <span className={`text-xs ${MUTED}`}>total</span>
                      </div>
                    </div>

                    <ul className="w-full space-y-2.5">
                      {donut.segments.length === 0 && <li className={`text-sm ${MUTED}`}>No verdicts yet</li>}
                      {donut.segments.map((s) => (
                        <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
                          <span className="flex items-center gap-2 text-slate-700 dark:text-zinc-300">
                            <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                            {s.label}
                          </span>
                          <span className={`tabular-nums ${MUTED}`}>
                            {s.count} · {s.pct.toFixed(0)}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            </div>

            {/* Submissions */}
            <section className={`${SURFACE} relative overflow-hidden p-7`}>
              <CardBackdrop variant={0} />
              <h2 className={`${SECTION_TITLE} relative z-10`}>All submissions</h2>

              {/* Verdict tabs */}
              <div className={`pp-noscroll mt-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b ${BORDER}`} role="tablist">
                {VERDICT_TABS.map((tab) => {
                  const active = query.verdict === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => update({ verdict: tab.id })}
                      className={`shrink-0 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${FOCUS} ${
                        active
                          ? "border-emerald-500 text-slate-900 dark:text-white"
                          : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center gap-2 py-4">
                <div className="relative w-full sm:w-64">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search problems"
                    aria-label="Search problems"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="h-9 w-full rounded-lg ring-1 ring-slate-200 dark:ring-white/[0.09] bg-slate-50 dark:bg-white/[0.04] pl-9 pr-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-emerald-500 transition"
                  />
                </div>

                <Select value={query.language} onChange={(v) => update({ language: v })} label="Language">
                  <option value="all">All languages</option>
                  <option value="cpp">C++</option>
                  <option value="python">Python</option>
                  <option value="java">Java</option>
                  <option value="javascript">JavaScript</option>
                  <option value="c">C</option>
                </Select>

                <Select value={query.difficulty} onChange={(v) => update({ difficulty: v })} label="Difficulty">
                  <option value="all">All difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </Select>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    Clear filters
                  </button>
                )}
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left border-collapse">
                  <thead>
                    <tr className={`border-y ${BORDER} text-sm ${MUTED}`}>
                      <th className="py-3 pr-3 w-12 font-medium text-right">#</th>
                      <th className="py-3 px-3 font-medium">Problem</th>
                      <th className="py-3 px-3 font-medium">Verdict</th>
                      <th className="py-3 px-3 font-medium">Language</th>
                      <th className="py-3 px-3 font-medium text-right">Runtime</th>
                      <th className="py-3 px-3 font-medium text-right">Memory</th>
                      <th className="py-3 px-3 font-medium">Submitted</th>
                      <th className="py-3 pl-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className={`divide-y divide-slate-200/70 dark:divide-white/[0.07] text-sm transition-opacity ${loading && !initialLoad ? "opacity-50" : ""}`}>
                    {initialLoad &&
                      Array.from({ length: 6 }, (_, i) => (
                        <tr key={i} className="animate-pulse">
                          <td colSpan={8} className="py-4">
                            <div className="h-3 rounded bg-slate-200/70 dark:bg-white/[0.06]" style={{ width: `${88 - i * 6}%` }} />
                          </td>
                        </tr>
                      ))}

                    {!initialLoad && error && (
                      <tr>
                        <td colSpan={8} className="py-16 text-center">
                          <AlertCircle className="mx-auto mb-2 text-rose-500" size={22} />
                          <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">Couldn't load submissions</p>
                          <button
                            type="button"
                            onClick={() => setQuery((q) => ({ ...q }))}
                            className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Try again
                          </button>
                        </td>
                      </tr>
                    )}

                    {!initialLoad && !error && submissions.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-16 text-center">
                          <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">
                            {hasFilters ? "No submissions match these filters" : "No submissions yet"}
                          </p>
                          <p className={`mt-1 text-sm ${MUTED}`}>
                            {hasFilters ? "Try loosening a filter." : "Solve a problem and it will show up here."}
                          </p>
                          {hasFilters ? (
                            <button type="button" onClick={resetFilters} className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer">
                              Clear filters
                            </button>
                          ) : (
                            <Link to="/problems" className="mt-3 inline-block text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline">
                              Browse problems
                            </Link>
                          )}
                        </td>
                      </tr>
                    )}

                    {!error &&
                      submissions.map((sub, idx) => {
                        const prob = sub.problemId || {};
                        const created = new Date(sub.createdAt);
                        const date = created.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                        const time = created.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
                        const diff = (prob.difficulty || "").toLowerCase();

                        return (
                          <tr key={sub._id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors">
                            <td className={`py-4 pr-3 text-right tabular-nums ${MUTED}`}>
                              {(page - 1) * limit + idx + 1}
                            </td>

                            {/* Title opens the submission */}
                            <td className="py-4 px-3">
                              <Link
                                to={`/submissions/${sub._id}`}
                                className="text-base font-medium text-slate-900 dark:text-zinc-100 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                              >
                                {prob.title || "Untitled problem"}
                              </Link>
                              {diff && (
                                <span className={`ml-2 text-sm ${DIFFICULTY_TEXT[diff] || MUTED}`}>
                                  {diff.charAt(0).toUpperCase() + diff.slice(1)}
                                </span>
                              )}
                            </td>

                            <td className="py-4 px-3">
                              <VerdictLabel verdict={sub.verdict} status={sub.status} errorMessage={sub.errorMessage} />
                            </td>
                            <td className="py-4 px-3 text-slate-600 dark:text-zinc-300">{langLabel(sub.language)}</td>
                            <td className="py-4 px-3 text-right tabular-nums text-slate-600 dark:text-zinc-300">
                              {sub.runtime > 0 ? `${sub.runtime} ms` : "—"}
                            </td>
                            <td className="py-4 px-3 text-right tabular-nums text-slate-600 dark:text-zinc-300">
                              {sub.memory > 0 ? `${sub.memory} MB` : "—"}
                            </td>
                            <td className={`py-4 px-3 whitespace-nowrap ${MUTED}`}>
                              {date} <span className="text-slate-400 dark:text-zinc-500">{time}</span>
                            </td>

                            {/* Action opens the actual problem */}
                            <td className="py-4 pl-3 text-right">
                              {prob._id ? (
                                <Link
                                  to={`/problem/${prob._id}`}
                                  className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 dark:text-zinc-400 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                                >
                                  View problem
                                  <ArrowUpRight size={14} />
                                </Link>
                              ) : (
                                <span className="text-slate-400 dark:text-zinc-600">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.total > 0 && (
                <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 border-t ${BORDER} pt-4 text-sm ${MUTED}`}>
                  <p className="tabular-nums">
                    {from}–{to} of {pagination.total.toLocaleString()}
                  </p>

                  <div className="flex items-center gap-5">
                    <label className="flex items-center gap-2">
                      Rows
                      <Select value={String(limit)} onChange={(v) => update({ limit: parseInt(v, 10) })} label="Rows per page">
                        <option value="10">10</option>
                        <option value="20">20</option>
                        <option value="50">50</option>
                      </Select>
                    </label>

                    <nav className="flex items-center gap-1" aria-label="Pagination">
                      <button
                        type="button"
                        onClick={() => goToPage(page - 1)}
                        disabled={page <= 1}
                        aria-label="Previous page"
                        className="size-8 grid place-items-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      {pageWindow(page, pagination.totalPages).map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => goToPage(n)}
                          aria-current={n === page ? "page" : undefined}
                          className={`size-8 rounded-lg font-medium tabular-nums transition cursor-pointer active:scale-95 ${
                            n === page
                              ? "bg-emerald-600 text-white shadow-sm"
                              : "hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-600 dark:text-zinc-300"
                          }`}
                        >
                          {n}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => goToPage(page + 1)}
                        disabled={page >= pagination.totalPages}
                        aria-label="Next page"
                        className="size-8 grid place-items-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </nav>
                  </div>
                </div>
              )}
            </section>
          </div>
        </main>
    </>
  );
}