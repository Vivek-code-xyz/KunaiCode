import { Play } from "lucide-react";
import { muted, toneOk, toneBad } from "../../utils/ui";
import { getOutcome } from "./VerdictBanner";

export const ResultTab = ({ output }) => {
  if (!output) {
    return (
      <div className={`h-full flex flex-col items-center justify-center space-y-1 text-center text-sm ${muted}`}>
        <Play size={20} className="opacity-50" />
        <p>No execution recorded yet.</p>
        <p className="text-xs">Click "Run code" or "Submit" above to see complete results.</p>
      </div>
    );
  }

  const outcome = getOutcome(output);

  return (
    <div className="pp-thin-scroll h-full overflow-y-auto space-y-2.5 pr-1">
      {output.type === "error" && (
        <div className={`rounded-lg p-3 text-sm font-medium ring-1 ${toneBad}`}>{output.message}</div>
      )}

      {output.type === "run" &&
        (output.result.globalError ? (
          <div className={`rounded-lg p-3 font-mono text-sm ring-1 ${toneBad}`}>{output.result.globalError}</div>
        ) : outcome.ok ? (
          <div className={`space-y-1 rounded-lg p-3 ring-1 ${toneOk}`}>
            <p className="text-sm font-semibold tabular-nums">
              All {output.result.testCases.length} visible test cases passed!
            </p>
            <p className={`text-xs ${muted}`}>
              Click "Submit" to test your solution against the full hidden test suite.
            </p>
          </div>
        ) : (
          <div className={`rounded-lg p-3 text-sm font-semibold ring-1 ${toneBad}`}>
            {output.result.testCases?.length
              ? "Some visible test cases failed."
              : "No test case results were returned."}
          </div>
        ))}

      {output.type === "submit" && (
        <div className={`space-y-1 rounded-lg p-3 ring-1 ${outcome.ok ? toneOk : toneBad}`}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-base font-semibold">Verdict: {outcome.title}</span>
            {output.result.passed != null && output.result.total != null && (
              <span className="text-sm font-medium tabular-nums">
                Passed: {output.result.passed} / {output.result.total}
              </span>
            )}
          </div>

          {(output.result.runtime != null || output.result.memory != null) && (
            <div className={`flex items-center gap-4 pt-1 text-sm tabular-nums ${muted}`}>
              {output.result.runtime != null && <span>Runtime: {output.result.runtime} ms</span>}
              {output.result.memory != null && <span>Memory: {output.result.memory} MB</span>}
            </div>
          )}

          {output.result.errorMessage && (
            <p className="mt-2 border-t border-rose-500/20 pt-2 font-mono text-sm">
              {output.result.errorMessage}
            </p>
          )}
        </div>
      )}
    </div>
  );
};