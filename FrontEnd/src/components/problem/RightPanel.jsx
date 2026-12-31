import Editor from "@monaco-editor/react";
import { card, muted } from "../../utils/ui";
import { EditorToolbar } from "./EditorToolbar";

export const RightPanel = ({
  langOptions,
  currentLang,
  onLangChange,
  codeCopied,
  onCopyCode,
  onResetCode,
  onRun,
  onSubmit,
  testing,
  submitting,
  code,
  onCodeChange,
  onEditorMount,
  monacoTheme,
  cursorPos,
  dailyQuota,
  isAdmin,
  children, // separated bottom card + horizontal beam
}) => (
  <div className="flex-1 min-w-0 w-full lg:w-auto h-full flex flex-col overflow-hidden">
    {/* Top Card: Toolbar + Editor + Blended Status */}
    <div className={`${card} flex-1 min-h-0 flex flex-col overflow-hidden`}>
      <EditorToolbar
        langOptions={langOptions}
        currentLang={currentLang}
        onLangChange={onLangChange}
        codeCopied={codeCopied}
        onCopy={onCopyCode}
        onReset={onResetCode}
        onRun={onRun}
        onSubmit={onSubmit}
        testing={testing}
        submitting={submitting}
        dailyQuota={dailyQuota}
        isAdmin={isAdmin}
      />

      <div className="flex-1 min-h-0 overflow-hidden relative bg-white dark:bg-[#1e1e1e]">
        <Editor
          height="100%"
          language={currentLang === "c" || currentLang === "cpp" ? "cpp" : currentLang}
          value={code}
          onMount={onEditorMount}
          onChange={onCodeChange}
          theme={monacoTheme}
          options={{
            fontFamily: "'Roboto Mono', 'Fira Code', monospace",
            fontLigatures: true,
            fontSize: 15,
            lineHeight: 23,
            minimap: { enabled: false },
            padding: { top: 14, bottom: 14 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
          }}
        />
      </div>

      <div className={`shrink-0 px-4 py-1.5 flex items-center justify-between bg-white dark:bg-[#1e1e1e] text-xs tabular-nums ${muted}`}>
        <div>
          Ln {cursorPos.line}, Col {cursorPos.col}
        </div>
        <span>{currentLang}</span>
      </div>
    </div>

    {/* Separated Horizontal Beam + Bottom Card */}
    {children}
  </div>
);
