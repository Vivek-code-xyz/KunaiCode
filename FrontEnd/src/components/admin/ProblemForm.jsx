import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Plus, Trash2, X, Eye, Edit2, Sparkles, Loader2 } from "lucide-react";
import { mdComponents, mdCompactComponents } from "../markdownStyles.jsx";
import { card, divider, rowDivide, muted, sectionTitle, field, focusRing, btnSoft } from "../../utils/ui.js";
import { labelCls, btnDangerSoft } from "./AdminKit.jsx";

const inputCls = `h-10 w-full rounded-lg px-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`;
const areaCls = `w-full rounded-lg p-3 text-sm leading-relaxed text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`;
const optionCls = "bg-white dark:bg-[#1f1f23]";

const langLabel = (l) => (l === "cpp" ? "C++" : l.charAt(0).toUpperCase() + l.slice(1));

export const AiGenButton = ({ label = "Generate with Gemini", loading = false, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={loading}
    className={`${btnSoft} inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60 disabled:pointer-events-none ${focusRing}`}
  >
    {loading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
    <span>{loading ? "Generating..." : label}</span>
  </button>
);

export const FormSection = ({ title, subtitle, action, children }) => (
  <section className={`${card} space-y-5 p-6`}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className={sectionTitle}>{title}</h2>
        {subtitle && <p className={`mt-0.5 text-sm ${muted}`}>{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export const UnderlineTabs = ({ tabs, value, onChange }) => (
  <div className={`ap-noscroll flex items-center gap-1 overflow-x-auto border-b ${divider}`}>
    {tabs.map(({ id, label, icon: Icon }) => (
      <button
        key={id}
        type="button"
        onClick={() => onChange(id)}
        className={`inline-flex shrink-0 items-center gap-1.5 -mb-px border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${focusRing} ${
          value === id
            ? "border-emerald-500 text-emerald-700 dark:text-emerald-400"
            : `border-transparent ${muted} hover:text-slate-900 dark:hover:text-zinc-100`
        }`}
      >
        {Icon && <Icon size={14} />}
        {label}
      </button>
    ))}
  </div>
);

/* 1. Basic information */
export const BasicInfoSection = ({
  formData,
  onChange,
  difficulties,
  availableTags,
  onToggleTag,
  customTagInput,
  onCustomTagChange,
  onAddCustomTag, // optional: omit to hide the custom tag input
}) => (
  <FormSection title="1. Basic information">
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_180px]">
      <div>
        <label className={labelCls}>Problem title</label>
        <input
          type="text"
          name="title"
          required
          placeholder="e.g. Merge K Sorted Lists"
          value={formData.title}
          onChange={onChange}
          className={`${inputCls} font-medium`}
        />
      </div>

      <div>
        <label className={labelCls}>Problem ID (#)</label>
        <input
          type="number"
          name="problemNumber"
          min={1}
          step={1}
          placeholder="Auto (e.g. 1)"
          value={formData.problemNumber ?? ""}
          onChange={onChange}
          className={`${inputCls} font-mono tabular-nums`}
        />
      </div>
    </div>

    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <label className={labelCls}>Difficulty level</label>
        <select
          name="difficulty"
          value={formData.difficulty}
          onChange={onChange}
          className="w-full capitalize"
        >
          {difficulties.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelCls}>
          Selected tags <span className="tabular-nums">({formData.tags.length}/5)</span>
        </label>
        <div className={`flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg p-1.5 ${field}`}>
          {formData.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2.5 py-1 text-sm font-medium text-emerald-700 dark:text-emerald-400"
            >
              {tag}
              <button
                type="button"
                onClick={() => onToggleTag(tag)}
                className="rounded hover:opacity-70"
                aria-label={`Remove ${tag}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}
          {formData.tags.length === 0 && (
            <span className={`px-1.5 text-sm ${muted}`}>Select tags below (1-5 tags)</span>
          )}
        </div>
      </div>
    </div>

    <div className="space-y-2">
      <label className={labelCls}>
        Available tags <span className={`font-normal ${muted}`}>(click to toggle)</span>
      </label>
      <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
        {availableTags.map((t) => {
          const isSelected = formData.tags.includes(t.name);
          return (
            <button
              key={t._id}
              type="button"
              onClick={() => onToggleTag(t.name)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition-colors cursor-pointer ${focusRing} ${
                isSelected
                  ? "bg-emerald-500/10 text-emerald-700 ring-emerald-500/30 dark:text-emerald-400"
                  : "text-slate-600 ring-slate-200 hover:bg-slate-50 dark:text-zinc-300 dark:ring-white/[0.1] dark:hover:bg-white/[0.05]"
              }`}
            >
              {t.name}
            </button>
          );
        })}
      </div>

      {onAddCustomTag && (
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            placeholder="Add custom tag..."
            value={customTagInput}
            onChange={(e) => onCustomTagChange(e.target.value)}
            className={`h-9 w-56 rounded-lg px-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`}
          />
          <button
            type="button"
            onClick={onAddCustomTag}
            className={`${btnSoft} inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${focusRing}`}
          >
            <Plus size={14} /> Add
          </button>
        </div>
      )}
    </div>

    <div>
      <label className={labelCls}>Daily Challenge schedule</label>
      {(() => {
        const keyFor = (offset) => {
          const d = new Date();
          d.setDate(d.getDate() + offset);
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        };
        const today = keyFor(0);
        const tomorrow = keyFor(1);
        return (
          <select
            name="dailyChallengeDate"
            value={formData.dailyChallengeDate || ""}
            onChange={onChange}
            className="w-full sm:w-72"
          >
            <option value="">Not scheduled</option>
            <option value={today}>Today (Current day — {today})</option>
            <option value={tomorrow}>Tomorrow (Next day — {tomorrow})</option>
          </select>
        );
      })()}
    </div>
  </FormSection>
);

/* 2. Description (markdown write / preview) */
export const DescriptionSection = ({ value, onChange, tab, onTabChange, onAiGenerate, aiGenerating }) => (
  <FormSection
    title="2. Problem description & constraints"
    subtitle="Supports Markdown, including tables."
    action={
      onAiGenerate && (
        <AiGenButton
          label="Generate description"
          loading={aiGenerating === "description"}
          onClick={() => onAiGenerate("description")}
        />
      )
    }
  >
    <div className="space-y-4">
      <UnderlineTabs
        value={tab}
        onChange={onTabChange}
        tabs={[
          { id: "write", label: "Write markdown", icon: Edit2 },
          { id: "preview", label: "Live preview", icon: Eye },
        ]}
      />

      {tab === "write" ? (
        <textarea
          name="description"
          required
          rows={10}
          placeholder="Write full problem description in Markdown with examples, input/output formats, and constraints..."
          value={value}
          onChange={onChange}
          className={`${areaCls} font-mono`}
        />
      ) : (
        <div className={`min-h-[200px] max-h-[400px] overflow-y-auto rounded-lg p-5 ${field}`}>
          {value ? (
            <div className="space-y-3">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                {value}
              </ReactMarkdown>
            </div>
          ) : (
            <p className={`text-sm italic ${muted}`}>No description to preview yet.</p>
          )}
        </div>
      )}
    </div>
  </FormSection>
);

/* 3. Test cases (visible + hidden) */
const ExplanationMarkdownField = ({ value, onChange }) => {
  const [preview, setPreview] = useState(false);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className={`text-sm ${muted}`}>Explanation (Markdown)</label>
        <button
          type="button"
          onClick={() => setPreview((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${muted} hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer ${focusRing}`}
        >
          {preview ? <Edit2 size={12} /> : <Eye size={12} />}
          <span>{preview ? "Edit" : "Preview"}</span>
        </button>
      </div>
      {preview ? (
        <div className={`min-h-[60px] rounded-lg p-3 text-sm text-slate-700 dark:text-zinc-300 space-y-1.5 ${field}`}>
          {value ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdCompactComponents}>
              {value}
            </ReactMarkdown>
          ) : (
            <span className={`italic ${muted}`}>No explanation to preview.</span>
          )}
        </div>
      ) : (
        <textarea
          rows={2}
          value={value || ""}
          onChange={onChange}
          placeholder="Explanation for user (supports **Markdown**, `inline code`, etc.)..."
          className={`${areaCls} font-mono`}
        />
      )}
    </div>
  );
};

const CaseList = ({ type, items, heading, hint, addLabel, rowLabel, withExplanation, onChange, onAdd, onRemove, inputLabel, outputLabel, inputPlaceholder, outputPlaceholder }) => (
  <div className="space-y-2">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">{heading}</h3>
        <p className={`text-sm ${muted}`}>{hint}</p>
      </div>
      <button
        type="button"
        onClick={() => onAdd(type)}
        className={`${btnSoft} inline-flex shrink-0 items-center gap-1 px-3 py-1.5 text-sm font-medium cursor-pointer transition-colors ${focusRing}`}
      >
        <Plus size={14} /> {addLabel}
      </button>
    </div>

    <div className={`divide-y ${rowDivide}`}>
      {items.map((tc, idx) => (
        <div key={idx} className="space-y-3 py-5">
          <div className="flex items-center justify-between">
            <span className={`text-sm font-medium tabular-nums ${muted}`}>
              {rowLabel} #{idx + 1}
            </span>
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => onRemove(idx, type)}
                className={`${btnDangerSoft} cursor-pointer ${focusRing}`}
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className={`mb-1 block text-sm ${muted}`}>{inputLabel}</label>
              <textarea
                rows={2}
                required
                value={typeof tc.input === "string" ? tc.input : JSON.stringify(tc.input ?? "")}
                onChange={(e) => onChange(idx, "input", e.target.value, type)}
                placeholder={inputPlaceholder}
                className={`${areaCls} font-mono`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-sm ${muted}`}>{outputLabel || "Expected output (stdout)"}</label>
              <textarea
                rows={2}
                required
                value={typeof tc.output === "string" ? tc.output : JSON.stringify(tc.output ?? "")}
                onChange={(e) => onChange(idx, "output", e.target.value, type)}
                placeholder={outputPlaceholder}
                className={`${areaCls} font-mono`}
              />
            </div>
          </div>

          {withExplanation && (
            <ExplanationMarkdownField
              value={tc.explaination}
              onChange={(e) => onChange(idx, "explaination", e.target.value, type)}
            />
          )}
        </div>
      ))}
    </div>
  </div>
);

export const TestCasesSection = ({ formData, onChange, onAdd, onRemove, showExplanation, onAiGenerate, aiGenerating }) => (
  <FormSection
    title="3. Test cases configuration"
    action={
      onAiGenerate && (
        <AiGenButton
          label="Generate test cases"
          loading={aiGenerating === "testCases"}
          onClick={() => onAiGenerate("testCases")}
        />
      )
    }
  >
    <CaseList
      type="visibleTestCases"
      items={formData.visibleTestCases}
      heading={`Visible test cases (${formData.visibleTestCases.length})`}
      hint="Shown in examples and used by Run code."
      addLabel="Add visible case"
      rowLabel="Test"
      withExplanation={showExplanation}
      onChange={onChange}
      onAdd={onAdd}
      onRemove={onRemove}
      inputLabel={formData.kind === "function" ? "Input (JSON)" : "Input (stdin, supports \\n)"}
      outputLabel={formData.kind === "function" ? "Expected output (JSON)" : "Expected output (stdout)"}
      inputPlaceholder={formData.kind === "function" ? 'e.g. {"nums":[2,7,11,15],"target":9}' : "e.g. 4\\n2 7 11 15\\n9"}
      outputPlaceholder={formData.kind === "function" ? "e.g. [0,1]" : "e.g. 0 1"}
    />

    <div className={`border-t pt-5 ${divider}`}>
      <CaseList
        type="hiddenTestCases"
        items={formData.hiddenTestCases}
        heading={`Hidden test cases (${formData.hiddenTestCases.length})`}
        hint="Used for batch submission scoring."
        addLabel="Add hidden case"
        rowLabel="Hidden test"
        withExplanation={false}
        onChange={onChange}
        onAdd={onAdd}
        onRemove={onRemove}
        inputLabel="Input (stdin)"
        inputPlaceholder="Hidden test stdin"
        outputPlaceholder="Expected stdout"
      />
    </div>
  </FormSection>
);

/* 4. Starter + reference code per language */
export const CodeSection = ({
  languages,
  activeLang,
  onLangChange,
  startCode,
  referenceCode,
  onCodeChange,
  onAiGenerate,
  aiGenerating,
}) => (
  <FormSection
    title="4. Starter code & verified reference solutions"
    subtitle="Reference code is executed against all visible and hidden test cases upon saving."
  >
    <div className="space-y-5">
      <UnderlineTabs
        value={activeLang}
        onChange={onLangChange}
        tabs={languages.map((l) => ({ id: l, label: langLabel(l) }))}
      />

      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className={`${labelCls} !mb-0`}>Starter template ({langLabel(activeLang)})</label>
          {onAiGenerate && (
            <AiGenButton
              label={`Generate ${langLabel(activeLang)} starter`}
              loading={aiGenerating === "startCode"}
              onClick={() => onAiGenerate("startCode", activeLang)}
            />
          )}
        </div>
        <textarea
          rows={6}
          value={startCode}
          onChange={(e) => onCodeChange(activeLang, "startCode", e.target.value)}
          placeholder={`// Starter code shown to user for ${activeLang}`}
          className={`${areaCls} font-mono`}
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className={`${labelCls} !mb-0`}>
            Complete reference solution ({langLabel(activeLang)}). Must pass all tests.
          </label>
          {onAiGenerate && (
            <AiGenButton
              label={`Generate ${langLabel(activeLang)} reference`}
              loading={aiGenerating === "referenceCode"}
              onClick={() => onAiGenerate("referenceCode", activeLang)}
            />
          )}
        </div>
        <textarea
          rows={10}
          value={referenceCode}
          onChange={(e) => onCodeChange(activeLang, "referenceCode", e.target.value)}
          placeholder={`// Complete working solution for ${activeLang}`}
          className={`${areaCls} font-mono`}
        />
      </div>
    </div>
  </FormSection>
);


/* 5. Editorial (full explanation, YouTube video, external docs/Medium links) */
export const EditorialSection = ({ formData, onChange, onLinksChange, onAiGenerate, aiGenerating }) => {
  const links = Array.isArray(formData.editorialLinks) ? formData.editorialLinks : [];

  const updateLink = (idx, key, val) => {
    const next = links.map((l, i) => (i === idx ? { ...l, [key]: val } : l));
    onLinksChange(next);
  };

  const addLink = () => onLinksChange([...links, { title: "", url: "" }]);
  const removeLink = (idx) => onLinksChange(links.filter((_, i) => i !== idx));

  return (
    <FormSection
      title="5. Editorial & external resources"
      subtitle="Unlocked by users with XP. Add full explanation, YouTube walkthrough, and Medium/doc links."
      action={
        onAiGenerate && (
          <AiGenButton
            label="Generate editorial"
            loading={aiGenerating === "editorial"}
            onClick={() => onAiGenerate("editorial")}
          />
        )
      }
    >
      <div className="space-y-4">
        <div>
          <label className={labelCls}>Full editorial explanation (Markdown)</label>
          <textarea
            rows={8}
            name="editorialContent"
            value={formData.editorialContent || ""}
            onChange={onChange}
            placeholder={"### Intuition\nExplain the approach, edge cases, and time/space complexity..."}
            className={`${areaCls} font-mono`}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>YouTube video URL</label>
            <input
              type="url"
              name="videoUrl"
              value={formData.videoUrl || ""}
              onChange={onChange}
              placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Short video summary (optional)</label>
            <input
              type="text"
              name="videoDescription"
              value={formData.videoDescription || ""}
              onChange={onChange}
              placeholder="Step-by-step walkthrough & complexity breakdown"
              className={inputCls}
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className={labelCls}>External links (Medium, docs, articles)</label>
            <button
              type="button"
              onClick={addLink}
              className={`${btnSoft} inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium cursor-pointer ${focusRing}`}
            >
              <Plus size={13} /> Add link
            </button>
          </div>

          {links.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2 items-center">
              <input
                type="text"
                placeholder="Title (e.g. Medium walkthrough)"
                value={item.title || ""}
                onChange={(e) => updateLink(idx, "title", e.target.value)}
                className={inputCls}
              />
              <input
                type="url"
                placeholder="https://medium.com/..."
                value={item.url || ""}
                onChange={(e) => updateLink(idx, "url", e.target.value)}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => removeLink(idx)}
                className={`${btnDangerSoft} h-10 px-2.5 rounded-lg inline-flex items-center justify-center cursor-pointer ${focusRing}`}
                title="Remove link"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </FormSection>
  );
};
