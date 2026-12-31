import React from "react";
import { flushSync } from "react-dom";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export default function ThemeSelector() {
  const { toggleTheme, isDark } = useTheme();

  const handleToggle = async (e) => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (typeof document === "undefined" || !document.startViewTransition || prefersReduced) {
      toggleTheme();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.classList.add("no-theme-transitions");

    try {
      const transition = document.startViewTransition(() => {
        flushSync(() => {
          toggleTheme();
        });
      });

      await transition.ready;

      const anim = root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 650,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );

      await Promise.allSettled([anim.finished, transition.finished]);
    } finally {
      root.classList.remove("no-theme-transitions");
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className="
        group relative inline-flex items-center justify-center
        w-9 h-9 rounded-xl
        border border-slate-200 dark:border-[#2f2f2f]
        bg-white dark:bg-[#1c1c1c]
        text-slate-600 dark:text-zinc-300
        shadow-xs
        transition-colors duration-200 ease-out
        hover:bg-slate-100 dark:hover:bg-[#2e2e2e]
        hover:border-slate-300 dark:hover:border-[#404040]
        active:scale-90
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-emerald-500/50
        cursor-pointer
      "
    >
      <span className="inline-flex items-center justify-center transition-transform duration-200 group-hover:rotate-12">
        {isDark ? (
          <Moon size={17} strokeWidth={2} className="text-emerald-400" />
        ) : (
          <Sun size={17} strokeWidth={2} className="text-amber-500" />
        )}
      </span>
    </button>
  );
}
