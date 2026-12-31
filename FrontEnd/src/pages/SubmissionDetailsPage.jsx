import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Sidebar from "../components/Sidebar.jsx";
import ThemeSelector from "../components/ThemeSelector.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import UserMenu from "../components/UserMenu.jsx";
import { CardBackdrop } from "../components/ui/CardBackdrop.jsx";
import { HighlightedCode } from "../components/ui/HighlightedCode.jsx";
import { SubmissionDetailsSkeleton } from "../components/ui/PageSkeletons.jsx";
import { formatTestCaseInput, formatTestCaseOutput } from "../utils/formatTestCase.js";
import axiosClient from "../utils/axiosClient.js";
import {
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  FileCode,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  Send,
  Cpu,
  Calendar,
  X,
  Menu,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

/* Small, shared animations. Disabled automatically for reduced-motion users. */
const styles = `
@keyframes sd-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes sd-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
.sd-fade { animation: sd-fade .35s ease-out both; }
.sd-bar  { transform-origin: bottom; animation: sd-grow .5s cubic-bezier(.2,.7,.2,1) both; }
@media (prefers-reduced-motion: reduce) { .sd-fade, .sd-bar { animation: none; } }
`;

const SURFACE =
  "bg-white dark:bg-[#1f1f23] rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.06),0_4px_16px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_6px_20px_-8px_rgba(0,0,0,0.5)]";
const DIVIDER = "border-slate-200/70 dark:border-white/[0.07]";
const MUTED = "text-slate-500 dark:text-zinc-400";
const SECTION_TITLE = "text-base font-semibold text-slate-900 dark:text-zinc-50";
const GHOST_BTN =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-emerald-500";

const RUNTIME_BINS = [15, 25, 45, 75, 95, 80, 50, 30, 15, 8];
const MEMORY_BINS = [10, 30, 60, 90, 75, 45, 25, 12, 6, 4];

function Histogram({ bins, userBin, label, tone, ticks }) {
  const bar = tone === "emerald" ? "bg-emerald-500" : "bg-violet-500";
  const dim = tone === "emerald" ? "bg-emerald-500/20" : "bg-violet-500/20";
  return (
    <div>
      <div className="h-32 flex items-end gap-1.5 pt-2">
        {bins.map((h, i) => (
          <div key={i} className="flex-1 h-full flex flex-col items-center justify-end">
            {i === userBin && (
              <span className="mb-1.5 text-[11px] font-medium text-slate-700 dark:text-zinc-200 whitespace-nowrap">
                {label}
              </span>
            )}
            <div
              className={`sd-bar w-full rounded-t-sm ${i === userBin ? bar : dim}`}
              style={{ height: `${Math.round(h * 0.78)}%`, animationDelay: `${i * 30}ms` }}
            />
          </div>
        ))}
      </div>
      <div className={`flex justify-between mt-2 text-xs tabular-nums ${MUTED}`}>
        {ticks.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  );
}

function Metric({ icon: Icon, label, value, sub, subTone }) {
  return (
    <div className="px-5 first:pl-0 last:pr-0 py-1">
      <div className={`flex items-center gap-1.5 text-sm ${MUTED}`}>
        <Icon size={15} />
        {label}
      </div>
      <div className="mt-1.5 text-lg font-semibold tabular-nums text-slate-900 dark:text-zinc-50">
        {value}
      </div>
      {sub && (
        <div className={`mt-0.5 text-sm ${subTone || MUTED}`}>{sub}</div>
      )}
    </div>
  );
}

export default function SubmissionDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submissionData, setSubmissionData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showAllTestCases, setShowAllTestCases] = useState(false);

  const [customInput, setCustomInput] = useState("");
  const [customOutput, setCustomOutput] = useState("");
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [isSubmittingCode, setIsSubmittingCode] = useState(false);
  const [runError, setRunError] = useState("");

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axiosClient.get(`/submissions/${id}`);
      setSubmissionData(res.data);
      const firstTc = res.data.submission?.testCaseResults?.[0];
      if (firstTc?.input !== undefined && firstTc?.input !== null) {
        setCustomInput(
          typeof firstTc.input === "string" ? firstTc.input : JSON.stringify(firstTc.input)
        );
      }
    } catch (err) {
      console.error("Failed to load submission details:", err);
      setError(err.response?.data?.message || "Failed to load submission");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleCopyCode = () => {
    if (submissionData?.submission?.code) {
      navigator.clipboard.writeText(submissionData.submission.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRunCode = async () => {
    if (!submissionData?.submission?.problemId?._id) return;
    setIsRunningCode(true);
    setRunError("");
    setCustomOutput("");

    try {
      const problemId = submissionData.submission.problemId._id;
      const res = await axiosClient.post(`/submit/run/${problemId}`, {
        language: submissionData.submission.language,
        code: submissionData.submission.code,
      });

      if (res.data.globalError) {
        setRunError(res.data.globalError);
      } else if (res.data.testCases && res.data.testCases.length > 0) {
        const outStr = res.data.testCases
          .map((tc, idx) => {
            const kind = typeof tc.input === "object" && tc.input !== null ? "function" : "stdio";
            return `Case ${idx + 1} [${tc.status}]:\nInput: ${formatTestCaseInput(tc.input, kind)}\nExpected: ${formatTestCaseOutput(tc.expectedOutput)}\nActual: ${formatTestCaseOutput(tc.actualOutput)}`;
          })
          .join("\n\n");
        setCustomOutput(outStr);
      } else {
        setCustomOutput("Execution completed with no output.");
      }
    } catch (err) {
      setRunError(err.response?.data?.message || err.message || "Execution error");
    } finally {
      setIsRunningCode(false);
    }
  };

  const handleReSubmit = async () => {
    if (!submissionData?.submission?.problemId?._id) return;
    setIsSubmittingCode(true);
    setRunError("");

    try {
      const problemId = submissionData.submission.problemId._id;
      const res = await axiosClient.post(`/submit/submit/${problemId}`, {
        language: submissionData.submission.language,
        code: submissionData.submission.code,
      });

      if (res.data.submissionId) {
        navigate(`/submissions/${res.data.submissionId}`);
      } else {
        fetchDetails();
      }
    } catch (err) {
      setRunError(err.response?.data?.message || err.message || "Submission error");
    } finally {
      setIsSubmittingCode(false);
    }
  };

  if (loading) {
    return <SubmissionDetailsSkeleton />;
  }

  if (error || !submissionData) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#f6f7f9] dark:bg-[#141417] p-6">
        <AlertTriangle className="text-rose-500 mb-3" size={36} />
        <h2 className="text-xl font-semibold text-slate-900 dark:text-zinc-50">
          {error || "Submission not found"}
        </h2>
        <p className={`text-sm mt-1.5 max-w-md text-center ${MUTED}`}>
          You may not have permission to view this submission, or it may have been deleted.
        </p>
        <Link
          to="/submissions"
          className="mt-5 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
        >
          Back to my submissions
        </Link>
      </div>
    );
  }

  const { submission, beats, nav, similarSubmissions } = submissionData;
  const problem = submission.problemId || {};
  const isAccepted = submission.status === "accepted";
  const dateFormatted = new Date(submission.createdAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const languageLabel =
    submission.language === "cpp"
      ? "C++ (GCC)"
      : submission.language?.charAt(0).toUpperCase() + submission.language?.slice(1);

  const allResults = submission.testCaseResults || [];
  const testCasesToDisplay = showAllTestCases ? allResults : allResults.slice(0, 5);

  return (
    <>
      <style>{styles}</style>

        <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-8">
          <div className="max-w-[1280px] mx-auto space-y-6 sd-fade">
            {/* Breadcrumb + prev/next */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <nav className={`flex items-center gap-2 text-sm ${MUTED}`}>
                <Link to="/practice" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Practice
                </Link>
                <span aria-hidden>/</span>
                <Link
                  to={`/problem/${problem._id}`}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  {problem.title || "Problem"}
                </Link>
                <span aria-hidden>/</span>
                <span className="font-medium text-slate-900 dark:text-zinc-100">
                  #{submission._id.slice(-7)}
                </span>
              </nav>

              <div className="flex items-center gap-1 self-end sm:self-auto">
                <button
                  onClick={() => nav.prevId && navigate(`/submissions/${nav.prevId}`)}
                  disabled={!nav.prevId}
                  className={GHOST_BTN}
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>
                <button
                  onClick={() => nav.nextId && navigate(`/submissions/${nav.nextId}`)}
                  disabled={!nav.nextId}
                  className={GHOST_BTN}
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT */}
              <div className="lg:col-span-7 space-y-6">
                {/* Verdict + metrics: one surface, separated by dividers */}
                <section className={`${SURFACE} relative overflow-hidden p-7`}>
                  <CardBackdrop variant={0} />
                  <div className="relative z-10 flex items-center gap-4">
                    {isAccepted ? (
                      <CheckCircle2 size={40} className="text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={1.75} />
                    ) : (
                      <XCircle size={40} className="text-rose-600 dark:text-rose-400 shrink-0" strokeWidth={1.75} />
                    )}
                    <div>
                      <h1
                        className={`text-3xl font-bold tracking-tight ${
                          isAccepted
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {submission.verdict || (isAccepted ? "Accepted" : "Wrong Answer")}
                      </h1>
                      <p className={`text-sm mt-1 ${MUTED}`}>
                        {isAccepted
                          ? "All test cases passed."
                          : submission.errorMessage ||
                            `Failed on test case ${submission.testCasesPassed + 1}.`}
                      </p>
                    </div>
                  </div>

                  <div className={`mt-7 pt-6 border-t ${DIVIDER} grid grid-cols-2 sm:grid-cols-4 sm:divide-x divide-slate-200/70 dark:divide-white/[0.07] gap-y-6`}>
                    <Metric
                      icon={Clock}
                      label="Runtime"
                      value={submission.runtime > 0 ? `${submission.runtime} ms` : "—"}
                      sub={
                        isAccepted && beats?.beatsRuntime !== undefined
                          ? `Beats ${beats.beatsRuntime}%`
                          : null
                      }
                      subTone="text-emerald-700 dark:text-emerald-400 font-medium"
                    />
                    <Metric
                      icon={Cpu}
                      label="Memory"
                      value={submission.memory > 0 ? `${submission.memory} MB` : "—"}
                      sub={
                        isAccepted && beats?.beatsMemory !== undefined
                          ? `Beats ${beats.beatsMemory}%`
                          : null
                      }
                      subTone="text-violet-700 dark:text-violet-400 font-medium"
                    />
                    <Metric icon={FileCode} label="Language" value={languageLabel} />
                    <Metric icon={Calendar} label="Submitted" value={dateFormatted} />
                  </div>
                </section>

                {/* Test cases */}
                <section className={`${SURFACE} relative overflow-hidden p-7`}>
                  <CardBackdrop variant={1} />
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-baseline gap-3">
                      <h2 className={SECTION_TITLE}>Test cases</h2>
                      <span className={`text-sm tabular-nums ${isAccepted ? "text-emerald-700 dark:text-emerald-400" : MUTED} font-medium`}>
                        {submission.testCasesPassed} / {submission.testCasesTotal || allResults.length} passed
                      </span>
                    </div>
                    <span className={`text-sm tabular-nums ${MUTED}`}>{submission.runtime} ms</span>
                  </div>

                  <div className="relative z-10 mt-5 space-y-2 overflow-x-auto">
                    <div className={`grid grid-cols-[2.25rem_2.75rem_minmax(140px,1.5fr)_minmax(90px,1fr)_minmax(90px,1fr)_4.5rem] items-center gap-3 px-3 pb-1 text-xs font-medium ${MUTED}`}>
                      <span className="text-center">#</span>
                      <span>Status</span>
                      <span>Input</span>
                      <span>Expected</span>
                      <span>Your output</span>
                      <span className="text-right">Time</span>
                    </div>

                    <div className="space-y-2">
                      {testCasesToDisplay.map((tc, idx) => {
                        const ok = tc.status === "Accepted";
                        const tcKind = typeof tc.input === "object" && tc.input !== null ? "function" : "stdio";
                        const inputStr = tc.input !== undefined && tc.input !== null && tc.input !== ""
                          ? formatTestCaseInput(tc.input, tcKind)
                          : "—";
                        const expectedStr = tc.expectedOutput !== undefined && tc.expectedOutput !== null && tc.expectedOutput !== ""
                          ? formatTestCaseOutput(tc.expectedOutput)
                          : "—";
                        const actualStr = tc.actualOutput !== undefined && tc.actualOutput !== null && tc.actualOutput !== ""
                          ? formatTestCaseOutput(tc.actualOutput)
                          : (tc.error || "—");
                        return (
                          <div
                            key={idx}
                            className="grid grid-cols-[2.25rem_2.75rem_minmax(140px,1.5fr)_minmax(90px,1fr)_minmax(90px,1fr)_4.5rem] items-center gap-3 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] hover:bg-slate-100/80 dark:hover:bg-white/[0.055] px-3 py-2.5 text-sm transition-colors"
                          >
                            <span className={`text-center text-xs font-medium tabular-nums ${MUTED}`}>
                              {tc.index || idx + 1}
                            </span>
                            <span className="flex items-center">
                              {ok ? (
                                <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <XCircle size={16} className="text-rose-600 dark:text-rose-400" />
                              )}
                            </span>
                            <span className="font-mono text-[13px] text-slate-700 dark:text-zinc-200 truncate" title={inputStr}>
                              {inputStr}
                            </span>
                            <span className="font-mono text-[13px] text-slate-700 dark:text-zinc-300 truncate" title={expectedStr}>
                              {expectedStr}
                            </span>
                            <span
                              className={`font-mono text-[13px] truncate ${
                                ok ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                              }`}
                              title={actualStr}
                            >
                              {actualStr}
                            </span>
                            <span className={`text-right text-xs tabular-nums ${MUTED}`}>
                              {tc.executionTimeMs || 1} ms
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {allResults.length > 5 && (
                    <button
                      onClick={() => setShowAllTestCases(!showAllTestCases)}
                      className={`${GHOST_BTN} mt-3 mx-auto flex`}
                    >
                      {showAllTestCases ? (
                        <>
                          <ChevronUp size={15} /> Show fewer
                        </>
                      ) : (
                        <>
                          <ChevronDown size={15} /> Show all {allResults.length} test cases
                        </>
                      )}
                    </button>
                  )}
                </section>

                {/* Performance */}
                <section className={`${SURFACE} relative overflow-hidden p-7`}>
                  <CardBackdrop variant={2} />
                  <h2 className={`${SECTION_TITLE} relative z-10`}>Performance</h2>

                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-0 sm:divide-x divide-slate-200/70 dark:divide-white/[0.07] mt-5">
                    <div className="sm:pr-8">
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                          Runtime <span className="tabular-nums">{submission.runtime} ms</span>
                        </span>
                        <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                          Beats {beats?.beatsRuntime || 50}%
                        </span>
                      </div>
                      <Histogram
                        bins={RUNTIME_BINS}
                        userBin={4}
                        tone="emerald"
                        label={`${submission.runtime} ms`}
                        ticks={["1 ms", "10 ms", "100 ms"]}
                      />
                    </div>

                    <div className="sm:pl-8">
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                          Memory <span className="tabular-nums">{submission.memory} MB</span>
                        </span>
                        <span className="text-sm font-semibold text-violet-700 dark:text-violet-400">
                          Beats {beats?.beatsMemory || 50}%
                        </span>
                      </div>
                      <Histogram
                        bins={MEMORY_BINS}
                        userBin={3}
                        tone="violet"
                        label={`${submission.memory} MB`}
                        ticks={["10 MB", "14 MB", "20 MB"]}
                      />
                    </div>
                  </div>
                </section>
              </div>

              {/* RIGHT */}
              <div className="lg:col-span-5 space-y-6">
                {/* Code */}
                <section className={`${SURFACE} relative overflow-hidden`}>
                  <CardBackdrop variant={0} />
                  <div className="relative z-10 px-6 pt-5 pb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <h2 className={SECTION_TITLE}>Code</h2>
                      <span className={`text-sm ${MUTED}`}>{languageLabel}</span>
                    </div>
                    <button onClick={handleCopyCode} className={GHOST_BTN} title="Copy source code">
                      {copied ? (
                        <>
                          <Check size={15} className="text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={15} />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  <div className="bg-slate-50 dark:bg-[#17171a] overflow-auto max-h-[380px] px-6 py-4">
                    <HighlightedCode code={submission.code} showLineNumbers />
                  </div>
                </section>

                {/* Custom test */}
                <section className={`${SURFACE} relative overflow-hidden p-6`}>
                  <CardBackdrop variant={1} />
                  <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap">
                    <h2 className={SECTION_TITLE}>Custom test</h2>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleRunCode}
                        disabled={isRunningCode || isSubmittingCode}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-white/[0.07] hover:bg-slate-200 dark:hover:bg-white/[0.11] active:scale-[0.97] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isRunningCode ? <span className="loading loading-spinner loading-xs" /> : <Play size={14} />}
                        Run
                      </button>
                      <button
                        onClick={handleReSubmit}
                        disabled={isRunningCode || isSubmittingCode}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.97] shadow-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSubmittingCode ? <span className="loading loading-spinner loading-xs" /> : <Send size={14} />}
                        Submit
                      </button>
                    </div>
                  </div>

                  <label className="block mt-5">
                    <span className={`text-sm font-medium ${MUTED}`}>Input</span>
                    <input
                      type="text"
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="Enter test input"
                      className={`mt-1 w-full py-2 text-sm font-mono bg-transparent border-b ${DIVIDER} text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 transition-colors`}
                    />
                  </label>

                  {(customOutput || runError) && (
                    <div className="mt-5 sd-fade">
                      <span className={`text-sm font-medium ${MUTED}`}>Output</span>
                      <pre
                        className={`mt-2 pl-4 border-l-2 font-mono text-[13px] leading-6 whitespace-pre-wrap max-h-48 overflow-y-auto ${
                          runError
                            ? "border-rose-500 text-rose-700 dark:text-rose-400"
                            : "border-emerald-500 text-slate-800 dark:text-zinc-200"
                        }`}
                      >
                        {runError || customOutput}
                      </pre>
                    </div>
                  )}
                </section>

                {/* Recent submissions */}
                {similarSubmissions && similarSubmissions.length > 0 && (
                  <section className="px-2">
                    <div className="flex items-center justify-between px-3">
                      <h2 className={`text-sm font-medium ${MUTED}`}>Recent on this problem</h2>
                      <Link
                        to="/submissions"
                        className={`text-sm ${MUTED} hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors`}
                      >
                        View all
                      </Link>
                    </div>

                    <div
                      className={`mt-3 grid grid-cols-[1fr_auto_auto] sm:grid-cols-[1fr_72px_72px_64px] gap-x-4 px-3 pb-2 text-xs font-medium border-b ${DIVIDER} ${MUTED}`}
                    >
                      <span>User</span>
                      <span className="hidden sm:block">Language</span>
                      <span className="text-right">Runtime</span>
                      <span className="hidden sm:block text-right">Memory</span>
                    </div>

                    <ul className="mt-1">
                      {similarSubmissions.map((s) => (
                        <li
                          key={s._id}
                          className="grid grid-cols-[1fr_auto_auto] sm:grid-cols-[1fr_72px_72px_64px] items-center gap-x-4 px-3 py-2.5 rounded-lg text-sm hover:bg-slate-100/70 dark:hover:bg-white/[0.04] transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {s.user?.avatar ? (
                              <img src={s.user.avatar} alt="" className="w-6 h-6 rounded-full object-cover" />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-white/10 flex items-center justify-center text-xs text-slate-600 dark:text-zinc-300">
                                {s.user?.username?.[0] || "U"}
                              </div>
                            )}
                            <span
                              className={`truncate ${
                                s.isCurrentUser
                                  ? "font-medium text-slate-900 dark:text-zinc-50"
                                  : "text-slate-700 dark:text-zinc-300"
                              }`}
                            >
                              {s.isCurrentUser ? "You" : s.user?.username || "Anonymous"}
                            </span>
                            {s.isCurrentUser && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" aria-label="Your submission" />
                            )}
                          </div>

                          <span className={`hidden sm:block ${MUTED}`}>{s.language}</span>
                          <span className={`text-right tabular-nums ${MUTED}`}>{s.runtime} ms</span>
                          <span className={`hidden sm:block text-right tabular-nums ${MUTED}`}>{s.memory} MB</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            </div>
          </div>
        </main>
    </>
  );
}