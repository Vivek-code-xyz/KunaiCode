import { CheckCircle, XCircle } from "lucide-react";
import { muted, toneOk, toneBad } from "../../utils/ui";

// Describes the last execution using only real response data.
export const getOutcome = (output) => {
  if (!output) return null;

  if (output.type === "error") return { ok: false, title: "Error" };

  if (output.type === "submit") {
    const ok = output.result?.status === "accepted";
    return { ok, title: output.result?.verdict || (ok ? "Accepted" : "Failed") };
  }

  // type === "run"
  if (output.result?.globalError) return { ok: false, title: "Error" };
  const cases = output.result?.testCases || [];
  const ok = cases.length > 0 && cases.every((c) => c.status === "Accepted");
  return { ok, title: ok ? "Accepted" : "Failed" };
};

export const VerdictBanner = ({ output }) => {
  const outcome = getOutcome(output);
  if (!outcome) return null;

  const { runtime, memory } = output.result || {};
  const Icon = outcome.ok ? CheckCircle : XCircle;

  return (
    <div className={`flex items-center gap-3 rounded-xl p-3.5 ring-1 ${outcome.ok ? toneOk : toneBad}`}>
      <Icon size={20} className="shrink-0" />
      <div>
        <div className="text-base font-semibold text-slate-900 dark:text-white">{outcome.title}</div>
        {(runtime != null || memory != null) && (
          <div className={`mt-0.5 flex items-center gap-3 text-sm tabular-nums ${muted}`}>
            {runtime != null && <span>Runtime: {runtime} ms</span>}
            {memory != null && <span>Memory: {memory} MB</span>}
          </div>
        )}
      </div>
    </div>
  );
};