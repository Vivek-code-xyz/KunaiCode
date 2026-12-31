import { Code2 } from "lucide-react";
import FeatureLockOverlay from "../FeatureLockOverlay";
import { HighlightedCode } from "../ui/HighlightedCode";
import { sectionTitle, muted } from "../../utils/ui";

export const SolutionsTab = ({ problem, problemId, unlockStatus, onUnlock }) => {
  const validSolutions = (problem.referenceCode || []).filter(
    (ref) => (ref.completeCode || ref.code || "").trim().length > 0
  );

  return (
    <div className="space-y-4">
      {!unlockStatus.unlockedSolution && !unlockStatus.isAdmin ? (
        <FeatureLockOverlay
          feature="solution"
          title="Reference Solutions Locked"
          description="Unlock verified, optimal implementations across C++, Python, and Java with line-by-line annotations."
          cost={unlockStatus.costs?.solution || 25}
          userXp={unlockStatus.currentXp || 0}
          problemId={problemId}
          onUnlock={onUnlock}
        />
      ) : validSolutions.length === 0 ? (
        <div className="py-16 px-4 text-center flex flex-col items-center justify-center gap-3">
          <div className="size-12 rounded-2xl bg-slate-100 dark:bg-white/[0.05] flex items-center justify-center text-slate-400 dark:text-zinc-500">
            <Code2 size={24} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-zinc-100">
            No solution available
          </h3>
          <p className={`text-sm max-w-sm ${muted}`}>
            No reference solution has been published for this problem yet.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <h3 className={sectionTitle}>Verified reference code</h3>
          {validSolutions.map((ref, i) => (
            <div key={i} className="space-y-2">
              <span className="text-sm font-semibold capitalize text-emerald-700 dark:text-emerald-400">
                {ref.language}
              </span>
              <div className="overflow-x-auto rounded-xl bg-slate-50 dark:bg-[#17171a] border border-slate-200/70 dark:border-white/[0.07] p-4">
                <HighlightedCode code={ref.completeCode || ref.code} showLineNumbers />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
