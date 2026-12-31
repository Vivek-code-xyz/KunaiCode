import { Sparkles, Send, Loader2, Trash2 } from "lucide-react";
import { divider, sectionTitle, muted, focusRing } from "../../utils/ui";

const QUICK_PROMPTS = [
  "Explain the hint",
  "Brute force approach",
  "Optimal approach",
  "Time & space complexity",
];

export const AiHelperDock = ({ messages, prompt, onPromptChange, thinking, onSend, onClear }) => (
  <section className={`border-t pt-5 space-y-3 ${divider}`}>
    {/* Header */}
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <div className="size-7 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
          <Sparkles size={15} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4 className={sectionTitle}>AI helper</h4>
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              Beta
            </span>
          </div>
          <p className={`truncate text-xs ${muted}`}>
            Ask doubts, get hints, or learn the approach step by step.
          </p>
        </div>
      </div>

      {messages.length > 0 && (
        <button
          type="button"
          onClick={onClear}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${muted} hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100 transition-colors cursor-pointer ${focusRing}`}
        >
          <Trash2 size={12} />
          <span>Clear</span>
        </button>
      )}
    </div>

    {/* Conversation thread */}
    {(messages.length > 0 || thinking) && (
      <div className="max-h-56 overflow-y-auto space-y-2.5 pr-1">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`text-sm leading-normal whitespace-pre-wrap break-words ${
              m.role === "user"
                ? "ml-6 rounded-xl rounded-br-sm bg-emerald-500/10 px-3.5 py-2 text-emerald-900 dark:text-emerald-200 font-medium"
                : "border-l-2 border-slate-200 dark:border-white/10 pl-3 py-0.5 text-slate-700 dark:text-zinc-300"
            }`}
          >
            {m.text}
          </div>
        ))}
        {thinking && (
          <div className={`flex items-center gap-2 border-l-2 border-emerald-500/40 pl-3 py-1 text-xs ${muted}`}>
            <Loader2 size={13} className="animate-spin text-emerald-600 dark:text-emerald-400" />
            <span>Thinking...</span>
          </div>
        )}
      </div>
    )}

    {/* Input bar */}
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (prompt.trim() && !thinking) onSend();
      }}
      className="relative flex items-center"
    >
      <label htmlFor="ai-helper-input" className="sr-only">
        Ask AI helper about this problem
      </label>
      <input
        id="ai-helper-input"
        type="text"
        placeholder="Ask anything about this problem..."
        value={prompt}
        onChange={(e) => onPromptChange(e.target.value)}
        className="h-10 w-full rounded-xl bg-slate-50 dark:bg-white/[0.03] ring-1 ring-slate-200 dark:ring-white/[0.08] pl-3.5 pr-24 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/70 transition"
      />
      <button
        type="submit"
        disabled={thinking || !prompt.trim()}
        title="Ask AI (5 XP)"
        className={`absolute right-1.5 inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2 text-white hover:bg-emerald-700 active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition ${focusRing}`}
        aria-label="Send prompt (5 XP)"
      >
        {thinking ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
        <span className="text-[10px] font-bold tabular-nums">5 XP</span>
      </button>
    </form>

    {/* Compact quick-prompt chips */}
    <div className="flex flex-wrap items-center gap-2">
      {QUICK_PROMPTS.map((chip) => (
        <button
          key={chip}
          type="button"
          disabled={thinking}
          onClick={() => onSend(chip)}
          className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer bg-slate-100/80 text-slate-600 hover:bg-emerald-500/10 hover:text-emerald-700 dark:bg-white/[0.05] dark:text-zinc-300 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400 disabled:opacity-50 transition-colors ${focusRing}`}
        >
          {chip}
        </button>
      ))}
    </div>
  </section>
);
