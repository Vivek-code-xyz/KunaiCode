import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { updateUser } from "../Redux/authSlice";
import axiosClient from "../utils/axiosClient";
import { useTheme } from "../context/ThemeContext";
import { getMonacoThemeName } from "../utils/themeConfig";
import { pageBg, pageText } from "../utils/ui";

import { PAGE_CSS } from "../components/problem/problemStyles";
import { ProblemLoading, ProblemError } from "../components/problem/PageStates";
import { ProblemHeader } from "../components/problem/ProblemHeader";
import { XpToast } from "../components/problem/XpToast";
import { ResizeHandle } from "../components/problem/ResizeHandle";
import { LeftPanel } from "../components/problem/LeftPanel";
import { AiHelperDock } from "../components/problem/AiHelperDock";
import { RightPanel } from "../components/problem/RightPanel";
import { BottomPanel } from "../components/problem/BottomPanel";

const ProblemPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { theme } = useTheme();

  // Problem & State
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Editor & Language
  const [codeMap, setCodeMap] = useState({});
  const [langOptions, setLangOptions] = useState([]);
  const [currentLang, setCurrentLang] = useState("");
  const editorRef = useRef(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  // Notes
  const [notes, setNotes] = useState("");
  const [notesSaveState, setNotesSaveState] = useState("saved");
  const notesDebounceRef = useRef(null);

  // Testing & Execution Output
  const [output, setOutput] = useState(null);
  const [testing, setTesting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissions, setSubmissions] = useState([]);

  // Left Tabs: 'description' | 'editorial' | 'solutions' | 'submissions' | 'notes' | 'AI' | 'discussions'
  const [activeTab, setActiveTab] = useState("description");
  const [leftFolded, setLeftFolded] = useState(false);

  // Bottom Testcase Panel: collapsed by default, expands on Run or Submit
  const [isBottomExpanded, setIsBottomExpanded] = useState(false);
  const [bottomTab, setBottomTab] = useState("testcases"); // 'testcases' | 'result'
  const [selectedTestCaseIdx, setSelectedTestCaseIdx] = useState(0);
  const [customTestInput, setCustomTestInput] = useState("");
  const [isCustomTestMode, setIsCustomTestMode] = useState(false);

  // Copied test input / output tooltips
  const [copiedKey, setCopiedKey] = useState(null);

  // XP & Feature Unlock State
  const [unlockStatus, setUnlockStatus] = useState({
    unlockedAI: false,
    unlockedSolution: false,
    unlockedEditorial: false,
    costs: { ai: 5, solution: 25, editorial: 10 },
    currentXp: 0,
    isAdmin: false,
  });
  const [dailyQuota, setDailyQuota] = useState({
    remainingFreeRuns: 5,
    remainingFreeSubmits: 5,
    freeRunsLimit: 5,
    freeSubmitsLimit: 5,
    runXpCost: 2,
    submitXpCost: 5,
    aiPromptCost: 5,
  });
  const [limitToast, setLimitToast] = useState(null);
  const [xpAwardNotification, setXpAwardNotification] = useState(null);

  const syncXpGlobally = (newXp) => {
    if (newXp === undefined || newXp === null || Number.isNaN(Number(newXp))) return;
    const val = Number(newXp);
    setUnlockStatus((prev) => ({ ...prev, currentXp: val }));
    dispatch(updateUser({ xp: val }));
  };

  const showLimitToast = (msg) => {
    setLimitToast(msg);
    setTimeout(() => {
      setLimitToast((curr) => (curr === msg ? null : curr));
    }, 5000);
  };

  // Inline AI Helper Dock (at bottom of description tab)
  const [aiPrompt, setAiPrompt] = useState("");
  const [inlineAiMessages, setInlineAiMessages] = useState([]);
  const [inlineAiThinking, setInlineAiThinking] = useState(false);
  const [pendingAiPrompt, setPendingAiPrompt] = useState(null);

  // 40% Left / 60% Right resizable layout
  const [leftWidth, setLeftWidth] = useState(40);
  const isResizingRef = useRef(false);
  const containerRef = useRef(null);

  // Resizing logic
  const startResizing = (e) => {
    e.preventDefault();
    isResizingRef.current = true;
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", stopResizing);
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
  };

  const handleMouseMove = (e) => {
    if (!isResizingRef.current || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const newLeftWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
    const clamped = Math.min(Math.max(newLeftWidth, 25), 75);
    setLeftWidth(clamped);
  };

  const stopResizing = () => {
    isResizingRef.current = false;
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", stopResizing);
    document.body.style.userSelect = "";
    document.body.style.cursor = "";
  };

  // Notes persistence
  const persistNotes = async (contentToSave) => {
    try {
      setNotesSaveState("saving");
      await axiosClient.put(`/problem/${id}/notes`, { content: contentToSave });
      setNotesSaveState("saved");
    } catch (err) {
      console.error("Failed to save note:", err);
      setNotesSaveState("unsaved");
    }
  };

  const handleNotesChange = (e) => {
    const val = e.target.value;
    setNotes(val);
    setNotesSaveState("unsaved");

    if (notesDebounceRef.current) {
      clearTimeout(notesDebounceRef.current);
    }
    notesDebounceRef.current = setTimeout(() => {
      persistNotes(val);
    }, 1200);
  };

  // Data Fetching
  const fetchProblem = async () => {
    try {
      setLoading(true);
      const { data } = await axiosClient.get(`/problem/${id}`);
      setProblem(data);
      const langs = data.startCode?.map((s) => s.language) || [];
      setLangOptions(langs);
      if (langs.length && !currentLang) setCurrentLang(langs[0]);
      const map = {};
      data.startCode?.forEach((s) => (map[s.language] = s.initialCode));
      setCodeMap(map);
    } catch (e) {
      if (e.response?.status === 401) {
        window.location.href = "/login";
        return;
      }
      setError(e.response?.data || "Unable to fetch problem");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async () => {
    try {
      const { data } = await axiosClient.get(`/problem/submissions/${id}`);
      setSubmissions(Array.isArray(data) ? data : []);
    } catch (e) {
      setSubmissions([]);
    }
  };

  const fetchNotes = async () => {
    try {
      const { data } = await axiosClient.get(`/problem/${id}/notes`);
      if (data && typeof data.content === "string") {
        setNotes(data.content);
        setNotesSaveState("saved");
      }
    } catch (err) {
      const stored = localStorage.getItem(`notes-${id}`) || "";
      if (stored) setNotes(stored);
    }
  };

  const fetchUnlockStatus = async () => {
    try {
      const { data } = await axiosClient.get(`/problem/${id}/unlock-status`);
      setUnlockStatus(data);
      if (data.currentXp !== undefined) {
        dispatch(updateUser({ xp: Number(data.currentXp) }));
      }
      if (data.dailyQuota) {
        setDailyQuota(data.dailyQuota);
      }
    } catch (err) {
      console.error("fetchUnlockStatus error:", err);
    }
  };

  const handleFeatureUnlocked = (unlockData) => {
    setUnlockStatus((prev) => ({
      ...prev,
      currentXp: unlockData.remainingXp,
      unlockedAI: unlockData.unlockedAI,
      unlockedSolution: unlockData.unlockedSolution,
      unlockedEditorial: unlockData.unlockedEditorial,
    }));
    if (unlockData.remainingXp !== undefined) {
      dispatch(updateUser({ xp: Number(unlockData.remainingXp) }));
    }
    fetchProblem();
  };

  useEffect(() => {
    fetchProblem();
    fetchSubmissions();
    fetchNotes();
    fetchUnlockStatus();
  }, [id]);

  // Editor Actions
  const handleEditorDidMount = (editor) => {
    editorRef.current = editor;
    editor.onDidChangeCursorPosition((e) => {
      setCursorPos({ line: e.position.lineNumber, col: e.position.column });
    });
  };

  const handleCopyCode = () => {
    if (codeMap[currentLang]) {
      navigator.clipboard.writeText(codeMap[currentLang]);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  const handleResetCode = () => {
    if (!problem?.startCode) return;
    const initial = problem.startCode.find((s) => s.language === currentLang)?.initialCode || "";
    setCodeMap((prev) => ({ ...prev, [currentLang]: initial }));
  };

  // Execution: Run Code
  const handleRun = async () => {
    if (!currentLang || !codeMap[currentLang]) return;
    setTesting(true);
    setOutput(null);

    // Expand bottom panel and switch to testcases
    setIsBottomExpanded(true);
    setBottomTab("testcases");

    try {
      const { data } = await axiosClient.post(`/submit/run/${id}`, {
        language: currentLang,
        code: codeMap[currentLang],
      });
      const prevFreeRuns = dailyQuota.remainingFreeRuns;
      if (data.currentXp !== undefined) {
        syncXpGlobally(data.currentXp);
      }
      if (data.remainingFreeRuns !== undefined || data.remainingFreeSubmits !== undefined) {
        setDailyQuota((prev) => ({
          ...prev,
          remainingFreeRuns: data.remainingFreeRuns ?? prev.remainingFreeRuns,
          remainingFreeSubmits: data.remainingFreeSubmits ?? prev.remainingFreeSubmits,
        }));
        if (!unlockStatus.isAdmin && prevFreeRuns > 0 && data.remainingFreeRuns === 0) {
          showLimitToast(
            `Daily free run limit (${dailyQuota.freeRunsLimit}/day) reached. Further runs today cost ${dailyQuota.runXpCost} XP each.`
          );
        }
      }
      setOutput({ type: "run", result: data });
    } catch (e) {
      if (e.response?.status === 401) {
        window.location.href = "/login";
        return;
      }
      const errMsg = e.response?.data?.message || e.response?.data || e.message;
      if (e.response?.status === 402 || e.response?.status === 429) {
        showLimitToast(errMsg);
      }
      setOutput({ type: "error", message: errMsg });
    } finally {
      setTesting(false);
    }
  };

  // Execution: Submit Code
  const handleSubmit = async () => {
    if (!currentLang || !codeMap[currentLang]) return;
    setSubmitting(true);
    setOutput(null);

    // Expand bottom panel and switch to result tab
    setIsBottomExpanded(true);
    setBottomTab("result");

    try {
      const { data } = await axiosClient.post(`/submit/submit/${id}`, {
        language: currentLang,
        code: codeMap[currentLang],
      });
      const prevFreeSubmits = dailyQuota.remainingFreeSubmits;
      setOutput({ type: "submit", result: data });

      if (data.remainingFreeRuns !== undefined || data.remainingFreeSubmits !== undefined) {
        setDailyQuota((prev) => ({
          ...prev,
          remainingFreeRuns: data.remainingFreeRuns ?? prev.remainingFreeRuns,
          remainingFreeSubmits: data.remainingFreeSubmits ?? prev.remainingFreeSubmits,
        }));
        if (!unlockStatus.isAdmin && prevFreeSubmits > 0 && data.remainingFreeSubmits === 0) {
          showLimitToast(
            `Daily free submission limit (${dailyQuota.freeSubmitsLimit}/day) reached. Further submissions today cost ${dailyQuota.submitXpCost} XP each.`
          );
        }
      }

      if (data.currentXp !== undefined && !(data.earnedXp && data.earnedXp > 0)) {
        syncXpGlobally(data.currentXp);
      }

      // First-time solve award notification (defer top-bar XP update until card flies in)
      if (data.earnedXp && data.earnedXp > 0) {
        setXpAwardNotification({
          earned: data.earnedXp,
          total: data.currentXp,
        });
      }

      fetchSubmissions();
    } catch (e) {
      if (e.response?.status === 401) {
        window.location.href = "/login";
        return;
      }
      const errMsg = e.response?.data?.message || e.response?.data || e.message;
      if (e.response?.status === 402 || e.response?.status === 429) {
        showLimitToast(errMsg);
      }
      setOutput({ type: "error", message: errMsg });
    } finally {
      setSubmitting(false);
    }
  };

  // Inline AI Query Dispatch -> opens AI tab directly and streams response there
  const handleSendAiPrompt = (promptText) => {
    const q = (promptText || aiPrompt).trim();
    if (!q) return;
    setAiPrompt("");
    setPendingAiPrompt({ text: q, id: Date.now() });
    setActiveTab("AI");
  };

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (loading) return <ProblemLoading />;

  if (error || !problem) {
    return <ProblemError error={error} onBack={() => navigate("/practice")} />;
  }

  const visibleCases = problem.visibleTestCases || [];

  return (
    <div className={`h-screen overflow-hidden ${pageBg} ${pageText} flex flex-col font-sans select-none`}>
      <style>{PAGE_CSS}</style>

      <ProblemHeader user={user} xp={unlockStatus.currentXp || user?.xp || 0} />

      {limitToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-amber-500/30 bg-white dark:bg-[#222226] px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300 shadow-xl flex items-start justify-between gap-3">
          <span>{limitToast}</span>
          <button
            type="button"
            onClick={() => setLimitToast(null)}
            className="shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}

      {xpAwardNotification && (
        <XpToast
          notification={xpAwardNotification}
          onClose={() => {
            syncXpGlobally(xpAwardNotification.total);
            setXpAwardNotification(null);
          }}
        />
      )}

      <main
        ref={containerRef}
        className="pp-fade flex-1 flex flex-col lg:flex-row overflow-hidden p-2.5 gap-2 lg:gap-0 relative select-text"
      >
        <LeftPanel
          width={leftWidth}
          folded={leftFolded}
          onToggleFold={() => setLeftFolded((v) => !v)}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          problem={problem}
          problemId={id}
          cases={visibleCases}
          copiedKey={copiedKey}
          onCopy={copyToClipboard}
          unlockStatus={unlockStatus}
          onUnlock={handleFeatureUnlocked}
          onXpChange={syncXpGlobally}
          submissions={submissions}
          notes={notes}
          notesSaveState={notesSaveState}
          onNotesChange={handleNotesChange}
          pendingAiPrompt={pendingAiPrompt}
          onConsumeAiPrompt={() => setPendingAiPrompt(null)}
          aiDock={
            <AiHelperDock
              messages={inlineAiMessages}
              prompt={aiPrompt}
              onPromptChange={setAiPrompt}
              thinking={inlineAiThinking}
              onSend={handleSendAiPrompt}
              onClear={() => setInlineAiMessages([])}
            />
          }
        />

        {!leftFolded && <ResizeHandle onMouseDown={startResizing} />}

        <RightPanel
          langOptions={langOptions}
          currentLang={currentLang}
          onLangChange={setCurrentLang}
          codeCopied={codeCopied}
          onCopyCode={handleCopyCode}
          onResetCode={handleResetCode}
          onRun={handleRun}
          onSubmit={handleSubmit}
          testing={testing}
          submitting={submitting}
          code={codeMap[currentLang] || ""}
          onCodeChange={(val) => setCodeMap((prev) => ({ ...prev, [currentLang]: val }))}
          onEditorMount={handleEditorDidMount}
          monacoTheme={getMonacoThemeName(theme)}
          cursorPos={cursorPos}
          dailyQuota={dailyQuota}
          isAdmin={unlockStatus.isAdmin}
        >
          <BottomPanel
            expanded={isBottomExpanded}
            onToggleExpanded={() => setIsBottomExpanded(!isBottomExpanded)}
            tab={bottomTab}
            onSelectTab={(t) => {
              setBottomTab(t);
              setIsBottomExpanded(true);
            }}
            onCustomTest={() => {
              setIsCustomTestMode(!isCustomTestMode);
              setIsBottomExpanded(true);
            }}
            output={output}
            cases={visibleCases}
            selectedIdx={selectedTestCaseIdx}
            onSelectCase={setSelectedTestCaseIdx}
            copiedKey={copiedKey}
            onCopy={copyToClipboard}
          />
        </RightPanel>
      </main>
    </div>
  );
};

export default ProblemPage;