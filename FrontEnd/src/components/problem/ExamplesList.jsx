import { Copy, Check } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { mdCompactComponents } from "../markdownStyles";
import { sectionTitle, muted, rowDivide, focusRing } from "../../utils/ui";
import { formatTestCaseInput, formatTestCaseOutput } from "../../utils/formatTestCase";

export const ExamplesList = ({ cases, copiedKey, onCopy, kind }) => {
  if (!cases || !cases.length) return null;

  return (
    <section className="space-y-4">
      <h3 className={sectionTitle}>Examples</h3>
      <div className="space-y-6">
        {cases.map((tc, idx) => {
          const isFunc = kind === "function" || typeof tc.input === "object";
          const formattedInput = formatTestCaseInput(tc.input, isFunc ? "function" : "stdio");
          const formattedOutput = formatTestCaseOutput(tc.output);

          return (
            <div key={idx} className="border-l-2 border-emerald-500/60 pl-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">Example {idx + 1}</h4>
                <button
                  onClick={() => onCopy(`Input: ${formattedInput}\nOutput: ${formattedOutput}`, `ex-${idx}`)}
                  className={`inline-flex items-center gap-1 rounded text-xs ${muted} hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer ${focusRing}`}
                >
                  {copiedKey === `ex-${idx}` ? (
                    <Check size={12} className="text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy size={12} />
                  )}
                  <span>{copiedKey === `ex-${idx}` ? "Copied" : "Copy"}</span>
                </button>
              </div>

              <dl className={`mt-2 divide-y ${rowDivide} text-sm`}>
                <div className="grid grid-cols-[6rem_1fr] gap-3 py-2">
                  <dt className={`font-medium ${muted}`}>Input</dt>
                  <dd className="whitespace-pre-wrap break-words font-mono text-slate-800 dark:text-zinc-200">
                    {formattedInput}
                  </dd>
                </div>
                <div className="grid grid-cols-[6rem_1fr] gap-3 py-2">
                  <dt className={`font-medium ${muted}`}>Output</dt>
                  <dd className="whitespace-pre-wrap break-words font-mono text-slate-800 dark:text-zinc-200">
                    {formattedOutput}
                  </dd>
                </div>
                {tc.explaination && (
                  <div className="grid grid-cols-[6rem_1fr] gap-3 py-2">
                    <dt className={`font-medium ${muted}`}>Explanation</dt>
                    <dd className="min-w-0 space-y-1.5 text-slate-600 dark:text-zinc-400">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdCompactComponents}>
                        {tc.explaination}
                      </ReactMarkdown>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          );
        })}
      </div>
    </section>
  );
};
