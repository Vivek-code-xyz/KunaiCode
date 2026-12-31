import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import axiosClient from "../utils/axiosClient";
import ThemeSelector from "../components/ThemeSelector";
import BrandLogo from "../components/BrandLogo";
import UserMenu from "../components/UserMenu";
import { CardBackdrop } from "../components/ui/CardBackdrop";
import Sidebar from "../components/Sidebar";
import { logoutUser } from "../Redux/authSlice";
import {
  Trophy,
  Crown,
  RotateCcw,
  ArrowRight,
  Search,
  User as UserIcon,
  LogOut,
  FolderKanban,
  Menu,
  X,
  AlertCircle,
} from "lucide-react";

/* ───────────── constants & helpers ───────────── */

// BORDER is kept exactly as before because the podium cards use it.
const BORDER = "border-slate-200 dark:border-[#3a3a3a]";
const MUTED = "text-slate-500 dark:text-zinc-400";

// Shared design tokens (same as the other pages)
const SURFACE =
  "bg-white dark:bg-[#1f1f23] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_16px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_6px_20px_-8px_rgba(0,0,0,0.5)]";
const DIVIDER = "border-slate-200/70 dark:border-white/[0.07]";
const SECTION_TITLE = "text-base font-semibold text-slate-900 dark:text-zinc-50";
const FIELD =
  "ring-1 ring-slate-200 dark:ring-white/[0.09] bg-white dark:bg-[#1f1f23] shadow-sm focus:outline-none focus:ring-emerald-500 transition";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60";

const styles = `
@keyframes lb-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes lb-pop  { from { opacity: 0; transform: scale(.97) translateY(-4px); } to { opacity: 1; transform: none; } }
.lb-fade { animation: lb-fade .35s ease-out backwards; }
.lb-pop  { transform-origin: top right; animation: lb-pop .15s ease-out both; }
@media (prefers-reduced-motion: reduce) { .lb-fade, .lb-pop { animation: none; } }
`;

const PERIODS = [
  { id: "week", label: "This week", phrase: "this week" },
  { id: "month", label: "This month", phrase: "this month" },
  { id: "all", label: "All time", phrase: "of all time" },
];

const MEDAL = {
  1: {
    label: "1st place",
    surface:
      "bg-[#fde6c4] border-[#f0c078] dark:bg-[#2a2115] dark:border-[#E8B744]/30",
    pill: "bg-white text-[#b45309] dark:bg-[#E8B744]/15 dark:text-[#fbbf24]",
    ring: "border-[#E8B744]",
    badge: "bg-[#E8B744] text-[#3b2f0f]",
    shapeFill: "text-[#d97706]/18 dark:text-[#E8B744]/15",
    numeral: "text-[#b45309]/10 dark:text-[#E8B744]/12",
  },
  2: {
    label: "2nd place",
    surface:
      "bg-[#e5e3f1] border-[#c5c0de] dark:bg-[#22212c] dark:border-[#A8B6C8]/25",
    pill: "bg-white text-[#4f46e5] dark:bg-[#A8B6C8]/15 dark:text-[#cbd5e1]",
    ring: "border-[#A8B6C8]",
    badge: "bg-[#A8B6C8] text-[#27303b]",
    shapeFill: "text-[#6366f1]/15 dark:text-[#A8B6C8]/15",
    numeral: "text-[#4f46e5]/10 dark:text-[#A8B6C8]/12",
  },
  3: {
    label: "3rd place",
    surface:
      "bg-[#d8eedf] border-[#a5d6b5] dark:bg-[#17261d] dark:border-emerald-500/25",
    pill: "bg-white text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
    ring: "border-emerald-500 dark:border-emerald-400",
    badge: "bg-emerald-500 text-white",
    shapeFill: "text-emerald-600/18 dark:text-emerald-400/15",
    numeral: "text-emerald-700/10 dark:text-emerald-400/12",
  },
};

// Colors for rank numbers in the table
const RANK_TEXT = {
  1: "text-[#B8861B] dark:text-[#E8B744]",
  2: "text-slate-500 dark:text-[#A8B6C8]",
  3: "text-[#A8643A] dark:text-[#C68152]",
};

const num = (n) => (n == null ? "—" : Number(n).toLocaleString());
const fullName = (u) => `${u?.firstName || ""} ${u?.lastName || ""}`.trim();
const displayName = (u) => fullName(u) || u?.username || "Coder";
const initial = (u) => (displayName(u).charAt(0) || "U").toUpperCase();

function useDismiss(ref, open, onClose) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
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

function Avatar({ user, className = "size-8", textClass = "text-xs" }) {
  return (
    <div
      className={`${className} shrink-0 overflow-hidden rounded-full bg-slate-200 dark:bg-[#333] flex items-center justify-center`}
    >
      {user?.avatar ? (
        <img src={user.avatar} alt={displayName(user)} className="size-full object-cover" />
      ) : (
        <span className={`font-bold text-slate-600 dark:text-zinc-300 ${textClass}`}>{initial(user)}</span>
      )}
    </div>
  );
}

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

/* Podium card: unchanged */
function PodiumCard({ coder, place }) {
  const m = MEDAL[place];
  const first = place === 1;
  const order = place === 1 ? "order-1 md:order-2" : place === 2 ? "order-2 md:order-1" : "order-3";

  return (
    <article
      className={`${order} relative flex flex-col overflow-hidden rounded-2xl border shadow-[0_2px_12px_-4px_rgba(15,23,42,0.08)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] ${m.surface} ${
        first ? "md:min-h-[296px]" : "md:min-h-[256px]"
      }`}
    >
      {/* Top-left rank pill */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-4">
        <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide shadow-2xs ${m.pill}`}>
          {m.label}
        </span>
      </div>

      {/* Profile + crisp solid geometric silhouette */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-5 pb-5 pt-3 text-center">
        {/* Stylized solid geometric silhouette per rank */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className={`pointer-events-none absolute -bottom-2 right-2 w-28 h-28 ${m.shapeFill}`}
          fill="currentColor"
        >
          {place === 1 && (
            <path d="M46 12 H74 V42 C92 48 102 64 102 82 C102 103 83 118 60 118 C37 118 18 103 18 82 C18 64 28 48 46 42 Z" />
          )}
          {place === 2 && (
            <path d="M62 14 A46 46 0 1 1 62 106 Z" />
          )}
          {place === 3 && (
            <path d="M60 10 L76 68 L112 110 L60 92 L8 110 L44 68 Z" />
          )}
        </svg>

        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1 left-4 select-none font-black leading-none ${m.numeral} ${
            first ? "text-7xl" : "text-6xl"
          }`}
        >
          {place}
        </span>

        <div className="relative z-10">
          {first && <Crown size={20} className="mx-auto mb-2 fill-[#E8B744] text-[#E8B744]" aria-hidden="true" />}
          <div className="relative w-fit mx-auto">
            <div className={`rounded-full border-2 ${m.ring} p-0.5 bg-white/60 dark:bg-black/20`}>
              <Avatar user={coder} className={first ? "size-20" : "size-16"} textClass={first ? "text-2xl" : "text-xl"} />
            </div>
            <span
              className={`absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full border-2 border-white dark:border-[#1f1f23] text-[11px] font-bold ${m.badge}`}
            >
              {place}
            </span>
          </div>

          <h3 className="mt-3 max-w-full truncate text-base font-bold text-slate-900 dark:text-white">
            {displayName(coder)}
          </h3>
          {coder.username && (
            <p className="max-w-full truncate text-xs text-slate-600 dark:text-zinc-400">@{coder.username}</p>
          )}
        </div>
      </div>

      {/* Stats */}
      <dl className="relative z-10 grid grid-cols-2 divide-x divide-black/[0.08] dark:divide-white/[0.08] border-t border-black/[0.08] dark:border-white/[0.08] bg-white/35 dark:bg-black/20 text-center">
        <div className="py-3">
          <dd className="text-base font-bold tabular-nums text-slate-900 dark:text-white">{num(coder.problemsSolvedCount)}</dd>
          <dt className="text-[11px] font-medium text-slate-600 dark:text-zinc-400">Problems solved</dt>
        </div>
        <div className="py-3">
          <dd className="text-base font-bold tabular-nums text-slate-900 dark:text-white">{num(coder.xp)}</dd>
          <dt className="text-[11px] font-medium text-slate-600 dark:text-zinc-400">Total XP</dt>
        </div>
      </dl>
    </article>
  );
}

/* ───────────── page ───────────── */

export default function Leaderboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user: currentUser } = useSelector((state) => state.auth);

  const [leaderboard, setLeaderboard] = useState([]);
  const [userRank, setUserRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [period, setPeriod] = useState("week");
  const [refreshKey, setRefreshKey] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // One fetch for the selected period. Older requests are cancelled so a slow
  // response can never overwrite a newer one.
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);

    axiosClient
      .get("/user/leaderboard", { params: { period }, signal: ctrl.signal })
      .then(({ data }) => {
        setLeaderboard(Array.isArray(data?.leaderboard) ? data.leaderboard : []);
        setUserRank(data?.userRank || null);
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        console.error("Failed to load leaderboard:", err);
        setError("Couldn't load the leaderboard. Please try again.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });

    return () => ctrl.abort();
  }, [period, refreshKey]);

  // Always have a rank, even if the API omits it
  const ranked = useMemo(() => leaderboard.map((u, i) => ({ ...u, rank: u.rank ?? i + 1 })), [leaderboard]);

  const query = searchTerm.trim().toLowerCase();
  const rows = useMemo(() => {
    if (!query) return ranked.slice(0, 10);
    return ranked.filter(
      (u) => (u.username || "").toLowerCase().includes(query) || fullName(u).toLowerCase().includes(query)
    );
  }, [ranked, query]);

  const podium = !query ? ranked.slice(0, 3) : [];
  const initialLoad = loading && leaderboard.length === 0;
  const phrase = PERIODS.find((p) => p.id === period)?.phrase;

  const myXp = currentUser?.xp ?? userRank?.xp;
  const me = { ...currentUser, ...userRank };

  const menuItem =
    "flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors";

  return (
    <>
      <style>{styles}</style>

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <main className="flex-1 overflow-y-auto">
            <div className="lb-fade mx-auto w-full max-w-4xl px-4 sm:px-8 py-8 space-y-8">
              {/* Title + controls */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Leaderboard</h1>
                  <p className={`mt-1 text-base ${MUTED}`}>The top coders {phrase}, ranked by XP.</p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search coders"
                      aria-label="Search coders"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={`h-9 w-36 sm:w-48 rounded-lg ${FIELD} pl-9 pr-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500`}
                    />
                  </div>

                  <Select value={period} onChange={setPeriod} label="Time period">
                    {PERIODS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </Select>

                  <button
                    type="button"
                    onClick={() => setRefreshKey((k) => k + 1)}
                    disabled={loading}
                    aria-label="Refresh leaderboard"
                    title="Refresh"
                    className={`grid size-9 place-items-center rounded-lg ${FIELD} text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] active:scale-95 disabled:opacity-50 cursor-pointer`}
                  >
                    <RotateCcw size={15} className={loading && !initialLoad ? "animate-spin text-emerald-500" : ""} />
                  </button>
                </div>
              </div>

              {/* Top three (cards unchanged) */}
              {podium.length > 0 && !error && (
                <section
                  className="mx-auto grid max-w-3xl grid-cols-1 items-end gap-4 md:grid-cols-3 sm:gap-5"
                  aria-label="Top three"
                >
                  {podium.map((coder, i) => (
                    <PodiumCard key={coder._id ?? i} coder={coder} place={i + 1} />
                  ))}
                </section>
              )}

              {/* Rankings */}
              <section className={`${SURFACE} relative overflow-hidden`}>
                <CardBackdrop variant={1} />
                <div className="relative z-10 flex items-baseline justify-between px-6 pt-6 pb-4">
                  <h2 className={SECTION_TITLE}>{query ? "Search results" : "Top 10"}</h2>
                  {!error && !initialLoad && (
                    <span className={`text-sm tabular-nums ${MUTED}`}>
                      {rows.length} {rows.length === 1 ? "coder" : "coders"}
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-y ${DIVIDER} text-sm ${MUTED}`}>
                        <th className="py-3.5 pl-6 pr-3 w-20 font-medium">Rank</th>
                        <th className="py-3.5 px-3 font-medium">Coder</th>
                        <th className="hidden sm:table-cell py-3.5 px-3 w-32 text-right font-medium">Solved</th>
                        <th className="py-3.5 pl-3 pr-6 w-32 text-right font-medium">XP</th>
                      </tr>
                    </thead>

                    <tbody className={`divide-y divide-slate-100 dark:divide-white/[0.05] transition-opacity ${loading && !initialLoad ? "opacity-50" : ""}`}>
                      {initialLoad &&
                        Array.from({ length: 7 }, (_, i) => (
                          <tr key={i} className="animate-pulse">
                            <td colSpan={4} className="py-4 px-6">
                              <div className="flex items-center gap-3">
                                <div className="size-8 rounded-full bg-slate-200/70 dark:bg-white/[0.06]" />
                                <div className="h-3 rounded bg-slate-200/70 dark:bg-white/[0.06]" style={{ width: `${60 - i * 4}%` }} />
                              </div>
                            </td>
                          </tr>
                        ))}

                      {!initialLoad && error && (
                        <tr>
                          <td colSpan={4} className="py-16 text-center">
                            <AlertCircle className="mx-auto mb-2 text-rose-500" size={22} />
                            <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">{error}</p>
                            <button
                              type="button"
                              onClick={() => setRefreshKey((k) => k + 1)}
                              className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              Try again
                            </button>
                          </td>
                        </tr>
                      )}

                      {!initialLoad && !error && rows.length === 0 && (
                        <tr>
                          <td colSpan={4} className={`py-14 text-center text-sm ${MUTED}`}>
                            {query ? `No coders match "${searchTerm.trim()}"` : "No one is on the board yet."}
                          </td>
                        </tr>
                      )}

                      {!error &&
                        rows.map((coder) => {
                          const isMe = currentUser && String(currentUser._id) === String(coder._id);
                          return (
                            <tr
                              key={coder._id ?? coder.rank}
                              className={`transition-colors ${
                                isMe ? "bg-emerald-500/[0.06]" : "hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                              }`}
                            >
                              <td className={`py-4 pl-6 pr-3 text-base font-semibold tabular-nums ${RANK_TEXT[coder.rank] || MUTED}`}>
                                {coder.rank}
                              </td>

                              <td className="py-4 px-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <Avatar user={coder} className="size-9" textClass="text-sm" />
                                  <div className="min-w-0">
                                    <p className="flex items-center gap-2 text-base font-medium text-slate-900 dark:text-zinc-100">
                                      <span className="truncate">{displayName(coder)}</span>
                                      {isMe && (
                                        <span className="shrink-0 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                          You
                                        </span>
                                      )}
                                    </p>
                                    {coder.username && <p className={`truncate text-sm ${MUTED}`}>@{coder.username}</p>}
                                  </div>
                                </div>
                              </td>

                              <td className="hidden sm:table-cell py-4 px-3 text-right text-sm tabular-nums text-slate-700 dark:text-zinc-300">
                                {num(coder.problemsSolvedCount)}
                              </td>
                              <td className="py-4 pl-3 pr-6 text-right text-base font-semibold tabular-nums text-slate-900 dark:text-zinc-50">
                                {num(coder.xp)}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </main>

          {/* Pinned "your rank" card */}
          <footer className="shrink-0 px-4 sm:px-8 pb-4 pt-1">
            <div className={`${SURFACE} mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-6 py-3.5`}>
              {currentUser ? (
                <>
                  <div className="flex items-center gap-5 min-w-0">
                    <div className="shrink-0">
                      <span className={`block text-xs ${MUTED}`}>Your rank</span>
                      <span className="text-xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">
                        {userRank?.rank != null ? `#${userRank.rank}` : "—"}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar user={me} className="size-9" textClass="text-sm" />
                      <div className="hidden min-[450px]:block min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{displayName(me)}</p>
                        {me.username && <p className={`truncate text-xs ${MUTED}`}>@{me.username}</p>}
                      </div>
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center gap-8">
                    <div>
                      <span className={`block text-xs ${MUTED}`}>Solved</span>
                      <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        {num(userRank?.problemsSolvedCount ?? currentUser.problemsSolvedCount)}
                      </span>
                    </div>
                    <div>
                      <span className={`block text-xs ${MUTED}`}>XP</span>
                      <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{num(myXp)}</span>
                    </div>
                  </div>

                  <Link
                    to="/problems"
                    className="group inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 active:scale-[0.97] transition"
                  >
                    Solve and climb
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </>
              ) : (
                <>
                  <p className={`text-sm ${MUTED}`}>Sign in to see where you rank.</p>
                  <Link
                    to="/login"
                    className="group inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 active:scale-[0.97] transition"
                  >
                    Sign in
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </>
              )}
            </div>
          </footer>
        </div>
    </>
  );
}