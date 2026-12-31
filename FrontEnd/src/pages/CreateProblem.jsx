import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axiosClient from "../utils/axiosClient";
import { AdminPage, Notice } from "../components/admin/AdminKit";
import {
  BasicInfoSection,
  DescriptionSection,
  TestCasesSection,
  CodeSection,
  EditorialSection,
  AiGenButton,
} from "../components/admin/ProblemForm";
import { useAdminAiGenerate } from "../components/admin/useAdminAiGenerate";
import { btnPrimary, btnSecondary, focusRing } from "../utils/ui";

const DIFFICULTIES = ["easy", "medium", "hard"];
const LANGUAGES = ["javascript", "python", "java", "cpp"];

export default function CreateProblem() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dailyParam = searchParams.get("daily");
  const initialDailyDate = (() => {
    if (dailyParam !== "today" && dailyParam !== "tomorrow") return "";
    const d = new Date();
    if (dailyParam === "tomorrow") d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Description tab: 'write' | 'preview'
  const [descTab, setDescTab] = useState("write");

  // Code language tab: 'javascript' | 'python' | 'java' | 'cpp'
  const [activeLangTab, setActiveLangTab] = useState("cpp");

  // Dynamic tags from backend
  const [availableTags, setAvailableTags] = useState([]);
  const [customTagInput, setCustomTagInput] = useState("");

  const [formData, setFormData] = useState({
    problemNumber: "",
    title: "",
    description: "",
    difficulty: "easy",
    dailyChallengeDate: initialDailyDate,
    tags: ["array"],
    kind: "stdio",
    signature: {
      className: "Solution",
      functionName: "",
      paramsText: "nums:int[], target:int",
      returns: "int[]",
      mutates: "",
    },
    compare: { mode: "exact", epsilon: 1e-5, checkerCode: "" },
    videoUrl: "",
    videoDescription: "",
    editorialContent: "",
    editorialLinks: [],
    visibleTestCases: [{ input: "", output: "", explaination: "" }],
    hiddenTestCases: [{ input: "", output: "" }],
    startCode: LANGUAGES.map((lang) => ({ language: lang, initialCode: "" })),
    referenceCode: LANGUAGES.map((lang) => ({ language: lang, completeCode: "" })),
  });

  useEffect(() => {
    fetchTags();
  }, []);

  const fetchTags = async () => {
    try {
      const { data } = await axiosClient.get("/tags");
      if (Array.isArray(data)) {
        setAvailableTags(data);
      }
    } catch (err) {
      console.warn("Failed to fetch dynamic tags:", err.message);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  // Tag Operations
  const toggleTag = (tagName) => {
    const normalized = tagName.trim().toLowerCase();
    setFormData((prev) => {
      const exists = prev.tags.includes(normalized);
      if (exists) {
        return { ...prev, tags: prev.tags.filter((t) => t !== normalized) };
      }
      if (prev.tags.length >= 5) {
        setError("A problem can have at most 5 tags.");
        return prev;
      }
      return { ...prev, tags: [...prev.tags, normalized] };
    });
  };

  const handleAddCustomTag = (e) => {
    e.preventDefault();
    const tag = customTagInput.trim().toLowerCase().replace(/\s+/g, "-");
    if (!tag) return;
    if (formData.tags.includes(tag)) {
      setCustomTagInput("");
      return;
    }
    if (formData.tags.length >= 5) {
      setError("A problem can have at most 5 tags.");
      return;
    }
    setFormData((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
    setCustomTagInput("");
  };

  // Test Cases Operations
  const handleTestCaseChange = (index, field, value, type) => {
    const newTestCases = [...formData[type]];
    newTestCases[index][field] = value;
    setFormData((prev) => ({ ...prev, [type]: newTestCases }));
  };

  const addTestCase = (type) => {
    const newCase =
      type === "visibleTestCases"
        ? { input: "", output: "", explaination: "" }
        : { input: "", output: "" };
    setFormData((prev) => ({ ...prev, [type]: [...prev[type], newCase] }));
  };

  const removeTestCase = (index, type) => {
    if (formData[type].length > 1) {
      const newCases = formData[type].filter((_, i) => i !== index);
      setFormData((prev) => ({ ...prev, [type]: newCases }));
    }
  };

  // Code Operations
  const handleCodeChange = (lang, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].map((item) =>
        item.language === lang ? { ...item, [field === "startCode" ? "initialCode" : "completeCode"]: value } : item
      ),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.tags.length === 0) {
      setError("Please select at least 1 tag for this problem.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      let payload = {
        ...formData,
        startCode: formData.startCode.filter((sc) => sc.initialCode.trim() !== ""),
        referenceCode: formData.referenceCode.filter((rc) => rc.completeCode.trim() !== ""),
      };

      if (formData.kind === "function") {
        const parsedParams = formData.signature.paramsText
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p) => {
            const [name, type] = p.split(":").map((s) => s.trim());
            return { name, type };
          });

        const parseJsonField = (val) => {
          if (typeof val !== "string") return val;
          const t = val.trim();
          if (!t) return "";
          return JSON.parse(t);
        };

        payload.signature = {
          className: formData.signature.className || "Solution",
          functionName: formData.signature.functionName.trim(),
          params: parsedParams,
          returns: formData.signature.returns.trim(),
          mutates: formData.signature.mutates?.trim() || null,
        };
        payload.visibleTestCases = formData.visibleTestCases.map((tc) => ({
          ...tc,
          input: parseJsonField(tc.input),
          output: tc.output?.trim() ? parseJsonField(tc.output) : "",
        }));
        payload.hiddenTestCases = formData.hiddenTestCases.map((tc) => ({
          ...tc,
          input: parseJsonField(tc.input),
          output: tc.output?.trim() ? parseJsonField(tc.output) : "",
        }));
      }

      await axiosClient.post("/problem/create", payload);
      setSuccess("Problem created successfully and reference solutions verified!");
      setTimeout(() => navigate("/admin"), 1800);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data || "Failed to create problem");
    } finally {
      setLoading(false);
    }
  };

  const currentStartCode =
    formData.startCode.find((sc) => sc.language === activeLangTab)?.initialCode || "";
  const currentReferenceCode =
    formData.referenceCode.find((rc) => rc.language === activeLangTab)?.completeCode || "";

  const { aiGenerating, handleAiGenerate } = useAdminAiGenerate({
    formData,
    setFormData,
    activeLangTab,
    setError,
    setSuccess,
  });

  return (
    <AdminPage
      title="Create problem"
      subtitle="Define the statement, test cases and verified reference solutions."
      onBack={() => navigate("/admin")}
      maxWidth="max-w-5xl"
      actions={
        <div className="flex items-center gap-2">
          <AiGenButton
            label="Auto-fill all with Gemini"
            loading={aiGenerating === "all"}
            onClick={() => handleAiGenerate("all")}
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className={`${btnPrimary} cursor-pointer disabled:opacity-60 disabled:pointer-events-none ${focusRing}`}
          >
            {loading ? "Verifying & saving..." : "Publish problem"}
          </button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <Notice tone="error" title="Creation / verification failed">
            {error}
          </Notice>
        )}

        {success && <Notice tone="success">{success}</Notice>}

        <BasicInfoSection
          formData={formData}
          onChange={handleChange}
          difficulties={DIFFICULTIES}
          availableTags={availableTags}
          onToggleTag={toggleTag}
          customTagInput={customTagInput}
          onCustomTagChange={setCustomTagInput}
          onAddCustomTag={handleAddCustomTag}
        />

        <DescriptionSection
          value={formData.description}
          onChange={handleChange}
          tab={descTab}
          onTabChange={setDescTab}
          onAiGenerate={handleAiGenerate}
          aiGenerating={aiGenerating}
        />

        {/* Problem Kind & Function Signature */}
        <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#1a1a1e] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Judge Mode
            </h3>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 p-0.5 text-xs font-medium">
              {["stdio", "function"].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFormData((p) => ({ ...p, kind: k }))}
                  className={`px-3 py-1 rounded-md capitalize cursor-pointer ${
                    formData.kind === k
                      ? "bg-emerald-600 text-white"
                      : "text-slate-600 dark:text-zinc-400"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          {formData.kind === "function" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input
                type="text"
                placeholder="functionName (e.g. twoSum)"
                value={formData.signature.functionName}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, signature: { ...p.signature, functionName: e.target.value } }))
                }
                className="h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent px-3 font-mono"
              />
              <input
                type="text"
                placeholder="params (e.g. nums:int[], target:int)"
                value={formData.signature.paramsText}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, signature: { ...p.signature, paramsText: e.target.value } }))
                }
                className="h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent px-3 font-mono"
              />
              <input
                type="text"
                placeholder="returns (e.g. int[], void, ListNode, TreeNode)"
                value={formData.signature.returns}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, signature: { ...p.signature, returns: e.target.value } }))
                }
                className="h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent px-3 font-mono"
              />
              <select
                value={formData.compare.mode}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, compare: { ...p.compare, mode: e.target.value } }))
                }
                aria-label="Comparison mode"
              >
                <option value="exact">Compare: exact</option>
                <option value="unordered">Compare: unordered</option>
                <option value="float">Compare: float</option>
                <option value="checker">Compare: checker</option>
              </select>
              {formData.compare.mode === "checker" && (
                <textarea
                  rows={2}
                  placeholder="(input, expected, actual) => boolean"
                  value={formData.compare.checkerCode}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, compare: { ...p.compare, checkerCode: e.target.value } }))
                  }
                  className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent p-2.5 font-mono text-xs"
                />
              )}
            </div>
          )}
        </section>

        <TestCasesSection
          formData={formData}
          onChange={handleTestCaseChange}
          onAdd={addTestCase}
          onRemove={removeTestCase}
          showExplanation
          onAiGenerate={handleAiGenerate}
          aiGenerating={aiGenerating}
        />

        <CodeSection
          languages={LANGUAGES}
          activeLang={activeLangTab}
          onLangChange={setActiveLangTab}
          startCode={currentStartCode}
          referenceCode={currentReferenceCode}
          onCodeChange={handleCodeChange}
          onAiGenerate={handleAiGenerate}
          aiGenerating={aiGenerating}
        />

        <EditorialSection
          formData={formData}
          onChange={handleChange}
          onLinksChange={(links) => setFormData((p) => ({ ...p, editorialLinks: links }))}
          onAiGenerate={handleAiGenerate}
          aiGenerating={aiGenerating}
        />

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate("/admin")}
            className={`${btnSecondary} cursor-pointer ${focusRing}`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`${btnPrimary} cursor-pointer disabled:opacity-60 disabled:pointer-events-none ${focusRing}`}
          >
            {loading ? "Verifying solutions & publishing..." : "Publish problem"}
          </button>
        </div>
      </form>
    </AdminPage>
  );
}