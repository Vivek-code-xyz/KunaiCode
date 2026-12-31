import React from "react";
import PropTypes from "prop-types";
import { Trophy, Zap, Code2, CheckCircle2, Target, Users } from "lucide-react";
import { SHADOW_CLASS, MUTED } from "./ui";
import { CardBackdrop } from "../ui/CardBackdrop";

const RING_PATH =
  "M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831";

function Ring({ percent, color, label }) {
  return (
    <div className="relative flex size-10 shrink-0 items-center justify-center">
      <svg className="size-10" viewBox="0 0 36 36" aria-hidden="true">
        <path className="text-slate-200 dark:text-white/10" strokeWidth="3.5" stroke="currentColor" fill="none" d={RING_PATH} />
        <path
          className={color}
          strokeDasharray={`${percent}, 100`}
          strokeWidth="3.5"
          strokeLinecap="round"
          stroke="currentColor"
          fill="none"
          d={RING_PATH}
        />
      </svg>
      {label && (
        <span className="absolute text-[9px] font-semibold text-slate-700 dark:text-zinc-200">{label}</span>
      )}
    </div>
  );
}

export default function ProfileStatsGrid({ stats = {}, user = {}, userData, totalProblems = 0 }) {
  const currentUser = userData || user || {};

  const totalSubmissions = stats.totalSubmissions ?? 0;
  const acceptedSubmissions = stats.acceptedSubmissions ?? 0;
  const totalSolved = stats.totalSolved ?? stats.problemsSolved ?? 0;
  const userXp = currentUser.xp ?? stats.xp ?? 0;
  const rank = stats.rank ?? 1;

  const acceptanceRate =
    totalSubmissions > 0
      ? ((acceptedSubmissions / totalSubmissions) * 100).toFixed(1)
      : stats.acceptanceRate !== undefined
      ? Number(stats.acceptanceRate).toFixed(1)
      : "0.0";

  const totalCatalogProblems =
    typeof totalProblems === "number" ? totalProblems : totalProblems?.total ?? 0;
  const solvedPercentage =
    totalCatalogProblems > 0 ? Math.min(100, Math.round((totalSolved / totalCatalogProblems) * 100)) : 0;

  const cards = [
    {
      id: "rank",
      label: "Global rank",
      value: `#${rank.toLocaleString()}`,
      icon: Trophy,
      iconColor: "text-amber-500",
      secondary: <span className={`text-xs ${MUTED}`}>Leaderboard</span>,
    },
    {
      id: "xp",
      label: "Total XP",
      value: userXp.toLocaleString(),
      icon: Zap,
      iconColor: "text-amber-500",
      secondary: <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Points</span>,
    },
    {
      id: "submissions",
      label: "Submissions",
      value: totalSubmissions.toLocaleString(),
      icon: Code2,
      iconColor: "text-blue-500",
      secondary: <span className={`text-xs ${MUTED}`}>{acceptedSubmissions} passed</span>,
    },
    {
      id: "solved",
      label: "Problems solved",
      value: totalSolved.toLocaleString(),
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      secondary: <Ring percent={solvedPercentage} color="text-emerald-500" label={`${solvedPercentage}%`} />,
    },
    {
      id: "acceptance",
      label: "Acceptance rate",
      value: `${acceptanceRate}%`,
      icon: Target,
      iconColor: "text-violet-500",
      secondary: <Ring percent={Math.round(Number(acceptanceRate) || 0)} color="text-violet-500" />,
    },
    {
      id: "standing",
      label: "Community standing",
      value:
        rank <= 1
          ? "Rank #1"
          : `Top ${Math.max(1, Math.min(100, Math.ceil((rank / Math.max(rank, 100)) * 100)))}%`,
      icon: Users,
      iconColor: "text-indigo-500",
      secondary: <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Active</span>,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((c, idx) => {
        const Icon = c.icon;
        return (
          <div
            key={c.id}
            className={`relative overflow-hidden rounded-2xl border border-slate-200/70 dark:border-white/[0.07] bg-white dark:bg-[#1f1f23] p-5 transition-colors hover:bg-slate-50 dark:hover:bg-[#232328] ${SHADOW_CLASS}`}
          >
            <CardBackdrop variant={idx} />
            <div className={`relative z-10 flex items-center gap-2 text-sm ${MUTED}`}>
              <Icon size={15} className={c.iconColor} aria-hidden="true" />
              <span className="truncate">{c.label}</span>
            </div>

            <div className="relative z-10 mt-3 flex items-end justify-between gap-2">
              <span className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-zinc-50">
                {c.value}
              </span>
              {c.secondary}
            </div>
          </div>
        );
      })}
    </div>
  );
}

ProfileStatsGrid.propTypes = {
  stats: PropTypes.object,
  user: PropTypes.object,
  userData: PropTypes.object,
  totalProblems: PropTypes.oneOfType([PropTypes.number, PropTypes.object]),
};