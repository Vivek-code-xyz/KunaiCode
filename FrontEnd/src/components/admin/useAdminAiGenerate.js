import { useState } from "react";
import axiosClient from "../../utils/axiosClient";

export function useAdminAiGenerate({ formData, setFormData, activeLangTab, setError, setSuccess }) {
  const [aiGenerating, setAiGenerating] = useState(null);

  const handleAiGenerate = async (target, langOverride) => {
    const language = langOverride || activeLangTab || "python";
    setAiGenerating(target);
    setError("");
    setSuccess("");

    try {
      const { data } = await axiosClient.post("/ai/admin/generate", {
        target,
        language,
        formData,
      });
      const g = data?.generated || {};

      setFormData((prev) => {
        if (target === "all") {
          return {
            ...prev,
            title: g.title || prev.title,
            difficulty: ["easy", "medium", "hard"].includes(g.difficulty) ? g.difficulty : prev.difficulty,
            tags: Array.isArray(g.tags) && g.tags.length ? g.tags.slice(0, 5) : prev.tags,
            description: g.description || prev.description,
            signature: g.signature ? { ...prev.signature, ...g.signature } : prev.signature,
            visibleTestCases:
              Array.isArray(g.visibleTestCases) && g.visibleTestCases.length
                ? g.visibleTestCases.map((tc) => ({
                    input: typeof tc.input === "string" ? tc.input : JSON.stringify(tc.input ?? ""),
                    output: typeof tc.output === "string" ? tc.output : JSON.stringify(tc.output ?? ""),
                    explaination: tc.explaination || "",
                  }))
                : prev.visibleTestCases,
            hiddenTestCases:
              Array.isArray(g.hiddenTestCases) && g.hiddenTestCases.length
                ? g.hiddenTestCases.map((tc) => ({
                    input: typeof tc.input === "string" ? tc.input : JSON.stringify(tc.input ?? ""),
                    output: typeof tc.output === "string" ? tc.output : JSON.stringify(tc.output ?? ""),
                  }))
                : prev.hiddenTestCases,
            editorialContent: g.editorialContent || prev.editorialContent,
            videoDescription: g.videoDescription || prev.videoDescription,
          };
        }

        if (target === "description") {
          return { ...prev, description: g.description || prev.description };
        }

        if (target === "testCases") {
          return {
            ...prev,
            visibleTestCases:
              Array.isArray(g.visibleTestCases) && g.visibleTestCases.length
                ? g.visibleTestCases.map((tc) => ({
                    input: typeof tc.input === "string" ? tc.input : JSON.stringify(tc.input ?? ""),
                    output: typeof tc.output === "string" ? tc.output : JSON.stringify(tc.output ?? ""),
                    explaination: tc.explaination || "",
                  }))
                : prev.visibleTestCases,
            hiddenTestCases:
              Array.isArray(g.hiddenTestCases) && g.hiddenTestCases.length
                ? g.hiddenTestCases.map((tc) => ({
                    input: typeof tc.input === "string" ? tc.input : JSON.stringify(tc.input ?? ""),
                    output: typeof tc.output === "string" ? tc.output : JSON.stringify(tc.output ?? ""),
                  }))
                : prev.hiddenTestCases,
          };
        }

        if (target === "referenceCode" && g.completeCode) {
          return {
            ...prev,
            referenceCode: prev.referenceCode.map((rc) =>
              rc.language === language ? { ...rc, completeCode: g.completeCode } : rc
            ),
          };
        }

        if (target === "startCode" && g.initialCode) {
          return {
            ...prev,
            startCode: prev.startCode.map((sc) =>
              sc.language === language ? { ...sc, initialCode: g.initialCode } : sc
            ),
          };
        }

        if (target === "editorial") {
          return {
            ...prev,
            editorialContent: g.editorialContent || prev.editorialContent,
            videoDescription: g.videoDescription || prev.videoDescription,
          };
        }

        return prev;
      });

      setSuccess(`Generated ${target === "all" ? "full problem" : target} with Gemini.`);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || "Gemini generation failed");
    } finally {
      setAiGenerating(null);
    }
  };

  return { aiGenerating, handleAiGenerate };
}
