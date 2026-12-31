import { ArrowUpRight, BookOpen, Check, Layers, Loader2, PenLine } from "lucide-react";
import { sectionTitle, muted, field } from "../../utils/ui";

// Real save status, driven by the existing notesSaveState
const SaveStatus = ({ state }) => {
  if (state === "saving") {
    return (
      <span className={`flex items-center gap-1 text-sm font-medium ${muted}`}>
        <Loader2 size={14} className="animate-spin" /> Saving…
      </span>
    );
  }
  if (state === "unsaved") {
    return <span className="text-sm font-medium text-amber-700 dark:text-amber-400">Unsaved changes</span>;
  }
  return (
    <span className="flex items-center gap-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">
      <Check size={14} /> Saved
    </span>
  );
};

export const NotesTab = ({ notes, saveState, onChange }) => (
  <div className="space-y-5">
    <div className="flex items-center justify-between">
      <h3 className={sectionTitle}>Personal problem scratchpad</h3>
      <SaveStatus state={saveState} />
    </div>
    <textarea
      className={`w-full h-72 rounded-lg p-3 font-mono text-sm leading-relaxed text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`}
      value={notes}
      onChange={onChange}
      placeholder="Record invariants, edge cases, or complexity notes..."
    />

    <a
      href="https://notedownn.vercel.app/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open notedownn in a new tab"
      className="nd-poster group px-4 py-3.5 sm:px-5 sm:py-4"
    >
      {/* Layered paper clutter background */}
      <span aria-hidden="true" className="nd-clutter-sheet nd-clutter-sheet--b" />
      <span aria-hidden="true" className="nd-clutter-sheet nd-clutter-sheet--a" />
      <span aria-hidden="true" className="nd-clutter-sheet nd-clutter-sheet--c" />

      {/* Oversized typographic decoration bleeding off edges */}
      <span aria-hidden="true" className="nd-watermark-top">
        01
      </span>
      <span aria-hidden="true" className="nd-watermark-bottom">
        notes
      </span>

      {/* Print crop marks */}
      <span aria-hidden="true" className="nd-crop left-2 top-2 border-l border-t" />
      <span aria-hidden="true" className="nd-crop right-2 bottom-2 border-r border-b" />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="nd-display-title">notedownn</h4>
            <span className="nd-pill">
              <PenLine size={11} aria-hidden="true" />
              <span>Notes app</span>
            </span>
          </div>

          <p className="nd-tagline">
            Structured, interactive notes built for deeper focus and quick review.
          </p>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-0.5">
            <span className="nd-feature-item">
              <Layers size={12} className="nd-feature-icon" aria-hidden="true" />
              <span>Structured layout</span>
            </span>
            <span className="nd-feature-item">
              <BookOpen size={12} className="nd-feature-icon" aria-hidden="true" />
              <span>Interactive notes</span>
            </span>
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
          <span className="nd-cta">
            <span>Open notedownn</span>
            <ArrowUpRight size={14} className="nd-cta-arrow" aria-hidden="true" />
          </span>
          <span className="nd-meta-label">notedownn.vercel.app</span>
        </div>
      </div>
    </a>
  </div>
);