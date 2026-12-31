import { useState, useRef, useEffect } from "react";
import { Terminal, FileText, ChevronUp, ChevronDown } from "lucide-react";
import { card, divider, muted, focusRing, btnIcon } from "../../utils/ui";
import { TestCasesTab } from "./TestCasesTab";
import { ResultTab } from "./ResultTab";

const tabClass = (active) =>
  `h-full inline-flex items-center gap-1.5 -mb-px border-b-2 px-2.5 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${focusRing} ${
    active
      ? "border-emerald-500 text-emerald-700 dark:text-emerald-400"
      : `border-transparent ${muted} hover:text-slate-900 dark:hover:text-zinc-100`
  }`;

export const BottomPanel = ({
  expanded,
  onToggleExpanded,
  tab,
  onSelectTab,
  onCustomTest,
  output,
  cases,
  selectedIdx,
  onSelectCase,
  copiedKey,
  onCopy,
}) => {
  const [panelHeight, setPanelHeight] = useState(280);
  const draggingRef = useRef(false);
  const startYRef = useRef(0);
  const startHRef = useRef(280);

  useEffect(() => {
    const onMove = (e) => {
      if (!draggingRef.current) return;
      const delta = startYRef.current - e.clientY;
      const maxH = Math.max(240, window.innerHeight - 240);
      const next = Math.min(maxH, Math.max(140, startHRef.current + delta));
      setPanelHeight(next);
    };
    const onUp = () => {
      if (draggingRef.current) {
        draggingRef.current = false;
        document.body.style.cursor = "";
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const startResize = (e) => {
    draggingRef.current = true;
    startYRef.current = e.clientY;
    startHRef.current = expanded ? panelHeight : 44;
    if (!expanded) onToggleExpanded();
    document.body.style.cursor = "row-resize";
  };

  return (
    <>
      {/* Separated thin horizontal drag beam between Editor card and Test cases card */}
      <div
        onMouseDown={startResize}
        title="Drag up or down to resize test cases"
        className="group h-1.5 w-full shrink-0 cursor-row-resize flex items-center justify-center select-none"
      >
        <span className="h-[2px] w-6 rounded-full bg-slate-300 dark:bg-white/20 group-hover:w-10 group-hover:bg-emerald-500 transition-all" />
      </div>

      {/* Bottom Card: Test cases & Result */}
      <div
        style={expanded ? { height: `${panelHeight}px` } : undefined}
        className={`${card} flex flex-col shrink-0 overflow-hidden ${expanded ? "" : "h-9"}`}
      >
        <div className={`h-9 px-3 flex items-center justify-between shrink-0 bg-slate-50/80 dark:bg-[#1a1a1e] ${expanded ? `border-b ${divider}` : ""}`}>
        <div className="flex items-center gap-2 h-full">
          <button onClick={() => onSelectTab("testcases")} className={tabClass(tab === "testcases" && expanded)}>
            <Terminal size={13} />
            <span>Test cases</span>
          </button>

          <button onClick={() => onSelectTab("result")} className={tabClass(tab === "result" && expanded)}>
            <FileText size={13} />
            <span>Result</span>
            {output?.type === "submit" && (
              <span
                className={`size-1.5 rounded-full ${
                  output.result.status === "accepted" ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleExpanded}
            className={`${btnIcon} cursor-pointer ${focusRing}`}
            title={expanded ? "Collapse panel" : "Expand panel"}
          >
            {expanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="pp-thin-scroll flex-1 min-h-0 overflow-y-auto px-3.5 py-3">
          {tab === "testcases" && (
            <TestCasesTab
              cases={cases}
              output={output}
              selectedIdx={selectedIdx}
              onSelect={onSelectCase}
              copiedKey={copiedKey}
              onCopy={onCopy}
            />
          )}
          {tab === "result" && <ResultTab output={output} />}
        </div>
      )}
      </div>
    </>
  );
};
