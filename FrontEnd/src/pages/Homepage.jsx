import { useEffect, useState, useMemo } from "react";
import axiosClient from "../utils/axiosClient.js";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "../Redux/authSlice.js";
import { Link, useNavigate } from "react-router-dom";
import XpBadge from "../components/XpBadge.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import UserMenu from "../components/UserMenu.jsx";
import { CardBackdrop } from "../components/ui/CardBackdrop.jsx";
import { HomepageHeroSkeleton, HomepageTableRowsSkeleton } from "../components/ui/PageSkeletons.jsx";
import {
  Search,
  RotateCcw,
  CheckCircle2,
  Circle,
  Zap,
  Trophy,
  BarChart2,
  Code2,
  FileText,
  User as UserIcon,
  FolderKanban,
  ArrowRight,
  Menu,
  X,
  ChevronRight,
  LogOut,
  Sparkles,
  Calendar as CalendarIcon,
  Star
} from "lucide-react";
import ActivityCalendar from "../components/ActivityCalendar.jsx";
import ThemeSelector from "../components/ThemeSelector.jsx";
import Sidebar from "../components/Sidebar.jsx";

function TagCell({ tags }) {
  const [pos, setPos] = useState(null);

  if (!tags.length) return <span>—</span>;

  const [first, ...rest] = tags;

  const show = (e) => {
    if (!rest.length) return;
    const r = e.currentTarget.getBoundingClientRect();
    setPos({ top: r.bottom + 8, left: r.left });
  };
  const hide = () => setPos(null);

  return (
    <div
      className="inline-flex items-center gap-2"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      tabIndex={rest.length ? 0 : -1}
    >
      <span className="capitalize">{first}</span>

      {rest.length > 0 && (
        <span className="px-1.5 py-0.5 rounded-md text-xs font-medium tabular-nums bg-slate-100 dark:bg-white/[0.07] text-slate-600 dark:text-zinc-300">
          +{rest.length}
        </span>
      )}

      {pos && (
        <div
          style={{ top: pos.top, left: pos.left }}
          className="hp-pop fixed z-50 max-w-xs pointer-events-none flex flex-wrap gap-1.5 p-3 rounded-xl bg-white dark:bg-[#222226] ring-1 ring-slate-200/70 dark:ring-white/[0.07] shadow-[0_8px_30px_-8px_rgba(15,23,42,0.25)] dark:shadow-[0_8px_30px_-8px_rgba(0,0,0,0.7)]"
        >
          {tags.map((t) => (
            <span
              key={t}
              className="px-2 py-0.5 rounded-md text-xs font-medium capitalize bg-slate-100 dark:bg-white/[0.07] text-slate-700 dark:text-zinc-200"
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Homepage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [allProblems, setAllProblems] = useState([]);
  const [loadingProblems, setLoadingProblems] = useState(true);
  const [solvedProblems, setSolvedProblems] = useState([]);
  const [streak, setStreak] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");
  const [selectedTag, setSelectedTag] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const fetchAllProblems = async () => {
      try {
        const { data } = await axiosClient.get("/problem");
        setAllProblems(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err.response?.status === 401) {
          navigate("/login");
          return;
        }
        console.log("Error Fetching Problems: ", err.response?.data || err.message);
      } finally {
        setLoadingProblems(false);
      }
    };

    const fetchSolvedProblems = async () => {
      try {
        const { data } = await axiosClient.get("/problem/user/solved");
        setSolvedProblems(Array.isArray(data) ? data : []);
      } catch (error) {
        if (error.response?.status === 401) {
          navigate("/login");
          return;
        }
        console.log("Error Fetching Solved Problems: ", error.response?.data || error.message);
      }
    };

    const fetchUserActivity = async () => {
      try {
        const { data } = await axiosClient.get("/problem/user/activity");
        setStreak(Number(data?.streak) || 0);
      } catch (error) {
        if (error.response?.status !== 401) {
          console.log("Error Fetching User Activity: ", error.response?.data || error.message);
        }
      }
    };

    fetchAllProblems();
    if (user) {
      fetchSolvedProblems();
      fetchUserActivity();
    }
  }, [user, navigate]);

  const solvedSet = useMemo(() => {
    return new Set(solvedProblems.map((p) => p._id));
  }, [solvedProblems]);

  const uniqueTags = useMemo(() => {
    const tags = new Set();
    allProblems.forEach((p) => {
      if (p.tags) {
        if (Array.isArray(p.tags)) {
          p.tags.forEach((t) => tags.add(t));
        } else if (typeof p.tags === "string") {
          tags.add(p.tags);
        }
      }
    });
    return Array.from(tags).sort();
  }, [allProblems]);

  // Daily Challenge problem (admin-scheduled for today, else first unsolved or first available)
  const dailyProblem = useMemo(() => {
    if (!allProblems.length) return null;
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return (
      allProblems.find((p) => p.dailyChallengeDate === todayKey) ||
      allProblems.find((p) => !solvedSet.has(p._id)) ||
      allProblems[0]
    );
  }, [allProblems, solvedSet]);

  const todayFormatted = useMemo(() => {
    return new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }, []);

  // Filter and sort problems
  const filteredProblems = useMemo(() => {
    let list = allProblems.filter((p) => {
      const q = searchTerm.trim().toLowerCase().replace(/^#/, "");
      const numMatch = q !== "" && String(p.problemNumber || "").includes(q);
      const titleMatch = p.title?.toLowerCase().includes(searchTerm.toLowerCase()) || numMatch;
      const diffMatch =
        selectedDifficulty === "all" ||
        p.difficulty?.toLowerCase() === selectedDifficulty.toLowerCase();
      const tagMatch =
        selectedTag === "all" ||
        (Array.isArray(p.tags) ? p.tags.includes(selectedTag) : p.tags === selectedTag);
      return titleMatch && diffMatch && tagMatch;
    });

    if (sortBy === "recent") {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else if (sortBy === "title-asc") {
      list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    } else if (sortBy === "diff-asc") {
      const order = { easy: 1, medium: 2, hard: 3 };
      list.sort((a, b) => (order[a.difficulty?.toLowerCase()] || 0) - (order[b.difficulty?.toLowerCase()] || 0));
    } else if (sortBy === "diff-desc") {
      const order = { easy: 1, medium: 2, hard: 3 };
      list.sort((a, b) => (order[b.difficulty?.toLowerCase()] || 0) - (order[a.difficulty?.toLowerCase()] || 0));
    }

    return list;
  }, [allProblems, searchTerm, selectedDifficulty, selectedTag, sortBy]);

  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedDifficulty("all");
    setSelectedTag("all");
    setSortBy("recent");
  };

  const getProblemSubtitle = (problem) => {
    if (problem.description) {
      const clean = problem.description
        .replace(/<[^>]*>?/gm, "")
        .replace(/[#*`_~]/g, "")
        .trim();
      if (clean) {
        return clean.slice(0, 68) + (clean.length > 68 ? "..." : "");
      }
    }
    if (problem.tags) {
      return `Practice core algorithmic concepts in ${problem.tags}`;
    }
    return "Solve today's featured problem to keep your streak burning and claim bonus XP!";
  };

  return (
        <main className="flex-1 min-w-0 h-full overflow-y-auto xl:overflow-hidden">
          <div className="max-w-[1600px] mx-auto w-full xl:h-full flex gap-6 items-stretch">
            {/* Center Main Content (independently scrollable on xl+) */}
            <div className="pp-thin-scroll flex-1 min-w-0 xl:h-full xl:overflow-y-auto px-4 sm:px-8 xl:pr-2 py-6 space-y-5">
              {/* 1. Welcome Hero Banner */}
              <section className="relative overflow-hidden bg-white dark:bg-[#1f1f23] border border-slate-200/70 dark:border-white/[0.07] rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs transition-colors">
                <CardBackdrop variant={0} />
                <div className="relative z-10 space-y-2">
                  {/* User Icon + Welcome back, Name */}
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-emerald-50 dark:bg-[#1a3828] text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <UserIcon size={13} />
                    </div>
                    <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-zinc-400">
                      Welcome back,{" "}
                      <strong className="font-bold text-emerald-600 dark:text-emerald-400">
                        {user?.firstName || "Vivek"}
                      </strong>
                    </span>
                  </div>

                  {/* Main Heading */}
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white pt-1">
                    Solve Problems. Build Your Skills.
                  </h1>

                  {/* Subtitle */}
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
                    Practice, improve and level up with KunaiCode.
                  </p>

                  {/* Decorative Brand Accent Indicator Bar */}
                  <div className="flex items-center gap-1.5 pt-2">
                    <div className="w-10 h-1 rounded-full bg-emerald-500"></div>
                    <div className="w-2.5 h-1 rounded-full bg-emerald-200 dark:bg-emerald-800"></div>
                  </div>
                </div>

                {/* Illustration on Right */}
                <div className="w-52 h-32 sm:w-64 sm:h-36 shrink-0 flex items-center justify-center self-end md:self-center">
                  <img
                    src="/assets/dashboard-hero.png"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/assets/dashboard-hero.svg";
                    }}
                    alt="Developer coding illustration"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </section>



              {/* 3. Daily Challenge Card */}
              {loadingProblems ? (
                <HomepageHeroSkeleton />
              ) : dailyProblem && (
                <section className="relative overflow-hidden bg-white dark:bg-[#1f1f23] border border-slate-200/70 dark:border-white/[0.07] rounded-2xl p-5 sm:p-6 shadow-xs transition-colors">
                  <CardBackdrop variant={1} />
                  <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    {/* Left Section: Info, Title, Subtitle, Badges & Action Button */}
                    <div className="flex-1 min-w-0 space-y-3">
                      {/* Top Header: Calendar Icon + DAILY CHALLENGE | Date */}
                      <div className="flex items-center gap-2">
                        <CalendarIcon size={16} className="text-emerald-500 shrink-0" />
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tracking-wider uppercase">
                          Daily Challenge
                        </span>
                        <span className="text-slate-300 dark:text-zinc-600 font-light text-xs">|</span>
                        <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                          {todayFormatted}
                        </span>
                      </div>

                      {/* Problem Title & Subtitle */}
                      <div>
                        <h3
                          onClick={() => navigate(`/problem/${dailyProblem._id}`)}
                          className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                        >
                          {dailyProblem.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1 line-clamp-1">
                          {dailyProblem.description
                            ? getProblemSubtitle(dailyProblem)
                            : "Solve today's featured problem to keep your streak burning and claim bonus XP!"}
                        </p>
                      </div>

                      {/* Badges on left, Start Challenge button on right */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                          {/* Difficulty Pill with colored dot */}
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold capitalize ${dailyProblem.difficulty?.toLowerCase() === "easy"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-[#1a3828] dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40"
                              : dailyProblem.difficulty?.toLowerCase() === "medium"
                                ? "bg-amber-50 text-amber-700 dark:bg-[#382d1a] dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/40"
                                : "bg-rose-50 text-rose-700 dark:bg-[#381a1d] dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/40"
                              }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${dailyProblem.difficulty?.toLowerCase() === "easy"
                                ? "bg-emerald-500"
                                : dailyProblem.difficulty?.toLowerCase() === "medium"
                                  ? "bg-amber-500"
                                  : "bg-rose-500"
                                }`}
                            />
                            <span>{dailyProblem.difficulty}</span>
                          </span>

                          {/* Tag Pill with search icon */}
                          {dailyProblem.tags && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-[#2c2c2c] dark:text-zinc-300 border border-slate-200/60 dark:border-[#383838] capitalize">
                              <Search size={12} className="opacity-60" />
                              <span>
                                {Array.isArray(dailyProblem.tags) ? dailyProblem.tags[0] : dailyProblem.tags}
                              </span>
                            </span>
                          )}

                          {/* XP Bonus */}
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            <Star
                              size={13}
                              fill="currentColor"
                              strokeWidth={1.5}
                              className="shrink-0"
                            />
                            <span>+25 XP Bonus</span>
                          </span>
                        </div>

                        {/* Start Challenge Button */}
                        <button
                          type="button"
                          onClick={() => navigate(`/problem/${dailyProblem._id}`)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl flex items-center gap-2 transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer shadow-xs whitespace-nowrap"
                        >
                          <span>Start Challenge</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Vertical Divider (Desktop) */}
                    <div className="hidden lg:block w-px self-stretch bg-slate-200/80 dark:bg-white/[0.07] my-1" />

                    {/* Right Streak Box - Consistent with Background Tone */}
                    <div className="bg-[#f0fbf5] dark:bg-[#202220] border border-[#d6f0e2]/60 dark:border-white/[0.06] shadow-sm dark:shadow-[0_4px_16px_rgba(0,0,0,0.25)] rounded-2xl p-4 sm:p-5 flex items-center gap-4 shrink-0 lg:w-64 transition-all">
                      <div className="relative flex items-center justify-center shrink-0">
                        <img
                          src="/assets/green-flame.svg"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/assets/xp-flame.svg";
                          }}
                          alt="Green Streak Flame"
                          className={`w-12 h-14 sm:w-14 sm:h-16 object-contain drop-shadow-xs transition-all ${streak === 0 ? "grayscale opacity-60" : ""}`}
                        />
                      </div>

                      <div className="space-y-0.5">
                        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-baseline gap-1">
                          <span>{streak}</span>
                          <span className="text-emerald-600 dark:text-emerald-400 text-lg font-bold">
                            {streak === 1 ? "Day" : "Days"}
                          </span>
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
                          ACTIVE STREAK
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
                          {streak === 0 ? "Start your streak today!" : "Keep the flame alive!"}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* 4. Standalone Problems Header Row (No wrapping cards) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Problems
                  </h2>
                  <span className="bg-slate-200/80 dark:bg-[#2c2c2c] text-slate-700 dark:text-zinc-300 text-xs font-bold px-2.5 py-0.5 rounded-full">
                    {allProblems.length}
                  </span>
                  <span className="text-xs font-medium text-slate-400 dark:text-zinc-500">
                    (Showing 1-{filteredProblems.length} of {allProblems.length})
                  </span>
                </div>

                {/* Standalone Sort by dropdown */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort by"
                  >
                    <option value="recent">Most Recent</option>
                    <option value="title-asc">Title: A to Z</option>
                    <option value="diff-asc">Difficulty: Easy to Hard</option>
                    <option value="diff-desc">Difficulty: Hard to Easy</option>
                  </select>
                </div>
              </div>

              {/* 2. Search & Filters Bar */}
              <section className="flex flex-col sm:flex-row gap-3 items-center">
                {/* Search Input */}
                <div className="relative flex-1 w-full">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
                  />
                  <input
                    type="text"
                    placeholder="Search problems by title, tag or keyword..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#1f1f23] border border-slate-200/70 dark:border-white/[0.07] rounded-xl text-xs sm:text-sm font-medium text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 shadow-xs transition-colors"
                  />
                </div>

                {/* Difficulty Dropdown */}
                <div className="w-full sm:w-36">
                  <select
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                    aria-label="Filter by difficulty"
                    className="w-full"
                  >
                    <option value="all">All Difficulty</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                {/* Tags Dropdown */}
                <div className="w-full sm:w-36">
                  <select
                    value={selectedTag}
                    onChange={(e) => setSelectedTag(e.target.value)}
                    aria-label="Filter by tag"
                    className="w-full capitalize"
                  >
                    <option value="all">All Tags</option>
                    {uniqueTags.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Reset Button */}
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="w-full sm:w-auto px-4 py-2.5 bg-white dark:bg-[#1f1f23] border border-slate-200/70 dark:border-white/[0.07] hover:bg-slate-50 dark:hover:bg-[#2a2a2a] rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-300 flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  title="Reset filters"
                >
                  <RotateCcw size={14} />
                  <span>Reset</span>
                </button>
              </section>

              {/* 5. Problems Table Card (Only the table, with STATUS, PROBLEM TITLE, DIFFICULTY, TAGS, ACTION) */}
              <section className="relative bg-white dark:bg-[#1f1f23] border border-slate-200/70 dark:border-white/[0.07] rounded-2xl overflow-hidden shadow-xs transition-colors">
                <CardBackdrop variant={2} />
                <div className="relative z-10 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-[#2e2e2e] text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider bg-slate-50/80 dark:bg-[#1f1f1f]">
                        <th className="py-3.5 px-4 w-16">#</th>
                        <th className="py-3.5 px-6 w-36">STATUS</th>
                        <th className="py-3.5 px-6">PROBLEM TITLE</th>
                        <th className="py-3.5 px-6 w-32">DIFFICULTY</th>
                        <th className="py-3.5 px-6 w-44">TAGS</th>
                        <th className="py-3.5 px-6 w-24 text-right">ACTION</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#2e2e2e] text-xs">
                      {loadingProblems ? (
                        <HomepageTableRowsSkeleton rows={6} />
                      ) : filteredProblems.length > 0 ? (
                        filteredProblems.map((problem) => {
                          const isSolved = solvedSet.has(problem._id);
                          const tags = Array.isArray(problem.tags) ? problem.tags : problem.tags ? [problem.tags] : [];
                          return (
                            <tr
                              key={problem._id}
                              onClick={() => navigate(`/problem/${problem._id}`)}
                              className="hover:bg-slate-50/80 dark:hover:bg-[#2a2a2a] cursor-pointer transition-colors group"
                            >
                              {/* PROBLEM ID */}
                              <td className="py-3.5 px-4 whitespace-nowrap font-semibold tabular-nums text-slate-500 dark:text-zinc-400">
                                {problem.problemNumber ?? "—"}
                              </td>

                              {/* STATUS */}
                              <td className="py-3.5 px-6 whitespace-nowrap">
                                {isSolved ? (
                                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold text-xs">
                                    <CheckCircle2 size={16} className="fill-emerald-100 dark:fill-emerald-950" />
                                    <span>Solved</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1.5 text-slate-400 dark:text-zinc-500 font-medium text-xs">
                                    <Circle size={15} />
                                    <span>Not Attempted</span>
                                  </div>
                                )}
                              </td>

                              {/* PROBLEM TITLE & Subtitle */}
                              <td className="py-3.5 px-6">
                                <div className="space-y-0.5">
                                  <span className="font-bold text-slate-800 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors text-sm">
                                    {problem.title}
                                  </span>
                                  <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-normal line-clamp-1">
                                    {getProblemSubtitle(problem)}
                                  </p>
                                </div>
                              </td>

                              {/* DIFFICULTY */}
                              <td className="py-3.5 px-6 whitespace-nowrap">
                                <span
                                  className={`inline-block text-xs font-semibold px-3 py-0.5 rounded-full capitalize ${problem.difficulty?.toLowerCase() === "easy"
                                    ? "bg-emerald-50 dark:bg-[#1a3828] text-emerald-700 dark:text-emerald-300"
                                    : problem.difficulty?.toLowerCase() === "medium"
                                      ? "bg-amber-50 dark:bg-[#382d1a] text-amber-700 dark:text-amber-300"
                                      : "bg-rose-50 dark:bg-[#381a1d] text-rose-700 dark:text-rose-300"
                                    }`}
                                >
                                  {problem.difficulty}
                                </span>
                              </td>

                              {/* TAGS */}
                              <td className="py-3.5 px-6">
                                <TagCell tags={tags} />
                              </td>

                              {/* ACTION */}
                              <td className="py-3.5 px-6 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/problem/${problem._id}`);
                                  }}
                                  className="inline-flex items-center gap-1 bg-slate-900 hover:bg-slate-800 dark:bg-[#333333] dark:hover:bg-[#3d3d3d] text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                                >
                                  <span>View</span>
                                  <ChevronRight size={13} />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan="6" className="py-12 text-center text-slate-400 dark:text-zinc-500 font-medium">
                            No problems found matching your criteria.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            {/* Right Sidebar Panel (independently scrollable on xl+) */}
            <div className="pp-thin-scroll hidden xl:block w-80 shrink-0 h-full overflow-y-auto py-6 pr-6 sm:pr-8">
              <ActivityCalendar solvedProblems={solvedProblems} allProblems={allProblems} />
            </div>
          </div>
        </main>
  );
}
