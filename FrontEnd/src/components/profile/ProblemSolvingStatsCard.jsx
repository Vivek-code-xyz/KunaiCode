import React from "react";
import PropTypes from "prop-types";
import { SURFACE, MUTED, SECTION_TITLE } from "./ui";
import { CardBackdrop } from "../ui/CardBackdrop";

import { Activity } from "lucide-react";

export default function ProblemSolvingStatsCard({
  stats = {},
  solvedStats = {},
  totalProblems = {},
  allProblems = [],
}) {
  const easySolved = solvedStats?.easy ?? stats?.easySolved ?? 0;
  const mediumSolved = solvedStats?.medium ?? stats?.mediumSolved ?? 0;
  const hardSolved = solvedStats?.hard ?? stats?.hardSolved ?? 0;
  const totalSolved =
    solvedStats?.total ?? stats?.totalSolved ?? easySolved + mediumSolved + hardSolved;

  const totalEasy =
    totalProblems?.easy ??
    allProblems.filter((p) => p.difficulty?.toLowerCase() === "easy").length ??
    0;
  const totalMedium =
    totalProblems?.medium ??
    allProblems.filter((p) => p.difficulty?.toLowerCase() === "medium").length ??
    0;
  const totalHard =
    totalProblems?.hard ??
    allProblems.filter((p) => p.difficulty?.toLowerCase() === "hard").length ??
    0;

  const totalCatalog =
    totalProblems?.total ??
    (totalEasy + totalMedium + totalHard > 0 ? totalEasy + totalMedium + totalHard : allProblems.length);

  const pct = (solved, total) => (total > 0 ? Math.min(100, Math.round((solved / total) * 100)) : 0);
  const overallPercent = pct(totalSolved, totalCatalog);

  const rows = [
    { key: "easy", label: "Easy", solved: easySolved, total: totalEasy, text: "text-emerald-700 dark:text-emerald-400", bar: "bg-emerald-500" },
    { key: "medium", label: "Medium", solved: mediumSolved, total: totalMedium, text: "text-amber-700 dark:text-amber-400", bar: "bg-amber-500" },
    { key: "hard", label: "Hard", solved: hardSolved, total: totalHard, text: "text-rose-700 dark:text-rose-400", bar: "bg-rose-500" },
  ];

  return (
    <section className={`${SURFACE} relative overflow-hidden p-6`}>
      <CardBackdrop variant={0} />
      <div className="relative z-10 flex items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
          <Activity
size={18} className="text-emerald-600 dark:text-emerald-400" />
          <h2 className={SECTION_TITLE}>Problem solving</h2>
          </div>
          <p className={`mt-0.5 text-sm tabular-nums ${MUTED}`}>
            {totalSolved} of {totalCatalog} solved
          </p>
        </div>
        <span className="text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
          {overallPercent}%
        </span>
      </div>

      <div className="mt-6 space-y-5">
        {rows.map((r) => (
          <div key={r.key}>
            <div className="flex items-baseline justify-between text-sm">
              <span className={`font-medium ${r.text}`}>{r.label}</span>
              <span className="tabular-nums text-slate-900 dark:text-zinc-100 font-medium">
                {r.solved}
                <span className={`font-normal ${MUTED}`}> / {r.total}</span>
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <div
                className={`h-full rounded-full ${r.bar} transition-[width] duration-700 ease-out`}
                style={{ width: `${pct(r.solved, r.total)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

ProblemSolvingStatsCard.propTypes = {
  stats: PropTypes.object,
  solvedStats: PropTypes.object,
  totalProblems: PropTypes.object,
  allProblems: PropTypes.array,
};