import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FolderKanban,
  Trophy,
  BarChart2,
  Code2,
  FileText,
  User as UserIcon,
  Zap,
} from "lucide-react";

export default function Sidebar({ mobileMenuOpen = false, setMobileMenuOpen, className = "" }) {
  const location = useLocation();
  const currentPath = location.pathname;

  const closeMobile = () => {
    if (setMobileMenuOpen) setMobileMenuOpen(false);
  };

  const navItems = [
    {
      label: "Home",
      path: "/problems",
      icon: FolderKanban,
      color: "text-emerald-600 dark:text-emerald-400",
      active: currentPath === "/problems" || currentPath === "/",
    },
    {
      label: "Contests",
      path: "/contests",
      icon: Trophy,
      color: "text-amber-500 dark:text-amber-400",
      active: currentPath === "/contests",
    },
    {
      label: "Leaderboard",
      path: "/leaderboard",
      icon: BarChart2,
      color: "text-indigo-500 dark:text-indigo-400",
      active: currentPath === "/leaderboard",
    },
    {
      label: "Practice",
      path: "/practice",
      icon: Code2,
      color: "text-sky-500 dark:text-sky-400",
      active: currentPath === "/practice",
    },
    {
      label: "Submissions",
      path: "/submissions",
      icon: FileText,
      color: "text-violet-500 dark:text-violet-400",
      active: currentPath.startsWith("/submission"),
    },
    {
      label: "Profile",
      path: "/profile",
      icon: UserIcon,
      color: "text-rose-500 dark:text-rose-400",
      active: currentPath === "/profile",
    },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          onClick={closeMobile}
          className="fixed inset-0 top-12 bg-black/50 backdrop-blur-xs z-30 lg:hidden"
        />
      )}

      {/* Standalone Sidebar Container */}
      <aside
        className={`
          fixed lg:static top-12 left-0 z-40 lg:z-auto
          h-[calc(100vh-3rem)] lg:h-full w-60 shrink-0
          bg-white dark:bg-[#1a1a1e]
          border-r border-slate-200/70 dark:border-white/[0.07]
          flex flex-col justify-between
          p-4 overflow-y-auto
          transition-transform duration-200 ease-in-out
          ${mobileMenuOpen ? "translate-x-0 shadow-2xl lg:shadow-none" : "-translate-x-full lg:translate-x-0"}
          ${className}
        `}
      >
      {/* Main Navigation Items (Top) */}
      <div className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.path}
              onClick={closeMobile}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-colors ${
                item.active
                  ? "bg-[#e6f7ef] dark:bg-[#1f3328] text-emerald-700 dark:text-emerald-400 font-semibold"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-[#2a2a2a] font-medium"
              }`}
            >
              <Icon
                size={17}
                className={`${item.color} ${item.active ? "opacity-100" : "opacity-85"}`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Flexible Spacer */}
      <div className="flex-1 min-h-6" />

      {/* Bottom Card: Keep going! (Anchored at the bottom) */}
      <div className="bg-white dark:bg-[#242424] border border-slate-200/80 dark:border-[#2f2f2f] rounded-2xl p-4 overflow-hidden relative shadow-xs transition-colors shrink-0">
        <div className="space-y-1 mb-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-zinc-100">
            <Zap size={14} className="text-amber-500 fill-amber-500" />
            <span>Keep going!</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
            Every problem you solve builds a stronger you.
          </p>
        </div>

        {/* Mountain summit illustration */}
        <div className="w-full h-20 rounded-xl overflow-hidden bg-emerald-50/50 dark:bg-[#1a2820] flex items-center justify-center">
          <img
            src="/assets/mountain-summit.png"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/assets/mountain-summit.svg";
            }}
            alt="Mountain Summit Illustration"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </aside>
    </>
  );
}
