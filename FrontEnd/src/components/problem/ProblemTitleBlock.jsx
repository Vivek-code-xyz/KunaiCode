import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { divider, muted } from "../../utils/ui";
import { TagOverflow } from "./TagOverflow";

export const ProblemTitleBlock = ({ problem }) => {
  const tags = Array.isArray(problem.tags) ? problem.tags : problem.tags ? [problem.tags] : [];

  const tone =
    problem.difficulty === "easy"
      ? { text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" }
      : problem.difficulty === "medium"
      ? { text: "text-amber-700 dark:text-amber-400", dot: "bg-amber-500" }
      : { text: "text-rose-700 dark:text-rose-400", dot: "bg-rose-500" };

  return (
    <header className={`space-y-3.5 pb-5 border-b ${divider}`}>
      <div className={`flex items-center gap-1.5 text-sm ${muted}`}>
        <Link
          to="/practice"
          className="inline-flex items-center gap-1 shrink-0 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
        >
          <ChevronLeft size={14} />
          <span>Problems</span>
        </Link>
        {tags[0] && (
          <>
            <ChevronRight size={14} className="shrink-0 opacity-60" />
            <span className="capitalize shrink-0">{tags[0]}</span>
          </>
        )}
        <ChevronRight size={14} className="shrink-0 opacity-60" />
        <span className="truncate font-medium text-slate-900 dark:text-white">
          {problem.title}
        </span>
      </div>

      {/* Single-line big problem title */}
      <h1
        title={problem.title}
        className="truncate text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white"
      >
        {problem.problemNumber ? `${problem.problemNumber}. ` : ""}
        {problem.title}
      </h1>

      {/* Difficulty + problem tags below title */}
      {(problem.difficulty || tags.length > 0) && (
        <div className="flex flex-wrap items-center gap-2.5">
          {problem.difficulty && (
            <span className={`inline-flex items-center gap-1.5 text-sm font-semibold capitalize ${tone.text}`}>
              <span className={`size-1.5 rounded-full ${tone.dot}`} />
              {problem.difficulty}
            </span>
          )}
          {problem.difficulty && tags.length > 0 && (
            <span className="h-3.5 w-px bg-slate-200 dark:bg-white/10" aria-hidden="true" />
          )}
          {tags.length > 0 && <TagOverflow tags={tags} />}
        </div>
      )}
    </header>
  );
};
