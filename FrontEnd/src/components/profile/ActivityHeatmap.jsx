import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { SURFACE, MUTED, SECTION_TITLE, SELECT } from "./ui";
import { CardBackdrop } from "../ui/CardBackdrop";
import { Activity } from "lucide-react";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const RANGE_MONTHS = { "3-months": 3, "6-months": 6, "1-year": 12 };

// Local YYYY-MM-DD (toISOString() converts to UTC and shifts the date in
// timezones like IST, which puts submissions on the wrong day).
const toKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const getCellColor = (count) => {
  if (!count) return "bg-slate-200/80 dark:bg-white/[0.07]";
  if (count === 1) return "bg-emerald-300 dark:bg-emerald-800";
  if (count <= 3) return "bg-emerald-400 dark:bg-emerald-600";
  if (count <= 5) return "bg-emerald-500";
  return "bg-emerald-600 dark:bg-emerald-400";
};

export default function ActivityHeatmap({ dailyCounts = {} }) {
  const [timeRange, setTimeRange] = useState("6-months");
  const monthsCount = RANGE_MONTHS[timeRange];

  const scrollRef = useRef(null);
  const tipRef = useRef(null);

  // Each month is its own block of columns. Day 1 sits on its real weekday row,
  // in a fresh column, so the next month starts right after the previous
  // month's last day (next row) without sharing a column with it.
  const months = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = toKey(today);
    const out = [];

    for (let i = monthsCount - 1; i >= 0; i--) {
      const first = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const cells = Array(first.getDay()).fill(null); // blank rows above day 1

      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(first.getFullYear(), first.getMonth(), d);
        const key = toKey(date);
        const count = dailyCounts[key] || 0;
        const pretty = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
        cells.push({
          key,
          count,
          future: date > today,
          isToday: key === todayKey,
          tip: `${count} ${count === 1 ? "submission" : "submissions"} on ${pretty}`,
        });
      }

      const month = first.toLocaleDateString("en-US", { month: "short" });
      const showYear = i === monthsCount - 1 || first.getMonth() === 0;
      out.push({
        id: `${first.getFullYear()}-${first.getMonth()}`,
        label: showYear ? `${month} ${first.getFullYear()}` : month,
        cells,
      });
    }
    return out;
  }, [dailyCounts, monthsCount]);

  // Always show the most recent months first
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [monthsCount]);

  // Tooltip is updated through a ref (no React state) so hovering never
  // re-renders the grid. That is what keeps hover smooth.
  const hideTip = useCallback(() => {
    const tip = tipRef.current;
    if (tip) tip.style.opacity = "0";
  }, []);

  const handleOver = useCallback((e) => {
    const cell = e.target.closest("[data-tip]");
    const tip = tipRef.current;
    if (!cell || !tip) return;

    const rect = cell.getBoundingClientRect();
    const wasHidden = tip.style.opacity !== "1";

    tip.textContent = cell.dataset.tip;
    if (wasHidden) tip.style.transition = "opacity 150ms ease"; // don't glide in from the old spot
    tip.style.transform = `translate3d(${rect.left + rect.width / 2}px, ${rect.top - 8}px, 0) translate(-50%, -100%)`;
    if (wasHidden) {
      void tip.offsetWidth; // flush so the jump is instant
      tip.style.transition = "opacity 150ms ease, transform 120ms ease-out";
    }
    tip.style.opacity = "1";
  }, []);

  return (
    <section className={`${SURFACE} p-6 relative overflow-hidden`}>
      <CardBackdrop variant={1} />
      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
          <Activity
          size={18} className="text-emerald-600 dark:text-emerald-400" />
          <h2 className={SECTION_TITLE}>Activity overview</h2>
          </div>
          <p className={`mt-0.5 text-sm ${MUTED}`}>Submissions per day</p>
        </div>

        <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)} className={SELECT} aria-label="Time range">
          <option value="6-months">Last 6 months</option>
          <option value="3-months">Last 3 months</option>
          <option value="1-year">Last 1 year</option>
        </select>
      </div>

      {/* Heatmap */}
      <div className="mt-6 flex gap-2">
        {/* Weekday labels live outside the scroll area, so boxes never slide under them */}
        <div className={`shrink-0 flex flex-col gap-1 pt-1 pr-1 text-[11px] leading-4 select-none ${MUTED}`}>
          <div className="h-4" />
          {WEEKDAYS.map((d) => (
            <div key={d} className="h-4">
              {d}
            </div>
          ))}
        </div>

        {/* Only the months scroll */}
        <div ref={scrollRef} onScroll={hideTip} className="flex-1 min-w-0 overflow-x-auto p-1 pb-2">
          <div onMouseOver={handleOver} onMouseLeave={hideTip} className="flex min-w-max justify-between gap-4">
            {months.map((m) => (
              <div key={m.id} className="flex flex-col gap-1">
                <div className={`h-4 text-[11px] leading-4 font-medium whitespace-nowrap select-none ${MUTED}`}>
                  {m.label}
                </div>
                <div className="grid grid-rows-7 grid-flow-col gap-1">
                  {m.cells.map((cell, i) =>
                    !cell || cell.future ? (
                      <div key={i} className="size-4" />
                    ) : (
                      <div
                        key={cell.key}
                        data-tip={cell.tip}
                        className={`relative size-4 rounded-[4px] cursor-pointer transition-[transform,filter] duration-150 ease-out will-change-transform hover:scale-125 hover:z-10 hover:brightness-110 ${getCellColor(
                          cell.count
                        )} ${cell.isToday ? "outline outline-1 outline-offset-1 outline-emerald-600/70 dark:outline-emerald-400/70" : ""}`}
                      />
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className={`mt-3 flex items-center justify-end gap-2 text-xs ${MUTED}`}>
        <span>Less</span>
        <div className="flex items-center gap-1">
          <div className="size-3 rounded-sm bg-slate-200/80 dark:bg-white/[0.07]" />
          <div className="size-3 rounded-sm bg-emerald-300 dark:bg-emerald-800" />
          <div className="size-3 rounded-sm bg-emerald-400 dark:bg-emerald-600" />
          <div className="size-3 rounded-sm bg-emerald-500" />
          <div className="size-3 rounded-sm bg-emerald-600 dark:bg-emerald-400" />
        </div>
        <span>More</span>
      </div>

      {/* Tooltip: always mounted, moved via ref */}
      <div
        ref={tipRef}
        className="fixed top-0 left-0 z-50 pointer-events-none whitespace-nowrap rounded-lg bg-slate-900 dark:bg-zinc-100 px-2.5 py-1 text-xs font-medium text-white dark:text-slate-900 shadow-lg opacity-0"
        style={{
          transition: "opacity 150ms ease, transform 120ms ease-out",
          willChange: "transform, opacity",
        }}
      />
    </section>
  );
}