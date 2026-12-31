import { AlertTriangle } from "lucide-react";
import { pageBg, pageText, card, sectionTitle, muted, btnPrimary, focusRing } from "../../utils/ui";
import { ProblemPageSkeleton } from "../ui/PageSkeletons";

export const ProblemLoading = () => <ProblemPageSkeleton />;

export const ProblemError = ({ error, onBack }) => (
  <div className={`h-screen ${pageBg} ${pageText} flex items-center justify-center p-8`}>
    <div className={`${card} w-full max-w-md p-8 text-center`}>
      <AlertTriangle size={40} className="mx-auto mb-4 text-rose-600 dark:text-rose-400" />
      <h2 className={`${sectionTitle} mb-1`}>Error loading problem</h2>
      <p className={`mb-6 text-sm ${muted}`}>{error || "Problem not found"}</p>
      <button onClick={onBack} className={`${btnPrimary} ${focusRing}`}>
        Return to practice
      </button>
    </div>
  </div>
);