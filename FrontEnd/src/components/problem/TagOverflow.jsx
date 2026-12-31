import { useState } from "react";
import { createPortal } from "react-dom";
import { muted, focusRing } from "../../utils/ui";

export const TagChip = ({ children }) => (
  <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-white/[0.07] px-2.5 py-1 text-[13px] font-medium capitalize text-slate-600 dark:text-zinc-300">
    {children}
  </span>
);

// First tag + "+N"; hovering "+N" lists the rest (portal, so nothing gets clipped)
export const TagOverflow = ({ tags }) => {
  const [pos, setPos] = useState(null);
  if (!tags.length) return null;
  const [first, ...rest] = tags;

  const show = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({ top: r.bottom + 6, left: r.left });
  };
  const hide = () => setPos(null);

  return (
    <>
      <TagChip>{first}</TagChip>
      {rest.length > 0 && (
        <button
          type="button"
          onMouseEnter={show}
          onMouseLeave={hide}
          onFocus={show}
          onBlur={hide}
          className={`rounded px-1 text-xs font-medium tabular-nums ${muted} hover:text-slate-900 dark:hover:text-zinc-100 transition-colors ${focusRing}`}
        >
          +{rest.length}
        </button>
      )}
      {pos &&
        rest.length > 0 &&
        createPortal(
          <div
            style={{ top: pos.top, left: pos.left }}
            className="pp-pop fixed z-50 flex w-max max-w-xs flex-wrap gap-1.5 rounded-xl bg-white dark:bg-[#222226] p-3 ring-1 ring-slate-200/70 dark:ring-white/[0.07] shadow-[0_8px_30px_-8px_rgba(15,23,42,0.25)] dark:shadow-[0_8px_30px_-8px_rgba(0,0,0,0.7)]"
          >
            {rest.map((tag, i) => (
              <TagChip key={i}>{tag}</TagChip>
            ))}
          </div>,
          document.body
        )}
    </>
  );
};