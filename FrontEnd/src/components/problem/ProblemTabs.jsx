import { FileText, BookOpen, FlaskConical, History, StickyNote, Sparkles, ChevronLeft } from "lucide-react";
import { divider, muted, focusRing } from "../../utils/ui";

export const PROBLEM_TABS = [
  { id: "description", label: "Description", icon: FileText, color: "text-sky-500" },
  { id: "editorial", label: "Editorial", icon: BookOpen, color: "text-amber-500" },
  { id: "solutions", label: "Solutions", icon: FlaskConical, color: "text-cyan-500" },
  { id: "submissions", label: "Submissions", icon: History, color: "text-indigo-400" },
  { id: "notes", label: "Notes", icon: StickyNote, color: "text-violet-400" },
  { id: "AI", label: "AI Helper", icon: Sparkles, color: "text-emerald-400" },
];

export const ProblemTabs = ({ activeTab, onChange, onFold }) => (
  <div className={`shrink-0 flex items-center justify-between gap-1 px-2 bg-slate-50/80 dark:bg-[#1a1a1e] border-b ${divider}`}>
    <div className="pp-noscroll flex items-center gap-0.5 overflow-x-auto">
      {PROBLEM_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-3 text-xs sm:text-[13px] font-medium whitespace-nowrap rounded-t-md transition-colors cursor-pointer ${focusRing} ${
              isActive
                ? "text-slate-900 dark:text-white bg-white dark:bg-[#1f1f23]"
                : `${muted} hover:text-slate-900 dark:hover:text-zinc-100`
            }`}
          >
            <Icon size={14} className={isActive ? tab.color : `${tab.color} opacity-75`} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>

    {onFold && (
      <button
        type="button"
        onClick={onFold}
        title="Fold panel"
        aria-label="Fold left panel"
        className={`hidden lg:inline-flex shrink-0 items-center justify-center size-7 rounded-md ${muted} hover:bg-slate-200/70 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer ${focusRing}`}
      >
        <ChevronLeft size={15} />
      </button>
    )}
  </div>
);
