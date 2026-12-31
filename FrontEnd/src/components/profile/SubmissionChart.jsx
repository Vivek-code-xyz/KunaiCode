import React, { useState, useMemo } from "react";
import PropTypes from "prop-types";
import { SURFACE, MUTED, SECTION_TITLE, SELECT } from "./ui";
import { CardBackdrop } from "../ui/CardBackdrop";
import {PieChart} from "lucide-react";

const LEGEND = [
  { label: "Accepted", color: "bg-emerald-500" },
  { label: "Wrong answer", color: "bg-rose-500" },
  { label: "Time limit exceeded", color: "bg-amber-500" },
  { label: "Others", color: "bg-slate-400" },
];

export default function SubmissionChart({ monthlyStatusBreakdown = {}, monthlyBreakdown }) {
  const [timeRange, setTimeRange] = useState("6-months");

  const breakdownObj = useMemo(() => {
    if (monthlyBreakdown && typeof monthlyBreakdown === "object" && !Array.isArray(monthlyBreakdown)) {
      return monthlyBreakdown;
    }
    if (Array.isArray(monthlyBreakdown)) {
      const obj = {};
      monthlyBreakdown.forEach((item) => {
        const key = `${item.month} ${item.year}`;
        obj[key] = item;
      });
      return obj;
    }
    return monthlyStatusBreakdown || {};
  }, [monthlyStatusBreakdown, monthlyBreakdown]);

  const monthsData = useMemo(() => {
    const today = new Date();
    const result = [];
    const count = timeRange === "1-year" ? 12 : timeRange === "3-months" ? 3 : 6;

    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthName = d.toLocaleString("default", { month: "short" });
      const monthYear = `${monthName} ${d.getFullYear()}`;

      const raw = breakdownObj[monthYear] || { accepted: 0, wrong: 0, tle: 0, other: 0, total: 0 };

      const accepted = raw.accepted || 0;
      const wrong = raw.wrong || 0;
      const tle = raw.tle || 0;
      const other = raw.other || 0;
      const total = accepted + wrong + tle + other;

      result.push({ label: monthName, year: d.getFullYear(), accepted, wrong, tle, other, total });
    }

    return result;
  }, [breakdownObj, timeRange]);

  const maxTotal = Math.max(10, ...monthsData.map((m) => m.total));
  const hasAnySubmissions = monthsData.some((m) => m.total > 0);

  return (
    <section className={`${SURFACE} relative overflow-hidden p-6`}>
      <CardBackdrop variant={2} />
      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <PieChart size={18} className="text-emerald-600 dark:text-emerald-400" />
          <h2 className={SECTION_TITLE}>Submission statistics</h2>
          <p className={`mt-0.5 text-sm ${MUTED}`}>Outcome of your submissions by month</p>
        </div>

        <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)} className={SELECT} aria-label="Time range">
          <option value="6-months">Past 6 months</option>
          <option value="3-months">Past 3 months</option>
          <option value="1-year">Past 1 year</option>
        </select>
      </div>

      {/* Legend */}
      <ul className={`mt-5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm ${MUTED}`}>
        {LEGEND.map((l) => (
          <li key={l.label} className="flex items-center gap-2">
            <span className={`size-2 rounded-full ${l.color}`} />
            {l.label}
          </li>
        ))}
      </ul>

      {/* Stacked bars */}
      <div className="mt-6 h-44 w-full flex items-end justify-between gap-3 sm:gap-6">
        {monthsData.map((item, idx) => {
          const pct = (n) => (n / maxTotal) * 100;
          const segments = [
            { key: "other", value: item.other, color: "bg-slate-400", name: "Other" },
            { key: "tle", value: item.tle, color: "bg-amber-500", name: "Time limit exceeded" },
            { key: "wrong", value: item.wrong, color: "bg-rose-500", name: "Wrong answer" },
            { key: "accepted", value: item.accepted, color: "bg-emerald-500", name: "Accepted" },
          ];

          return (
            <div key={idx} className="group flex-1 flex flex-col items-center h-full justify-end">
              <div className="relative w-full max-w-[32px] sm:max-w-[40px] h-full flex flex-col justify-end overflow-hidden rounded-md bg-slate-100 dark:bg-white/[0.05]">
                {item.total > 0 ? (
                  segments.map(
                    (s) =>
                      s.value > 0 && (
                        <div
                          key={s.key}
                          className={`w-full ${s.color} transition-all duration-300 hover:opacity-80`}
                          style={{ height: `${pct(s.value)}%` }}
                          title={`${s.name}: ${s.value}`}
                        />
                      )
                  )
                ) : (
                  <div className="w-full h-1 bg-slate-200 dark:bg-white/10" />
                )}
              </div>

              <span className={`mt-2 text-xs tabular-nums transition-colors group-hover:text-slate-900 dark:group-hover:text-zinc-100 ${MUTED}`}>
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {!hasAnySubmissions && (
        <p className={`mt-3 text-center text-sm ${MUTED}`}>No submissions recorded in this time period yet.</p>
      )}
    </section>
  );
}

SubmissionChart.propTypes = {
  monthlyStatusBreakdown: PropTypes.object,
  monthlyBreakdown: PropTypes.oneOfType([PropTypes.object, PropTypes.array]),
};