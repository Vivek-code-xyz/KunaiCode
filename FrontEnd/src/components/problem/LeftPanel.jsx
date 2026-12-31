import { ChevronRight } from "lucide-react";
import { card, muted, focusRing } from "../../utils/ui";
import { ChatAI } from "../ChatAI";
import { ProblemDiscussions } from "../ProblemDiscussions";
import { ProblemTabs, PROBLEM_TABS } from "./ProblemTabs";
import { DescriptionTab } from "./DescriptionTab";
import { EditorialTab } from "./EditorialTab";
import { SolutionsTab } from "./SolutionsTab";
import { SubmissionsTab } from "./SubmissionsTab";
import { NotesTab } from "./NotesTab";

export const LeftPanel = ({
  width,
  folded,
  onToggleFold,
  activeTab,
  onTabChange,
  problem,
  problemId,
  cases,
  copiedKey,
  onCopy,
  unlockStatus,
  onUnlock,
  onXpChange,
  submissions,
  notes,
  notesSaveState,
  onNotesChange,
  pendingAiPrompt,
  onConsumeAiPrompt,
  aiDock,
}) => {
  if (folded) {
    return (
      <aside className={`${card} hidden lg:flex w-11 mr-1.5 shrink-0 h-full flex-col items-center py-2 gap-1.5 overflow-hidden`}>
        <button
          type="button"
          onClick={onToggleFold}
          title="Expand panel"
          aria-label="Expand left panel"
          className={`grid size-7 shrink-0 place-items-center rounded-md ${muted} hover:bg-slate-200/70 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer ${focusRing}`}
        >
          <ChevronRight size={15} />
        </button>

        <div className="w-5 h-px shrink-0 bg-slate-200 dark:bg-white/10" />

        <div className="pp-noscroll flex-1 w-full flex flex-col items-center justify-start gap-1.5 overflow-y-auto py-0.5">
          {PROBLEM_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onTabChange(tab.id);
                  onToggleFold();
                }}
                title={tab.label}
                className={`flex flex-col items-center gap-1 py-1.5 px-1.5 rounded-md transition-colors cursor-pointer shrink-0 ${focusRing} ${
                  isActive
                    ? "bg-slate-100 dark:bg-white/[0.08] text-slate-900 dark:text-white"
                    : `${muted} hover:text-slate-900 dark:hover:text-white`
                }`}
              >
                <Icon size={14} className={tab.color} />
                <span className="text-[11px] leading-none font-medium [writing-mode:vertical-rl] tracking-wide">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </aside>
    );
  }

  return (
    <div
      style={{ width: `${width}%` }}
      className={`${card} w-full lg:w-auto h-full flex flex-col overflow-hidden shrink-0`}
    >
      <ProblemTabs activeTab={activeTab} onChange={onTabChange} onFold={onToggleFold} />

      <div className="pp-thin-scroll flex-1 overflow-y-auto px-6 py-5">
        {activeTab === "description" && (
          <DescriptionTab
            problem={problem}
            problemId={problemId}
            cases={cases}
            copiedKey={copiedKey}
            onCopy={onCopy}
            aiDock={aiDock}
          />
        )}

        {activeTab === "editorial" && (
          <EditorialTab
            problem={problem}
            problemId={problemId}
            unlockStatus={unlockStatus}
            onUnlock={onUnlock}
          />
        )}

        {activeTab === "solutions" && (
          <SolutionsTab
            problem={problem}
            problemId={problemId}
            unlockStatus={unlockStatus}
            onUnlock={onUnlock}
          />
        )}

        {activeTab === "submissions" && <SubmissionsTab submissions={submissions} />}

        {activeTab === "notes" && (
          <NotesTab notes={notes} saveState={notesSaveState} onChange={onNotesChange} />
        )}

        {activeTab === "AI" && (
          <ChatAI
            problem={problem}
            initialPrompt={pendingAiPrompt}
            onConsumeInitialPrompt={onConsumeAiPrompt}
            isAdmin={unlockStatus.isAdmin}
            promptCost={unlockStatus.dailyQuota?.aiPromptCost ?? 5}
            onXpChange={onXpChange}
          />
        )}

        {activeTab === "discussions" && <ProblemDiscussions problemId={problemId} />}
      </div>
    </div>
  );
};
