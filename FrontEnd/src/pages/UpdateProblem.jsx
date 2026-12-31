import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axiosClient from "../utils/axiosClient";
import { Search, ChevronRight, Code2 } from "lucide-react";
import { AdminPage, Notice, DifficultyLabel, rowHover } from "../components/admin/AdminKit.jsx";
import {
  BasicInfoSection,
  DescriptionSection,
  TestCasesSection,
  CodeSection,
  EditorialSection,
  AiGenButton,
} from "../components/admin/ProblemForm.jsx";
import { useAdminAiGenerate } from "../components/admin/useAdminAiGenerate.js";
import { card, divider, rowDivide, muted, sectionTitle, field, focusRing, btnPrimary, btnSecondary } from "../utils/ui";

const DIFFICULTIES = ["easy", "medium", "hard"];
const LANGUAGES = ["javascript", "python", "java", "cpp"];

export default function UpdateProblem() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectId = searchParams.get("id");

  const [loading, setLoading] = useState(false);
  const [fetchingProblems, setFetchingProblems] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [problems, setProblems] = useState([]);
  const [searchProblem, setSearchProblem] = useState("");
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [formData, setFormData] = useState(null);

  // Dynamic tags from backend
  const [availableTags, setAvailableTags] = useState([]);
  const [customTagInput, setCustomTagInput] = useState("");

  // Description tab: 'write' | 'preview'
  const [descTab, setDescTab] = useState("write");

  // Code language tab: 'javascript' | 'python' | 'java' | 'cpp'
  const [activeLangTab, setActiveLangTab] = useState("cpp");

  useEffect(() => {
    fetchProblemsAndTags();
  }, []);

  // Bug fix: pre-select the problem passed from the admin panel (/admin/update?id=...)
  useEffect(() => {
    if (preselectId) {
      selectProblem(preselectId);
    }
  }, [preselectId]);

  const fetchProblemsAndTags = async () => {
    setFetchingProblems(true);
    try {
      const [probRes, tagsRes] = await Promise.all([
        axiosClient.get("/problem"),
        axiosClient.get("/tags")
      ]);
      setProblems(Array.isArray(probRes.data) ? probRes.data : []);
      if (Array.isArray(tagsRes.data)) {
        setAvailableTags(tagsRes.data);
      }
    } catch (err) {
      setError("Failed to fetch problems or tags list");
    } finally {
      setFetchingProblems(false);
    }
  };

  const selectProblem = async (problemId) => {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const { data } = await axiosClient.get(`/problem/${problemId}`);
      setSelectedProblem(data);

      const startCodeData = LANGUAGES.map((lang) => {
        const existing = data.startCode?.find((sc) => sc.language === lang);
        return { language: lang, initialCode: existing?.initialCode || "" };
      });

      const referenceCodeData = LANGUAGES.map((lang) => {
        const existing = data.referenceCode?.find((rc) => rc.language === lang);
        return { language: lang, completeCode: existing?.completeCode || "" };
      });

      const parsedTags = Array.isArray(data.tags)
        ? data.tags
        : typeof data.tags === "string"
        ? data.tags.split(",").map((t) => t.trim()).filter(Boolean)
        : ["array"];

      const formatCase = (tc, withExp) => ({
        input: typeof tc?.input === "string" ? tc.input : JSON.stringify(tc?.input ?? ""),
        output: typeof tc?.output === "string" ? tc.output : JSON.stringify(tc?.output ?? ""),
        ...(withExp ? { explaination: tc?.explaination || "" } : {}),
      });

      setFormData({
        problemNumber: data.problemNumber ?? "",
        kind: data.kind || "stdio",
        signature: data.signature || null,
        compare: data.compare || null,
        title: data.title || "",
        description: data.description || "",
        difficulty: data.difficulty || "easy",
        dailyChallengeDate: data.dailyChallengeDate || "",
        tags: parsedTags,
        videoUrl: data.videoUrl || "",
        videoDescription: data.videoDescription || "",
        editorialContent: data.editorialContent || "",
        editorialLinks: Array.isArray(data.editorialLinks) ? data.editorialLinks : [],
        visibleTestCases:
          data.visibleTestCases?.length > 0
            ? data.visibleTestCases.map((tc) => formatCase(tc, true))
            : [{ input: "", output: "", explaination: "" }],
        hiddenTestCases:
          data.hiddenTestCases?.length > 0
            ? data.hiddenTestCases.map((tc) => formatCase(tc, false))
            : [{ input: "", output: "" }],
        startCode: startCodeData,
        referenceCode: referenceCodeData,
      });
    } catch (err) {
      setError("Failed to fetch problem details");
    } finally {
      setLoading(false);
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
        item.language === lang
          ? { ...item, [field === "startCode" ? "initialCode" : "completeCode"]: value }
          : item
      ),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProblem) return;
    if (formData.tags.length === 0) {
      setError("Please select at least 1 tag for this problem.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const isFn = formData.kind === "function";
      const parseVal = (val) => {
        if (!isFn || typeof val !== "string") return val;
        const trimmed = val.trim();
        if (!trimmed) return val;
        try {
          return JSON.parse(trimmed);
        } catch {
          return val;
        }
      };

      const payload = {
        ...formData,
        visibleTestCases: formData.visibleTestCases.map((tc) => ({
          ...tc,
          input: parseVal(tc.input),
          output: parseVal(tc.output),
        })),
        hiddenTestCases: formData.hiddenTestCases.map((tc) => ({
          ...tc,
          input: parseVal(tc.input),
          output: parseVal(tc.output),
        })),
        startCode: formData.startCode.filter((sc) => sc.initialCode.trim() !== ""),
        referenceCode: formData.referenceCode.filter((rc) => rc.completeCode.trim() !== ""),
      };

      const { data: resData } = await axiosClient.put(`/problem/update/${selectedProblem._id}`, payload);
      setSuccess(
        resData?.skippedJudge
          ? "Problem updated successfully!"
          : "Problem updated successfully and reference solutions re-verified!"
      );
      setTimeout(() => navigate("/admin"), 1800);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data || "Failed to update problem");
    } finally {
      setLoading(false);
    }
  };

  const filteredProblems = problems.filter((p) =>
    p.title.toLowerCase().includes(searchProblem.toLowerCase())
  );

  const { aiGenerating, handleAiGenerate } = useAdminAiGenerate({
    formData: formData || {},
    setFormData,
    activeLangTab,
    setError,
    setSuccess,
  });

  const currentStartCode =
    formData?.startCode.find((sc) => sc.language === activeLangTab)?.initialCode || "";
  const currentReferenceCode =
    formData?.referenceCode.find((rc) => rc.language === activeLangTab)?.completeCode || "";

  return (
    <AdminPage
      title="Update problem"
      subtitle="Select a problem to edit its details, tags, test cases and solutions."
      onBack={() => navigate("/admin")}
      maxWidth="max-w-6xl"
      actions={
        formData && (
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
              {loading ? "Re-verifying & saving..." : "Save changes"}
            </button>
          </div>
        )
      }
    >
      {error && (
        <Notice tone="error" title="Error">
          {error}
        </Notice>
      )}

      {success && <Notice tone="success">{success}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: problem selector */}
        <aside className={`${card} overflow-hidden lg:col-span-4`}>
          <div className="space-y-4 px-5 pt-5 pb-4">
            <div className="flex items-center gap-2">
              <h3 className={sectionTitle}>Select problem</h3>
              <span className={`text-sm tabular-nums ${muted}`}>{problems.length}</span>
            </div>

            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
              />
              <input
                type="text"
                placeholder="Search by title..."
                value={searchProblem}
                onChange={(e) => setSearchProblem(e.target.value)}
                className={`h-9 w-full rounded-lg pl-9 pr-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`}
              />
            </div>
          </div>

          <div className={`max-h-[600px] overflow-y-auto border-t divide-y ${divider} ${rowDivide}`}>
            {fetchingProblems ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-2 px-5 py-3">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-white/[0.06]" />
                  <div className="h-3 w-1/4 animate-pulse rounded bg-slate-100 dark:bg-white/[0.06]" />
                </div>
              ))
            ) : filteredProblems.length === 0 ? (
              <div className={`px-5 py-10 text-center text-sm ${muted}`}>No problems found</div>
            ) : (
              filteredProblems.map((prob) => {
                const isSelected = selectedProblem?._id === prob._id;
                return (
                  <button
                    key={prob._id}
                    type="button"
                    onClick={() => selectProblem(prob._id)}
                    className={`flex w-full items-center justify-between gap-3 border-l-2 px-5 py-3 text-left transition-colors cursor-pointer ${focusRing} ${
                      isSelected ? "border-emerald-500 bg-emerald-500/[0.06]" : `border-transparent ${rowHover}`
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate text-base font-medium ${
                          isSelected
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-slate-900 dark:text-zinc-100"
                        }`}
                      >
                        {prob.title}
                      </p>
                      <div className="mt-1">
                        <DifficultyLabel difficulty={prob.difficulty} />
                      </div>
                    </div>
                    <ChevronRight size={16} className={`shrink-0 ${muted}`} />
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right: editor form */}
        <div className="lg:col-span-8">
          {!formData ? (
            loading ? (
              <div className={`${card} space-y-4 p-6`}>
                <div className="h-5 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-white/[0.06]" />
                <div className="h-10 w-full animate-pulse rounded bg-slate-100 dark:bg-white/[0.06]" />
                <div className="h-32 w-full animate-pulse rounded bg-slate-100 dark:bg-white/[0.06]" />
              </div>
            ) : (
              <div className={`${card} space-y-2 p-12 text-center`}>
                <Code2 size={36} className="mx-auto mb-2 text-slate-400 dark:text-zinc-500" />
                <p className="text-base font-semibold text-slate-900 dark:text-zinc-100">No problem selected</p>
                <p className={`text-sm ${muted}`}>
                  Choose a problem from the list to edit its details, tags, test cases, and solutions.
                </p>
              </div>
            )
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <BasicInfoSection
                formData={formData}
                onChange={handleChange}
                difficulties={DIFFICULTIES}
                availableTags={availableTags}
                onToggleTag={toggleTag}
                customTagInput={customTagInput}
                onCustomTagChange={setCustomTagInput}
              />

              <DescriptionSection
                value={formData.description}
                onChange={handleChange}
                tab={descTab}
                onTabChange={setDescTab}
                onAiGenerate={handleAiGenerate}
                aiGenerating={aiGenerating}
              />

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
                  {loading ? "Re-verifying & saving..." : "Save changes"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </AdminPage>
  );
}