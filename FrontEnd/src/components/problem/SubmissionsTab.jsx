import { Link } from "react-router-dom";
import { History } from "lucide-react";
import { sectionTitle, muted, rowDivide, btnSoft, focusRing } from "../../utils/ui";

export const SubmissionsTab = ({ submissions }) => (
  <div className="space-y-2">
    <h3 className={sectionTitle}>Past submissions</h3>
    {submissions.length > 0 ? (
      <div className={`divide-y ${rowDivide}`}>
        {submissions.map((s) => {
          const accepted = s.status === "accepted";
          return (
            <div key={s._id} className="flex items-center justify-between gap-4 py-4">
              <div>
                <p
                  className={`inline-flex items-center gap-2 text-sm font-medium capitalize ${
                    accepted ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"
                  }`}
                >
                  <span className={`size-1.5 rounded-full ${accepted ? "bg-emerald-500" : "bg-rose-500"}`} />
                  {s.language} — {s.status}
                </p>
                <p className={`mt-0.5 text-sm tabular-nums ${muted}`}>
                  Passed {s.testCasesPassed} / {s.testCasesTotal} test cases
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className={`text-sm tabular-nums ${muted}`}>
                  {new Date(s.createdAt).toLocaleDateString()}
                </span>
                <Link
                  to={`/submissions/${s._id}`}
                  className={`${btnSoft} px-3 py-1.5 text-sm font-medium transition-colors ${focusRing}`}
                >
                  View details
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    ) : (
      <div className="py-16 px-4 text-center flex flex-col items-center justify-center gap-3">
        <div className="size-12 rounded-2xl bg-slate-100 dark:bg-white/[0.05] flex items-center justify-center text-slate-400 dark:text-zinc-500">
          <History size={24} />
        </div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-zinc-100">
          No submissions available
        </h3>
        <p className={`text-sm max-w-sm ${muted}`}>
          Run or submit your code to see your submission history here.
        </p>
      </div>
    )}
  </div>
);