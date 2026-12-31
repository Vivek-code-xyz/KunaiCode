import { CheckCircle2, XCircle, Copy, Check } from "lucide-react";
import { muted, rowDivide, focusRing } from "../../utils/ui";
import { VerdictBanner } from "./VerdictBanner";
import { formatTestCaseInput, formatTestCaseOutput } from "../../utils/formatTestCase";

const CaseField = ({ label, value, copied, onCopy, tone }) => {
  const displayValue = value === "" || value === null || value === undefined ? "—" : value;
  const accent =
    tone === "ok"
      ? "border-emerald-500"
      : tone === "bad"
      ? "border-rose-500"
      : "border-slate-200 dark:border-white/15";

  return (
    <div className="py-2.5 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <span className={`text-sm font-medium ${muted}`}>{label}</span>
        <button
          type="button"
          onClick={onCopy}
          aria-label={`Copy ${label.toLowerCase()}`}
          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs ${muted} hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer ${focusRing}`}
        >
          {copied ? <Check size={13} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={13} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre
        className={`mt-1 m-0 border-l-2 ${accent} pl-3.5 font-mono text-[15px] leading-relaxed text-slate-900 dark:text-zinc-100 whitespace-pre-wrap break-words`}
      >
        {displayValue}
      </pre>
    </div>
  );
};

export const TestCasesTab = ({ cases, output, selectedIdx, onSelect, copiedKey, onCopy }) => {
  const testResults = output?.type === "run" ? output.result?.testCases || [] : [];
  const safeIdx = selectedIdx >= 0 && selectedIdx < cases.length ? selectedIdx : 0;
  const activeCase = cases[safeIdx] || {};
  const activeResult = testResults[safeIdx] || null;

  if (!cases.length) {
    return <p className={`text-sm ${muted}`}>This problem has no visible test cases.</p>;
  }

  const isFunction = typeof activeCase.input === "object" && activeCase.input !== null;
  const formattedInput = formatTestCaseInput(activeCase.input, isFunction ? "function" : "stdio");
  const formattedExpected = formatTestCaseOutput(activeCase.output);
  const formattedActual = activeResult ? formatTestCaseOutput(activeResult.actualOutput) : "";
  const isResultPass = activeResult?.status === "Accepted";

  return (
    <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
      {/* Left: Vertically stacked Case 1, Case 2, Case 3 */}
      <div className="w-full sm:w-28 shrink-0 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible sm:border-r border-slate-200/70 dark:border-white/[0.07] sm:pr-3">
        {cases.map((_, idx) => {
          const tcResult = testResults[idx];
          const isSelected = safeIdx === idx;
          const isPassed = tcResult?.status === "Accepted";
          const isFailed = tcResult && tcResult.status !== "Accepted";

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelect(idx)}
              className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer border-l-2 ${focusRing} ${
                isSelected
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : `border-transparent ${muted} hover:bg-slate-100/70 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-zinc-100`
              }`}
            >
              <span>Case {idx + 1}</span>
              {isPassed ? (
                <CheckCircle2 size={14} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : isFailed ? (
                <XCircle size={14} className="shrink-0 text-rose-600 dark:text-rose-400" />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Right: Wide Input / Expected Output / Your Output */}
      <div className="flex-1 min-w-0 w-full space-y-3">
        <div className={`divide-y ${rowDivide}`}>
          <CaseField
            label="Input"
            value={formattedInput}
            copied={copiedKey === `tc-input-${safeIdx}`}
            onCopy={() => onCopy(formattedInput, `tc-input-${safeIdx}`)}
          />

          <CaseField
            label="Expected output"
            value={formattedExpected}
            copied={copiedKey === `tc-expected-${safeIdx}`}
            onCopy={() => onCopy(formattedExpected, `tc-expected-${safeIdx}`)}
          />

          {activeResult && (
            <CaseField
              label="Your output"
              value={formattedActual}
              tone={isResultPass ? "ok" : "bad"}
              copied={copiedKey === `tc-actual-${safeIdx}`}
              onCopy={() => onCopy(formattedActual, `tc-actual-${safeIdx}`)}
            />
          )}

          {activeResult?.stdout && (
            <CaseField
              label="Stdout"
              value={activeResult.stdout}
              copied={copiedKey === `tc-stdout-${safeIdx}`}
              onCopy={() => onCopy(activeResult.stdout, `tc-stdout-${safeIdx}`)}
            />
          )}
        </div>

        <VerdictBanner output={output} />
      </div>
    </div>
  );
};
