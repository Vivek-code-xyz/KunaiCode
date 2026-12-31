import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useSelector, useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import ThemeSelector from "../components/ThemeSelector.jsx";
import XpBadge from "../components/XpBadge.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import UserMenu from "../components/UserMenu.jsx";
import { CardBackdrop } from "../components/ui/CardBackdrop.jsx";
import { useInfiniteProblems } from "../hooks/useInfiniteProblems.js";
import { logoutUser } from "../Redux/authSlice.js";
import {
  Menu,
  X,
  Zap,
  Trophy,
  Layers,
  FolderKanban,
  User as UserIcon,
  LogOut,
  Search,
  Star,
  CheckCircle2,
  Circle,
  ArrowUp,
  ArrowDown,
  RotateCcw,
} from "lucide-react";

/* ───────────── design tokens (shared with the other pages) ───────────── */

const SURFACE =
  "bg-white dark:bg-[#1f1f23] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_16px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_6px_20px_-8px_rgba(0,0,0,0.5)]";
const DIVIDER = "border-slate-200/70 dark:border-white/[0.07]";
const MUTED = "text-slate-500 dark:text-zinc-400";
const SECTION_TITLE = "text-base font-semibold text-slate-900 dark:text-zinc-50";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60";
const FIELD =
  "ring-1 ring-slate-200 dark:ring-white/[0.09] bg-slate-50 dark:bg-white/[0.04] focus:outline-none focus:ring-emerald-500 transition";

const styles = `
@keyframes pp-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes pp-pop  { from { opacity: 0; transform: scale(.97) translateY(-4px); } to { opacity: 1; transform: none; } }
@keyframes pp-slide { from { transform: translateX(100%); } to { transform: none; } }
.pp-fade  { animation: pp-fade .35s ease-out backwards; }
.pp-pop   { transform-origin: top right; animation: pp-pop .15s ease-out both; }
.pp-slide { animation: pp-slide .22s ease-out both; }
@media (prefers-reduced-motion: reduce) { .pp-fade, .pp-pop, .pp-slide { animation: none; } }
`;

/* ───────────── constants & helpers ───────────── */

const SORT_OPTIONS = [
  { value: "recent", label: "Date added" },
  { value: "title", label: "Title" },
  { value: "difficulty", label: "Difficulty" },
];

const DIFFICULTY_STYLE = {
  easy: { text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  medium: { text: "text-amber-700 dark:text-amber-400", dot: "bg-amber-500" },
  hard: { text: "text-rose-700 dark:text-rose-400", dot: "bg-rose-500" },
};
const DIFFICULTY_ORDER = { easy: 0, medium: 1, hard: 2 };

const cap = (s = "") => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

const toTagList = (tags) =>
  Array.isArray(tags)
    ? tags.filter(Boolean)
    : typeof tags === "string"
    ? tags.split(",").map((t) => t.trim()).filter(Boolean)
    : [];

function useDismiss(ref, open, onClose) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && onClose();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, ref, onClose]);
}

/* ───────────── small pieces ───────────── */

function Select({ value, onChange, label, children }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
    >
      {children}
    </select>
  );
}

function IconButton({ className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`grid size-9 place-items-center rounded-lg ${FIELD} text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] active:scale-95 cursor-pointer ${className}`}
    />
  );
}

function Difficulty({ value }) {
  const s = DIFFICULTY_STYLE[value];
  if (!s) return <span className={`text-sm ${MUTED}`}>—</span>;
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${s.text}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {cap(value)}
    </span>
  );
}

/* First tag + "+N". The hover card is fixed-positioned so the table's scroll wrapper can't clip it. */
function TagCell({ tags }) {
  const [pos, setPos] = useState(null);
  if (!tags.length) return <span className="text-slate-400 dark:text-zinc-600">—</span>;
  const [first, ...rest] = tags;

  const show = (e) => {
    if (!rest.length) return;
    const r = e.currentTarget.getBoundingClientRect();
    setPos({ top: r.bottom + 8, left: r.left });
  };
  const hide = () => setPos(null);
  const chip =
    "rounded-md bg-slate-100 dark:bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-600 dark:text-zinc-300";

  return (
    <div
      className="inline-flex items-center gap-1.5"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      tabIndex={rest.length ? 0 : -1}
    >
      <span className={chip}>{first}</span>
      {rest.length > 0 && (
        <span className={`text-[11px] font-semibold tabular-nums ${MUTED}`}>+{rest.length}</span>
      )}

      {pos &&
        createPortal(
          <div
            style={{ top: pos.top, left: pos.left }}
            className="pp-pop fixed z-50 flex max-w-xs pointer-events-none flex-wrap gap-1.5 rounded-xl bg-white dark:bg-[#222226] p-3 ring-1 ring-slate-200/70 dark:ring-white/[0.07] shadow-[0_8px_30px_-8px_rgba(15,23,42,0.25)] dark:shadow-[0_8px_30px_-8px_rgba(0,0,0,0.7)]"
          >
            {tags.map((t) => (
              <span key={t} className={chip}>
                {t}
              </span>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}

const TOPIC_PALETTE = [
  { base: "#10b981", wave1: "#047857", wave2: "#34d399" },
  { base: "#0ea5e9", wave1: "#0369a1", wave2: "#38bdf8" },
  { base: "#f43f5e", wave1: "#be123c", wave2: "#fb7185" },
  { base: "#f59e0b", wave1: "#b45309", wave2: "#fbbf24" },
  { base: "#6366f1", wave1: "#4338ca", wave2: "#818cf8" },
  { base: "#14b8a6", wave1: "#0f766e", wave2: "#2dd4bf" },
  { base: "#ec4899", wave1: "#9d174d", wave2: "#f472b6" },
  { base: "#8b5cf6", wave1: "#5b21b6", wave2: "#a78bfa" },
  { base: "#ea580c", wave1: "#9a3412", wave2: "#fb923c" },
  { base: "#06b6d4", wave1: "#155e75", wave2: "#22d3ee" },
];

const topicPaletteFor = (name, idx) => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return TOPIC_PALETTE[(hash + idx * 3) % TOPIC_PALETTE.length];
};

function TopicList({ topics, selectedTag, onSelect, totalSolved, totalProblems }) {
  const selected = (selectedTag || "").toLowerCase();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 pb-3.5">
        <h2 className={SECTION_TITLE}>Topics</h2>
        <p className={`mt-0.5 text-sm tabular-nums ${MUTED}`}>
          {totalSolved} of {totalProblems} solved
        </p>
      </div>

      <ul className="pp-thin-scroll -mx-1 grid flex-1 min-h-0 grid-cols-2 auto-rows-max gap-2.5 overflow-y-auto px-1 py-1">
        {topics.length === 0 && <li className={`col-span-2 px-3 py-2 text-sm ${MUTED}`}>No topics yet</li>}
        {topics.map((t, idx) => {
          const active = String(t.name).toLowerCase() === selected;
          const pal = topicPaletteFor(String(t.name), idx);
          return (
            <li key={t.name}>
              <button
                type="button"
                onClick={() => onSelect(t.name)}
                aria-pressed={active}
                style={{ backgroundColor: pal.base }}
                className={`group relative flex h-[86px] w-full flex-col justify-between overflow-hidden rounded-xl p-3 text-left text-white shadow-sm transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer ${FOCUS} ${
                  active
                    ? "ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-[#1f1f23]"
                    : ""
                }`}
              >
                {/* Flowing organic card-deck wave layers */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 160 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <path
                    d="M78,-10 C98,25 68,55 105,82 C125,96 148,96 168,85 L168,-10 Z"
                    fill={pal.wave1}
                    fillOpacity="0.88"
                  />
                  <path
                    d="M-10,68 C25,52 55,86 95,70 C122,58 142,72 168,62 L168,110 L-10,110 Z"
                    fill={pal.wave2}
                    fillOpacity="0.55"
                  />
                </svg>

                <span className="relative z-10 line-clamp-2 text-xs font-bold leading-snug tracking-tight capitalize drop-shadow-xs">
                  {t.name}
                </span>

                <div className="relative z-10 flex items-center justify-between gap-1">
                  <span className="rounded-md bg-black/25 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                    {t.solved != null ? `${t.solved}/${t.total}` : t.total}
                  </span>
                  <span className="flex items-center" aria-hidden="true">
                    <span className="size-3 rounded-full bg-white/75" />
                    <span className="-ml-1.5 size-3 rounded-full bg-white/45" />
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const getSubtitle = (problem) => {
  const clean = (problem.description || "")
    .replace(/<[^>]*>?/gm, "")
    .replace(/[#*`_~]/g, "")
    .trim();
  return clean ? clean.slice(0, 68) + (clean.length > 68 ? "..." : "") : "";
};

function ProblemRow({ problem, solved, favorite, onToggleFavorite }) {
  const navigate = useNavigate();
  const tags = toTagList(problem.tags);
  const diff = (problem.difficulty || "").toLowerCase();
  const subtitle = getSubtitle(problem);

  return (
    <tr
      onClick={() => navigate(`/problem/${problem._id}`)}
      className="group cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]"
    >
      <td className="py-4 px-4 w-16 whitespace-nowrap text-sm font-semibold tabular-nums text-slate-500 dark:text-zinc-400">
        {problem.problemNumber ?? "—"}
      </td>
      <td className="py-4 px-6 whitespace-nowrap">
        {solved ? (
          <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 size={17} />
            Solved
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 text-sm text-slate-400 dark:text-zinc-500">
            <Circle size={16} />
            Not attempted
          </span>
        )}
      </td>

      <td className="py-4 px-6">
        <div className="text-base font-medium text-slate-900 dark:text-zinc-100 transition-colors group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
          {problem.title || "Untitled problem"}
        </div>
        {subtitle && <p className={`mt-0.5 text-sm line-clamp-1 ${MUTED}`}>{subtitle}</p>}
      </td>

      <td className="py-4 px-6 whitespace-nowrap">
        <Difficulty value={diff} />
      </td>

      <td className="py-4 px-6">
        <TagCell tags={tags} />
      </td>

      <td className="py-4 px-6 text-right">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(problem._id);
          }}
          aria-pressed={favorite}
          aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
          className={`grid size-8 place-items-center rounded-lg transition active:scale-90 cursor-pointer ${FOCUS} ${
            favorite
              ? "text-amber-500"
              : "text-slate-300 dark:text-zinc-600 hover:text-amber-500 dark:hover:text-amber-400"
          }`}
        >
          <Star size={17} className={favorite ? "fill-current" : ""} />
        </button>
      </td>
    </tr>
  );
}

/* ───────────── page ───────────── */

export default function PracticePage() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [topicDrawerOpen, setTopicDrawerOpen] = useState(false);

  const {
    allProblems,
    solvedSet,
    visibleProblems,
    totalFilteredCount,
    loading,
    error,
    reload,
    hasMore,
    sentinelRef,
    search,
    setSearch,
    difficulty,
    setDifficulty,
    selectedTag,
    setSelectedTag,
    sortBy,
    setSortBy,
    sortOrder,
    toggleSortOrder,
    resetFilters,
    tagsStats,
    favorites,
    toggleFavorite,
    favoritesOnly,
    setFavoritesOnly,
  } = useInfiniteProblems();

  const difficultyOptions = useMemo(() => {
    const present = new Set((allProblems || []).map((p) => (p.difficulty || "").toLowerCase()).filter(Boolean));
    return Object.keys(DIFFICULTY_ORDER).filter((d) => present.has(d));
  }, [allProblems]);

  const topics = useMemo(
    () => [...(tagsStats || [])].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
    [tagsStats]
  );

  const totalProblems = allProblems.length;
  const totalSolved = solvedSet.size;
  const pct = totalProblems ? Math.round((totalSolved / totalProblems) * 100) : 0;

  const hasFilters =
    search.trim() !== "" ||
    difficulty !== "all" ||
    !!selectedTag ||
    favoritesOnly ||
    sortBy !== "recent" ||
    sortOrder !== "desc";

  const resultText = loading
    ? "Loading problems…"
    : error
    ? ""
    : `${totalFilteredCount.toLocaleString()} ${totalFilteredCount === 1 ? "problem" : "problems"}`;

  // Back to the top whenever the list changes underneath the reader
  const mainRef = useRef(null);
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [search, difficulty, selectedTag, sortBy, sortOrder, favoritesOnly]);

  const handleSelectTag = (tag) => {
    setSelectedTag((selectedTag || "").toLowerCase() === String(tag).toLowerCase() ? "" : tag);
    setTopicDrawerOpen(false);
  };

  useEffect(() => {
    if (!topicDrawerOpen) return;
    const onKey = (e) => e.key === "Escape" && setTopicDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [topicDrawerOpen]);

  const name = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.username || "Account" : "";
  const menuItem =
    "flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors";

  return (
    <>
      <style>{styles}</style>

        <main ref={mainRef} className="flex-1 min-w-0 overflow-y-auto scroll-smooth">
          <div className="pp-fade mx-auto w-full max-w-[1280px] px-4 sm:px-8 py-8 space-y-6">
            {/* Title */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Practice</h1>
                <p className={`mt-1 text-base ${MUTED}`}>Work through data structures and algorithms, one problem at a time.</p>
              </div>

              <button
                type="button"
                onClick={() => setTopicDrawerOpen(true)}
                className={`xl:hidden shrink-0 inline-flex h-9 items-center gap-2 rounded-lg bg-white dark:bg-[#1f1f23] px-3 text-sm font-medium text-slate-700 dark:text-zinc-200 ring-1 ring-slate-200/70 dark:ring-white/[0.07] shadow-sm hover:bg-slate-50 dark:hover:bg-white/[0.04] active:scale-[0.97] transition cursor-pointer ${FOCUS}`}
              >
                <Layers size={15} className="text-emerald-600 dark:text-emerald-400" />
                Topics
                {selectedTag && <span className="size-2 rounded-full bg-emerald-500" aria-label="A topic is selected" />}
              </button>
            </div>

            <div className="grid xl:grid-cols-[minmax(0,1fr)_20rem] gap-6 items-start">
              {/* Left column: progress + problems */}
              <div className="min-w-0 space-y-6">
                {totalProblems > 0 && (
                  <section className={`${SURFACE} relative overflow-hidden p-7`}>
                    {/* Greyish-black geometric banner shapes (inspired by reference composition) */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                      <div className="absolute -left-20 top-1/2 -translate-y-1/2 size-48 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.035]" />
                      <div className="hidden sm:block absolute right-0 inset-y-0 w-[44%] max-w-sm">
                        <div className="absolute right-28 -top-10 size-24 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.04]" />
                        <div className="absolute right-0 top-0 size-32 bg-slate-900/[0.05] dark:bg-black/30 [clip-path:polygon(100%_0,0_0,100%_100%)]" />
                        <div className="absolute right-24 top-1/2 -translate-y-1/2 size-24 bg-slate-900/[0.035] dark:bg-white/[0.03]" />
                        <div className="absolute right-48 top-1/2 h-12 w-24 rounded-b-full bg-slate-900/[0.04] dark:bg-white/[0.035]" />
                        <div className="absolute right-0 -bottom-10 size-32 rounded-full bg-slate-900/[0.05] dark:bg-black/25" />
                      </div>
                    </div>

                    <div className="relative z-10 flex items-end justify-between gap-4">
                      <div>
                        <p className={`text-sm font-medium ${MUTED}`}>Your progress</p>
                        <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
                          {totalSolved}
                          <span className={`ml-1.5 text-base font-medium ${MUTED}`}>of {totalProblems} solved</span>
                        </p>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-[#141417] ring-1 ring-slate-200/80 dark:ring-white/10 px-4 py-1.5 text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {pct}%
                      </span>
                    </div>
                    <div
                      className="relative z-10 mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Problems solved"
                    >
                      <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
                    </div>
                  </section>
                )}

                <section className={`${SURFACE} relative overflow-hidden`}>
                  <CardBackdrop variant={0} />
                  {/* Controls */}
                  <div className="relative z-10 p-6 pb-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative min-w-[200px] flex-1">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search problems"
                          aria-label="Search problems"
                          className={`h-9 w-full rounded-lg ${FIELD} pl-9 pr-3 text-sm text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500`}
                        />
                      </div>

                      <Select value={difficulty} onChange={setDifficulty} label="Difficulty">
                        <option value="all">All difficulties</option>
                        {difficultyOptions.map((d) => (
                          <option key={d} value={d}>
                            {cap(d)}
                          </option>
                        ))}
                      </Select>

                      <Select value={sortBy} onChange={setSortBy} label="Sort by">
                        {SORT_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Select>

                      <IconButton
                        onClick={toggleSortOrder}
                        aria-label={`Sort order: ${sortOrder === "asc" ? "ascending" : "descending"}`}
                        title={sortOrder === "asc" ? "Ascending" : "Descending"}
                      >
                        {sortOrder === "asc" ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                      </IconButton>

                      <button
                        type="button"
                        onClick={() => setFavoritesOnly((v) => !v)}
                        aria-pressed={favoritesOnly}
                        className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition active:scale-[0.97] cursor-pointer ${FOCUS} ${
                          favoritesOnly
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-1 ring-amber-500/40"
                            : `${FIELD} text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.08]`
                        }`}
                      >
                        <Star size={15} className={favoritesOnly ? "fill-current" : ""} />
                        Favorites
                        <span className="text-xs tabular-nums opacity-70">{favorites.size}</span>
                      </button>
                    </div>

                    {/* Result line + active filters */}
                    <div className="mt-4 flex min-h-7 flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                      <span className={`tabular-nums ${MUTED}`}>{resultText}</span>

                      {selectedTag && (
                        <button
                          type="button"
                          onClick={() => setSelectedTag("")}
                          className={`inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2.5 py-1 text-sm font-medium capitalize text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 transition-colors cursor-pointer ${FOCUS}`}
                          aria-label={`Remove topic filter ${selectedTag}`}
                        >
                          {selectedTag}
                          <X size={13} />
                        </button>
                      )}

                      {hasFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className={`inline-flex items-center gap-1.5 rounded-md text-sm font-medium ${MUTED} hover:text-slate-800 dark:hover:text-zinc-100 transition-colors cursor-pointer ${FOCUS}`}
                        >
                          <RotateCcw size={13} />
                          Clear all
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left border-collapse">
                      <thead>
                        <tr className={`border-y ${DIVIDER} text-sm ${MUTED}`}>
                          <th className="py-3.5 px-4 w-16 font-medium">#</th>
                          <th className="py-3.5 px-6 w-40 font-medium">Status</th>
                          <th className="py-3.5 px-6 font-medium">Problem</th>
                          <th className="py-3.5 px-6 w-36 font-medium">Difficulty</th>
                          <th className="py-3.5 px-6 w-48 font-medium">Tags</th>
                          <th className="py-3.5 px-6 w-16" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                        {loading &&
                          Array.from({ length: 8 }, (_, i) => (
                            <tr key={i} className="animate-pulse">
                              <td colSpan={6} className="py-5 px-6">
                                <div className="h-4 rounded bg-slate-200/70 dark:bg-white/[0.06]" style={{ width: `${70 - (i % 4) * 10}%` }} />
                              </td>
                            </tr>
                          ))}

                        {!loading &&
                          visibleProblems.map((p) => (
                            <ProblemRow
                              key={p._id}
                              problem={p}
                              solved={solvedSet.has(p._id)}
                              favorite={favorites.has(p._id)}
                              onToggleFavorite={toggleFavorite}
                            />
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {!loading && error && (
                    <div className="py-16 text-center">
                      <p className="text-base font-medium text-slate-800 dark:text-zinc-200">Couldn't load problems</p>
                      <p className={`mt-1 text-sm ${MUTED}`}>{error}</p>
                      <button
                        type="button"
                        onClick={reload}
                        className={`mt-3 rounded-sm text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 cursor-pointer ${FOCUS}`}
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {!loading && !error && visibleProblems.length === 0 && (
                    <div className="py-16 text-center">
                      <p className="text-base font-medium text-slate-800 dark:text-zinc-200">No problems match your filters</p>
                      <p className={`mt-1 text-sm ${MUTED}`}>Try a different search, topic or difficulty.</p>
                      <button
                        type="button"
                        onClick={resetFilters}
                        className={`mt-3 rounded-sm text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 cursor-pointer ${FOCUS}`}
                      >
                        Clear filters
                      </button>
                    </div>
                  )}

                  {/* Infinite scroll sentinel */}
                  {!loading && hasMore && <div ref={sentinelRef} className="h-12" aria-hidden="true" />}

                  {!loading && !hasMore && visibleProblems.length > 0 && (
                    <p className={`border-t border-slate-100 dark:border-white/[0.05] py-5 text-center text-sm ${MUTED}`}>You've reached the end.</p>
                  )}
                </section>
              </div>

              {/* Topics card (wide screens) */}
              <aside
                className={`${SURFACE} hidden xl:flex xl:flex-col sticky top-0 p-5 h-[calc(100vh-6.5rem)] overflow-hidden`}
                aria-label="Topics"
              >
                <TopicList
                  topics={topics}
                  selectedTag={selectedTag}
                  onSelect={handleSelectTag}
                  totalSolved={totalSolved}
                  totalProblems={totalProblems}
                />
              </aside>
            </div>
          </div>
        </main>

      {/* Topics drawer (smaller screens) */}
      {topicDrawerOpen && (
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Filter by topic">
          <div className="absolute inset-0 bg-black/50" onClick={() => setTopicDrawerOpen(false)} />
          <div className="pp-slide absolute inset-y-0 right-0 flex w-full max-w-xs flex-col bg-white dark:bg-[#1f1f23] px-5 py-5 shadow-[-8px_0_30px_-10px_rgba(0,0,0,0.4)]">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setTopicDrawerOpen(false)}
                aria-label="Close topics"
                className={`rounded-lg p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer ${FOCUS}`}
              >
                <X size={18} />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <TopicList
                topics={topics}
                selectedTag={selectedTag}
                onSelect={handleSelectTag}
                totalSolved={totalSolved}
                totalProblems={totalProblems}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}