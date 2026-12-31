import { useState, useEffect } from "react";
import { Play, Pause, Send, Copy, Check, RotateCcw, Loader2, Timer } from "lucide-react";
import { divider, field, focusRing, btnPrimary, btnSecondary, btnIcon, muted } from "../../utils/ui";

function formatClock(sec) {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(rem).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

export const EditorToolbar = ({
  langOptions,
  currentLang,
  onLangChange,
  codeCopied,
  onCopy,
  onReset,
  onRun,
  onSubmit,
  testing,
  submitting,
  dailyQuota,
  isAdmin,
}) => {
  const remainingRuns = dailyQuota?.remainingFreeRuns ?? 5;
  const freeRunsLimit = dailyQuota?.freeRunsLimit ?? 5;
  const runXpCost = dailyQuota?.runXpCost ?? 2;
  const remainingSubmits = dailyQuota?.remainingFreeSubmits ?? 5;
  const freeSubmitsLimit = dailyQuota?.freeSubmitsLimit ?? 5;
  const submitXpCost = dailyQuota?.submitXpCost ?? 5;
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  return (
    <div className={`shrink-0 px-4 py-2.5 flex items-center justify-between gap-2 border-b ${divider}`}>
      <div className="flex items-center gap-2.5">
        <select
          value={currentLang}
          onChange={(e) => onLangChange(e.target.value)}
          aria-label="Language"
        >
          {langOptions.map((l) => (
            <option key={l} value={l}>
              {l === "cpp" ? "C++" : l.charAt(0).toUpperCase() + l.slice(1)}
            </option>
          ))}
        </select>

        {/* Stopwatch: start, stop (pause), reset */}
        <div
          className={`hidden sm:inline-flex items-center gap-1 rounded-xl px-2.5 h-9 ${field}`}
          title="Problem stopwatch"
        >
          <Timer size={14} className={timerRunning ? "text-emerald-500" : muted} />
          <span className="min-w-[3.1rem] text-center text-xs font-semibold tabular-nums text-slate-800 dark:text-zinc-200">
            {formatClock(elapsedSec)}
          </span>
          <button
            type="button"
            onClick={() => setTimerRunning((v) => !v)}
            className={`grid size-6 place-items-center rounded-md hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-700 dark:text-zinc-200 cursor-pointer ${focusRing}`}
            title={timerRunning ? "Stop timer" : "Start timer"}
            aria-label={timerRunning ? "Stop timer" : "Start timer"}
          >
            {timerRunning ? <Pause size={12} /> : <Play size={12} className="fill-current" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setElapsedSec(0);
            }}
            className={`grid size-6 place-items-center rounded-md hover:bg-slate-200/70 dark:hover:bg-white/10 ${muted} hover:text-slate-900 dark:hover:text-white cursor-pointer ${focusRing}`}
            title="Reset timer"
            aria-label="Reset timer"
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={onCopy} className={`${btnIcon} cursor-pointer ${focusRing}`} title="Copy Code">
          {codeCopied ? <Check size={15} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={15} />}
        </button>

        <button onClick={onReset} className={`${btnIcon} cursor-pointer ${focusRing}`} title="Reset to Initial Code">
          <RotateCcw size={15} />
        </button>

        <button
          onClick={onRun}
          disabled={testing || submitting}
          title={
            isAdmin
              ? "Run code (Admin)"
              : remainingRuns > 0
              ? `${remainingRuns} of ${freeRunsLimit} free runs left today`
              : `Daily free runs used. Costs ${runXpCost} XP per run.`
          }
          className={`${btnSecondary} inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:pointer-events-none ${focusRing}`}
        >
          {testing ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} className="fill-current" />}
          <span>Run code</span>
          {!isAdmin && (
            <span
              className={`ml-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                remainingRuns > 0
                  ? "bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-zinc-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }`}
            >
              {remainingRuns > 0 ? `${remainingRuns}/${freeRunsLimit} Free` : `${runXpCost} XP`}
            </span>
          )}
        </button>

        <button
          onClick={onSubmit}
          disabled={testing || submitting}
          title={
            isAdmin
              ? "Submit code (Admin)"
              : remainingSubmits > 0
              ? `${remainingSubmits} of ${freeSubmitsLimit} free submissions left today`
              : `Daily free submissions used. Costs ${submitXpCost} XP per submission.`
          }
          className={`${btnPrimary} inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:pointer-events-none ${focusRing}`}
        >
          {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          <span>Submit</span>
          {!isAdmin && (
            <span
              className={`ml-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                remainingSubmits > 0
                  ? "bg-white/20 text-white"
                  : "bg-amber-400/25 text-amber-100"
              }`}
            >
              {remainingSubmits > 0 ? `${remainingSubmits}/${freeSubmitsLimit} Free` : `${submitXpCost} XP`}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
