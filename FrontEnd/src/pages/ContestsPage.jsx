import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import ThemeSelector from "../components/ThemeSelector.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import UserMenu from "../components/UserMenu.jsx";
import { FeatureCard } from "../components/ui/FeatureCard.jsx";
import { CardBackdrop } from "../components/ui/CardBackdrop.jsx";
import { Timer, Award, Zap, Sparkles, ArrowRight, Bell, Check, Menu, X } from "lucide-react";

/* Shared design tokens (same as the other pages) */
const SURFACE =
  "bg-white dark:bg-[#1f1f23] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_16px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_6px_20px_-8px_rgba(0,0,0,0.5)]";
const DIVIDER = "border-slate-200/70 dark:border-white/[0.07]";
const MUTED = "text-slate-500 dark:text-zinc-400";
const SECTION_TITLE = "text-base font-semibold text-slate-900 dark:text-zinc-50";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60";
const NOTIFY_KEY = "kunai:contest-notify";

const styles = `
@keyframes ct-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.ct-fade { animation: ct-fade .35s ease-out backwards; }
@media (prefers-reduced-motion: reduce) { .ct-fade { animation: none; } }
`;

const FEATURES = [
  {
    num: "01",
    icon: Timer,
    title: "Timed rounds",
    desc: "90-minute contests with four problems that climb from Easy to Hard.",
    tone: "emerald",
    shape: "triangle",
  },
  {
    num: "02",
    icon: Award,
    title: "Global ratings",
    desc: "An Elo-style rating that tracks how you place against developers worldwide.",
    tone: "indigo",
    shape: "circle",
  },
  {
    num: "03",
    icon: Zap,
    title: "Live leaderboard",
    desc: "Ranks update as people submit, with penalties and scores calculated instantly.",
    tone: "amber",
    shape: "diamond",
  },
  {
    num: "04",
    icon: Sparkles,
    title: "XP and badges",
    desc: "Earn bonus XP and unlock contest-only badges for your profile.",
    tone: "teal",
    shape: "ring",
  },
];

export default function ContestsPage() {
  const { user } = useSelector((state) => state.auth);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  // The choice sticks across visits instead of resetting after a few seconds.
  // TODO: also send it to your backend so an email can actually go out at launch.
  const [notify, setNotify] = useState(() => {
    try {
      return localStorage.getItem(NOTIFY_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(NOTIFY_KEY, notify ? "1" : "0");
    } catch {
      /* storage unavailable, keep going */
    }
  }, [notify]);

  const navLink =
    "hidden sm:inline-block text-sm font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors";

  return (
    <>
      <style>{styles}</style>

        <main className="flex-1 overflow-y-auto">
          <div className="ct-fade mx-auto w-full max-w-5xl px-4 sm:px-8 py-8 space-y-6">
            {/* Hero */}
            <section className={`${SURFACE} relative overflow-hidden p-8 sm:p-10 flex flex-col-reverse md:flex-row items-center gap-10`}>
              <CardBackdrop variant={0} />
              <div className="relative z-10 flex-1 min-w-0">
                <p className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Coming soon
                </p>

                <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-slate-900 dark:text-white">
                  Weekly and biweekly rated contests
                </h1>

                <p className={`mt-4 max-w-lg text-base leading-relaxed ${MUTED}`}>
                  Race the clock on exclusive problem sets, climb the global rankings, and earn XP and badges for every
                  round you finish.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <button
                    type="button"
                    onClick={() => setNotify((v) => !v)}
                    aria-pressed={notify}
                    className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium active:scale-[0.97] transition cursor-pointer ${FOCUS} ${
                      notify
                        ? "ring-1 ring-slate-200 dark:ring-white/[0.1] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.05]"
                        : "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    }`}
                  >
                    {notify ? (
                      <Check size={15} className="text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Bell size={15} />
                    )}
                    {notify ? "You're on the list" : "Notify me at launch"}
                  </button>

                  <p aria-live="polite" className={`text-sm ${MUTED}`}>
                    {notify ? "Click again to opt out." : ""}
                  </p>
                </div>
              </div>

              {!imageFailed && (
                <div className="w-full md:w-[340px] lg:w-[380px] shrink-0">
                  <img
                    src="/assets/contest.png"
                    onError={() => setImageFailed(true)}
                    alt="Illustration of the Kunai contest arena"
                    className="w-full h-auto max-h-[260px] object-contain select-none"
                  />
                </div>
              )}
            </section>

            {/* What to expect: individual geometric feature cards */}
            <section className="space-y-4">
              <h2 className={`${SECTION_TITLE} px-1`}>What to expect</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {FEATURES.map((f) => (
                  <FeatureCard key={f.title} {...f} />
                ))}
              </div>
            </section>

            {/* Practice prompt */}
            <section className={`${SURFACE} relative overflow-hidden p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
              <CardBackdrop variant={2} />
              <div className="relative z-10">
                <h2 className={SECTION_TITLE}>Warm up while you wait</h2>
                <p className={`mt-1 text-sm ${MUTED}`}>
                  Work through Dynamic Programming, Graphs and Trees in the practice arena.
                </p>
              </div>

              <Link
                to="/practice"
                className={`relative z-10 group inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/15 active:scale-[0.97] transition ${FOCUS}`}
              >
                Go to practice
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </section>
          </div>
        </main>
    </>
  );
}