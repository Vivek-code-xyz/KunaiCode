import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Zap } from "lucide-react";
import { focusRing } from "../utils/ui";

export default function XpBadge({ xp = 0, className = "" }) {
  const numericXp = Number(xp || 0);
  const [displayXp, setDisplayXp] = useState(numericXp);
  const [gainDelta, setGainDelta] = useState(null);
  const [pulsing, setPulsing] = useState(false);
  const prevXpRef = useRef(numericXp);

  useEffect(() => {
    const start = prevXpRef.current;
    prevXpRef.current = numericXp;

    if (numericXp <= start) {
      setDisplayXp(numericXp);
      return;
    }

    const delta = numericXp - start;
    setGainDelta(delta);
    setPulsing(true);

    const duration = 650;
    const t0 = performance.now();
    let rafId = 0;

    const step = (now) => {
      const progress = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayXp(Math.round(start + delta * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    const clearTimer = setTimeout(() => {
      setPulsing(false);
      setGainDelta(null);
    }, 1200);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(clearTimer);
    };
  }, [numericXp]);

  const formatted = displayXp.toLocaleString();

  return (
    <Link
      id="topbar-xp-badge"
      to="/leaderboard"
      title="Global XP Balance"
      className={`relative inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 hover:opacity-80 transition-transform duration-300 ${
        pulsing ? "scale-110 bg-emerald-500/10 ring-1 ring-emerald-500/30" : ""
      } ${focusRing} ${className}`}
    >
      <Zap size={15} className="fill-current shrink-0" aria-hidden="true" />
      <span>{formatted} XP</span>
      {gainDelta !== null && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 right-0 whitespace-nowrap rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-md animate-bounce"
        >
          +{gainDelta} XP
        </span>
      )}
    </Link>
  );
}
