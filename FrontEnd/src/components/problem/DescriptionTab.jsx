import { useState } from "react";
import { MessageSquare, ChevronDown, ChevronUp } from "lucide-react";
import { divider, sectionTitle, btnSecondary, focusRing } from "../../utils/ui";
import { ProblemTitleBlock } from "./ProblemTitleBlock";
import { MarkdownContent } from "./MarkdownContent";
import { ExamplesList } from "./ExamplesList";
import { ProblemDiscussions } from "../ProblemDiscussions";

export const DescriptionTab = ({ problem, problemId, cases, copiedKey, onCopy, aiDock }) => {
  const [showDiscussion, setShowDiscussion] = useState(false);

  return (
    <div className="space-y-8">
      <ProblemTitleBlock problem={problem} />

      {problem.description && (
        <section className="space-y-3.5 text-[15.5px] leading-7">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-zinc-50">
            Problem statement
          </h3>
          <MarkdownContent>{problem.description}</MarkdownContent>
        </section>
      )}

      <ExamplesList cases={cases} copiedKey={copiedKey} onCopy={onCopy} kind={problem.kind} />

      <section className={`border-t pt-5 space-y-3 ${divider}`}>
        <div className="flex items-center justify-between gap-3">
          <h3 className={`${sectionTitle} flex items-center gap-2`}>
            <MessageSquare size={16} className="text-emerald-600 dark:text-emerald-400" />
            <span>Discussion</span>
          </h3>
          <button
            type="button"
            onClick={() => setShowDiscussion((v) => !v)}
            className={`${btnSecondary} inline-flex items-center gap-1.5 cursor-pointer ${focusRing}`}
          >
            <span>{showDiscussion ? "Hide discussions" : "Show discussions"}</span>
            {showDiscussion ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>

        {showDiscussion && (
          <div className="pp-thin-scroll max-h-[460px] overflow-y-auto pr-1">
            <ProblemDiscussions problemId={problemId} />
          </div>
        )}
      </section>

      {aiDock}
    </div>
  );
};
