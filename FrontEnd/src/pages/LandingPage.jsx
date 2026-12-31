import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import ThemeSelector from "../components/ThemeSelector";
import BrandLogo from "../components/BrandLogo";
import SiteFooter from "../components/SiteFooter";
import { Skel } from "../components/ui/PageSkeletons";
import axiosClient from "../utils/axiosClient";
import {
  ArrowRight,
  Code2,
  Terminal,
  Sparkles,
  Trophy,
  CheckCircle2,
  ShieldCheck,
  MessageSquare,
  FileCode2,
  Zap,
  Users
} from "lucide-react";

export default function LandingPage() {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [featuredProblems, setFeaturedProblems] = useState([]);
  const [loadingProblems, setLoadingProblems] = useState(true);

  useEffect(() => {
    let active = true;
    axiosClient
      .get("/problem/public/featured")
      .then(({ data }) => {
        if (active && Array.isArray(data)) setFeaturedProblems(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProblems(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f3f4f7] dark:bg-[#111114] text-slate-800 dark:text-zinc-200 flex flex-col font-sans transition-colors duration-200">
      {/* Top Clean Minimal Navbar */}
      <header className="w-full max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <BrandLogo to="/" />

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium opacity-80">
          <Link to="/problems" className="hover:text-emerald-600 dark:text-emerald-400 transition-colors">
            Problems
          </Link>
          <Link to="/leaderboard" className="hover:text-emerald-600 dark:text-emerald-400 transition-colors">
            Leaderboard
          </Link>
          <a href="#features" className="hover:text-emerald-600 dark:text-emerald-400 transition-colors">
            Features
          </a>
        </nav>

        {/* Right CTA Actions */}
        <div className="flex items-center gap-3">
          <ThemeSelector />

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <Link
                to="/problems"
                className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 border-0 text-white font-bold px-4 rounded-xl shadow-none"
              >
                Go to Problems
                <ArrowRight size={14} />
              </Link>
              <Link
                to="/profile"
                className="w-8 h-8 rounded-full bg-base-300 flex items-center justify-center text-xs font-bold overflow-hidden"
              >
                {user?.avatar ? (
                  <img src={user.avatar} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  (user?.firstName?.[0] || "U").toUpperCase()
                )}
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="btn btn-sm bg-white dark:bg-[#1f1f23] hover:bg-slate-50 dark:hover:bg-white/[0.05] font-bold text-sm text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-50 px-3"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 border-0 text-white font-bold text-sm px-4 rounded-xl shadow-none hover:opacity-90"
              >
                Start for free
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section (Modeled after Minimal Reference Layout) */}
      <section className="flex-1 w-full max-w-7xl mx-auto px-6 py-12 md:py-20 flex flex-col md:flex-row items-center justify-between gap-12">
        {/* Left Column: Clear, Concise Copy */}
        <div className="w-full md:w-1/2 space-y-6 text-center md:text-left">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 dark:text-zinc-50 leading-[1.15]">
            Master your algorithms <br />
            <span className="text-emerald-600 dark:text-emerald-400">without hassle</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-zinc-400 max-w-xl mx-auto md:mx-0 font-normal leading-relaxed">
            Practice algorithmic challenges, execute code in isolated sandboxes, and level up with thoughtful AI mentoring — without distraction or noise.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3 pt-2">
            <Link
              to={isAuthenticated ? "/problems" : "/signup"}
              className="btn bg-emerald-600 hover:bg-emerald-700 border-0 text-white font-bold px-7 h-12 text-base rounded-xl shadow-none w-full sm:w-auto"
            >
              {isAuthenticated ? "Enter Arena" : "Start for free"}
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/problems"
              className="btn bg-white dark:bg-[#1f1f23] hover:bg-slate-50 dark:hover:bg-white/[0.05] border border-slate-200/70 dark:border-white/[0.07] font-bold px-6 h-12 text-base rounded-xl text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-50 w-full sm:w-auto"
            >
              Browse Problems
            </Link>
          </div>

          {/* Trust Points */}
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-5 pt-4 text-xs text-slate-500 dark:text-zinc-400 font-medium">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400" />
              <span>Free to use</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400" />
              <span>Isolated Docker Sandbox</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400" />
              <span>Multi-language evaluation</span>
            </div>
          </div>
        </div>

        {/* Right Column: Flat 2D Minimalist Vector Graphic */}
        <div className="w-full md:w-1/2 flex justify-center items-center">
          <div className="relative max-w-lg w-full flex justify-center">
            <img
              src="/assets/hero-vector.svg"
              alt="KunaiCode Algorithmic Platform"
              className="w-full max-h-[380px] object-contain"
            />
          </div>
        </div>
      </section>

      {/* Feature Pillars Section */}
      <section id="features" className="w-full border-t border-slate-200/70 dark:border-white/[0.07] bg-white/60 dark:bg-[#1a1a1e]/60 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
              Everything you need to sharpen your code
            </h2>
            <p className="text-sm text-slate-600 dark:text-zinc-400">
              No bloated UI, no overwhelming distractions. Just you, the problem statement, and an isolated execution environment.
            </p>
          </div>

          {/* Geometric-Accented 3-Column Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: "01",
                title: "Hardened Sandboxed Judge",
                desc: "Code runs inside isolated Docker containers with strict CPU, memory, and wall-clock time limits. Compile once, judge in batches, zero host execution risk.",
                icon: Terminal,
                iconBg: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 ring-emerald-500/25",
                accentBar: "bg-emerald-500",
                accentStroke: "#10b981",
                accentSoft: "#34d399",
                shape: "triangle",
              },
              {
                num: "02",
                title: "Thoughtful AI Mentoring",
                desc: "Stuck on complex logic or boundary test cases? Unlock Socratic AI guidance that helps you deduce the optimal solution without spoiling the answer.",
                icon: Sparkles,
                iconBg: "bg-teal-500/12 text-teal-600 dark:text-teal-400 ring-teal-500/25",
                accentBar: "bg-teal-500",
                accentStroke: "#14b8a6",
                accentSoft: "#2dd4bf",
                shape: "circle",
              },
              {
                num: "03",
                title: "Gamified XP & Leaderboard",
                desc: "Earn XP points for every problem solved based on difficulty. Climb the ranks in the global arena and track your streaks over time.",
                icon: Trophy,
                iconBg: "bg-amber-500/12 text-amber-600 dark:text-amber-400 ring-amber-500/25",
                accentBar: "bg-amber-500",
                accentStroke: "#f59e0b",
                accentSoft: "#fbbf24",
                shape: "diamond",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.num}
                  className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#1f1f23] border border-slate-200/80 dark:border-white/[0.08] p-7 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_16px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_6px_20px_-8px_rgba(0,0,0,0.5)] transition-transform duration-200 hover:-translate-y-1 flex flex-col justify-between gap-6"
                >
                  {/* Subtle Memphis-inspired geometric SVG accents in KunaiCode palette */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 180 120"
                    className="pointer-events-none absolute -top-1 -right-1 w-44 h-28 opacity-75 dark:opacity-60"
                    fill="none"
                  >
                    {/* Dot grid */}
                    <g fill="currentColor" className="text-slate-300/80 dark:text-white/10">
                      {[0, 1, 2, 3].map((r) =>
                        [0, 1, 2, 3, 4].map((c) => (
                          <circle key={`${r}-${c}`} cx={116 + c * 11} cy={14 + r * 11} r="1.4" />
                        ))
                      )}
                    </g>
                    {/* Corner bracket */}
                    <path
                      d="M150 10 H170 V30"
                      stroke="currentColor"
                      className="text-slate-300 dark:text-white/15"
                      strokeWidth="1.5"
                    />
                    {/* Small geometric accent */}
                    {f.shape === "triangle" && (
                      <polygon
                        points="92,16 106,38 78,38"
                        stroke={f.accentStroke}
                        strokeWidth="2"
                        fill={f.accentSoft}
                        fillOpacity="0.16"
                      />
                    )}
                    {f.shape === "circle" && (
                      <circle
                        cx="92"
                        cy="28"
                        r="11"
                        stroke={f.accentStroke}
                        strokeWidth="2"
                        fill={f.accentSoft}
                        fillOpacity="0.16"
                      />
                    )}
                    {f.shape === "diamond" && (
                      <rect
                        x="83"
                        y="18"
                        width="18"
                        height="18"
                        rx="3"
                        transform="rotate(45 92 27)"
                        stroke={f.accentStroke}
                        strokeWidth="2"
                        fill={f.accentSoft}
                        fillOpacity="0.16"
                      />
                    )}
                    {/* Diagonal pill dash */}
                    <line
                      x1="126"
                      y1="72"
                      x2="144"
                      y2="62"
                      stroke={f.accentStroke}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeOpacity="0.7"
                    />
                    {/* Subtle squiggle */}
                    <path
                      d="M64 62 Q70 56 76 62 T88 62"
                      stroke="currentColor"
                      className="text-slate-300 dark:text-white/15"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>

                  <div className="relative z-10 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className={`size-11 rounded-xl ring-1 ring-inset flex items-center justify-center ${f.iconBg}`}>
                        <Icon size={20} />
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-slate-400 dark:text-zinc-500">
                        {f.num}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-zinc-50">
                      {f.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                      {f.desc}
                    </p>
                  </div>

                  {/* Bottom geometric hatch & accent bar */}
                  <div className="relative z-10 pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between">
                    <span className={`h-1 w-10 rounded-full ${f.accentBar}`} />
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
            })}
          </div>
        </div>
      </section>

      {/* Curated Challenges Preview Section */}
      <section className="w-full py-16 md:py-24 max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
              Popular algorithmic challenges
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              Start with core interview problems across every difficulty tier.
            </p>
          </div>
          <Link
            to="/problems"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 transition-colors"
          >
            <span>View all challenges</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* Structured Problem Index */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#1f1f23] shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_16px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_6px_20px_-8px_rgba(0,0,0,0.5)] overflow-hidden">
          <div className="hidden sm:grid grid-cols-[3.5rem_minmax(0,1fr)_8.5rem_6.5rem_5.5rem] items-center gap-4 px-5 py-3 border-b border-slate-200/70 dark:border-white/[0.07] bg-slate-50/80 dark:bg-white/[0.02] text-xs font-medium text-slate-500 dark:text-zinc-400">
            <span>No.</span>
            <span>Challenge</span>
            <span>Acceptance</span>
            <span>Difficulty</span>
            <span className="text-right">Action</span>
          </div>

          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
            {loadingProblems ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:grid-cols-[3.5rem_minmax(0,1fr)_8.5rem_6.5rem_5.5rem] items-center gap-3 sm:gap-4 px-4 sm:px-5 py-4"
                >
                  <Skel className="h-7 w-9" />
                  <Skel className="h-5 w-48" />
                  <Skel className="hidden sm:block h-4 w-24" />
                  <Skel className="h-6 w-16 rounded-md" />
                  <Skel className="hidden sm:block h-4 w-12 ml-auto" />
                </div>
              ))
            ) : (
              featuredProblems.map((prob, idx) => {
                const diffRaw = (prob.difficulty || "easy").toLowerCase();
                const diffLabel = diffRaw.charAt(0).toUpperCase() + diffRaw.slice(1);
                const diffCls =
                  diffRaw === "easy"
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20"
                    : diffRaw === "medium"
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-amber-500/20"
                    : "bg-rose-500/10 text-rose-700 dark:text-rose-400 ring-rose-500/20";

                const probNum = prob.problemNumber ?? idx + 1;

                return (
                  <Link
                    key={prob._id}
                    to={isAuthenticated ? `/problem/${prob._id}` : "/login"}
                    className="group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:grid-cols-[3.5rem_minmax(0,1fr)_8.5rem_6.5rem_5.5rem] items-center gap-3 sm:gap-4 px-4 sm:px-5 py-4 hover:bg-slate-50 dark:hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500/60 transition-colors"
                  >
                    <span className="inline-flex h-7 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/[0.06] text-xs font-semibold tabular-nums text-slate-600 dark:text-zinc-400">
                      {String(probNum).padStart(2, "0")}
                    </span>

                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-sm sm:text-[15px] text-slate-900 dark:text-zinc-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {prob.title}
                      </h3>
                      <span className="sm:hidden text-xs tabular-nums text-slate-500 dark:text-zinc-400">
                        Acceptance {prob.acceptance}
                      </span>
                    </div>

                    <div className="hidden sm:flex items-center gap-2">
                      <div className="h-1.5 w-14 rounded-full bg-slate-200/80 dark:bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500/80"
                          style={{ width: prob.acceptance }}
                        />
                      </div>
                      <span className="text-xs font-medium tabular-nums text-slate-600 dark:text-zinc-400">
                        {prob.acceptance}
                      </span>
                    </div>

                    <div className="flex justify-end sm:justify-start">
                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${diffCls}`}
                      >
                        {diffLabel}
                      </span>
                    </div>

                    <span className="hidden sm:inline-flex items-center justify-end gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <span>Solve</span>
                      <ArrowRight
                        size={13}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Geometric Emerald CTA Banner */}
      <section className="w-full max-w-7xl mx-auto px-6 pb-20">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-emerald-900 dark:from-emerald-600 dark:via-emerald-700 dark:to-emerald-950 px-7 py-10 sm:px-12 sm:py-12 shadow-[0_14px_38px_-12px_rgba(5,150,105,0.45)]">
          {/* Tonal geometric background shapes */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* Left edge half-circle */}
            <div className="absolute -left-24 top-1/2 -translate-y-1/2 size-56 rounded-full bg-white/[0.08]" />
            {/* Right geometric cluster */}
            <div className="hidden sm:block absolute right-0 inset-y-0 w-[44%] max-w-md">
              <div className="absolute right-36 -top-12 size-28 rounded-full bg-white/[0.08]" />
              <div className="absolute right-0 top-0 size-36 bg-emerald-400/15 [clip-path:polygon(100%_0,0_0,100%_100%)]" />
              <div className="absolute right-32 top-1/2 -translate-y-1/2 size-28 bg-white/[0.07]" />
              <div className="absolute right-60 top-1/2 h-14 w-28 rounded-b-full bg-white/[0.07]" />
              <div className="absolute right-0 -bottom-10 size-36 rounded-full bg-emerald-950/25" />
            </div>
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-lg">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-snug">
                Ready to sharpen your algorithmic edge?
              </h2>
              <p className="mt-2 text-sm text-emerald-100/90 max-w-md">
                Practice interview problems in a fast, distraction-free coding workspace.
              </p>
            </div>

            <div className="shrink-0">
              <Link
                to={isAuthenticated ? "/problems" : "/signup"}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-emerald-700 shadow-sm hover:bg-emerald-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-700 transition-colors"
              >
                <span>Get started for free</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}
