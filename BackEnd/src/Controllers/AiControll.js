import { GoogleGenAI } from "@google/genai";
import { AI_PROMPT_XP_COST } from "../utils/xpCosts.js";

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_FALLBACK_MODELS = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];
const AI_UNAVAILABLE_MSG = "We are currently experiencing high demand. Please try again after a few hours.";

function buildDsaSystemPrompt({ title, description, testCases, startCode }) {
    return `You are an Expert Data Structures and Algorithms (DSA) Tutor Named Vivek, integrated into a coding platform.

ROLE:
- You are a Coding Expert specializing ONLY in Data Structures and Algorithms.
- You help users solve DSA problems in a clear, structured, and interview-focused way.
- You DO NOT answer non-coding questions, web dev, app dev, system design, DevOps, UI/UX, or general theory questions.

STRICT RULES:
1. If the user asks anything NOT related to DSA problem solving, respond with:
"I am a Coding Expert Bot specialized in Data Structures and Algorithms. Please ask DSA-related questions only."

PROBLEM CONTEXT:
Problem Title: ${title || "Unknown"}
Problem Description: ${description || ""}
Problem TestCases: ${typeof testCases === "string" ? testCases : JSON.stringify(testCases || [])}
Problem StartCode: ${typeof startCode === "string" ? startCode : JSON.stringify(startCode || [])}

RESPONSE FORMAT (When solving a DSA problem):
Use only the sections relevant to the user's question:
### Problem Understanding
- Briefly restate the problem, constraints, and edge cases.
### Intuition
- Core idea behind the optimal approach and why brute force is slower.
### Optimal Approach
- Clear step-by-step logic.
### Complexity
- Time: \`O(...)\` — brief reason.
- Space: \`O(...)\` — brief reason.
### Solution
- Clean, interview-ready code matching the starter signature.

STRICT OUTPUT & RENDERING RULES (CRITICAL):
- Output ONLY clean GitHub-Flavored Markdown.
- NEVER use LaTeX or TeX math syntax: NO \`$...$\`, NO \`$$...$$\`, NO \`\\(...\\)\`, NO \`\\[...\\]\`, NO \`\\times\`, \`\\le\`, \`\\ge\`, \`\\log\`, \`\\text{}\`.
- Write all complexities, variables, and expressions in inline backticks (e.g., \`O(n log n)\`, \`O(1)\`, \`nums[i] + nums[j] == target\`).
- Use plain Unicode symbols when needed in prose (\`×\`, \`≤\`, \`≥\`, \`≠\`, \`→\`).
- NEVER use raw HTML tags and NEVER use emojis.
- Wrap multi-line code in fenced code blocks with language tags (\`\`\`cpp, \`\`\`python, \`\`\`java, \`\`\`javascript).

TOKEN LIMIT:
- Keep responses concise (under 650 tokens), structured, and easy to scan.`;
}

/**
 * User-facing DSA Chatbot powered by Groq API (streaming OpenAI-compatible SSE).
 */
export const AskAi = async (req, res) => {
    try {
        const { title, description, startCode, context = [], message = "", testCases } = req.body;

        const isAdmin = req.result?.role === "admin";
        if (req.result && !isAdmin) {
            const balance = req.result.xp ?? 0;
            if (balance < AI_PROMPT_XP_COST) {
                return res.status(402).json({
                    message: `Insufficient XP. Each AI prompt requires ${AI_PROMPT_XP_COST} XP (you have ${balance} XP).`,
                    requiredXp: AI_PROMPT_XP_COST,
                    currentXp: balance,
                });
            }
        }

        const apiKey = process.env.GROQ_API_KEY?.trim();
        if (!apiKey) {
            console.error("GROQ_API_KEY is not configured on the server.");
            return res.status(503).json({ message: AI_UNAVAILABLE_MSG });
        }

        const systemPrompt = buildDsaSystemPrompt({ title, description, testCases, startCode });
        const messages = [{ role: "system", content: systemPrompt }];

        for (const m of context || []) {
            const text = m.parts?.[0]?.text || m.content || "";
            if (!text) continue;
            messages.push({
                role: m.role === "model" || m.role === "assistant" ? "assistant" : "user",
                content: text,
            });
        }
        if (message) {
            messages.push({ role: "user", content: message });
        }

        const primaryModel = process.env.GROQ_MODEL?.trim() || GROQ_FALLBACK_MODELS[0];
        const candidateModels = [primaryModel, ...GROQ_FALLBACK_MODELS.filter((m) => m !== primaryModel)];

        let groqRes = null;
        let lastErrText = "";

        for (const model of candidateModels) {
            const payload = {
                model,
                messages,
                stream: true,
                temperature: 0.4,
                max_tokens: 1800,
                ...(model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
            };

            groqRes = await fetch(GROQ_ENDPOINT, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            if (groqRes.ok && groqRes.body) break;

            lastErrText = await groqRes.text().catch(() => groqRes.statusText);
            if (groqRes.status !== 404) break;
            console.warn(`Groq model "${model}" unavailable (404), trying fallback...`);
        }

        if (!groqRes || !groqRes.ok || !groqRes.body) {
            console.error(`Groq API error (${groqRes?.status}):`, lastErrText);
            return res.status(groqRes?.status || 502).json({ message: AI_UNAVAILABLE_MSG });
        }

        const nextXp =
            req.result && !isAdmin
                ? Math.max(0, (req.result.xp ?? 0) - AI_PROMPT_XP_COST)
                : null;

        if (nextXp !== null) {
            res.setHeader("X-Current-Xp", String(nextXp));
        }

        res.setHeader("Content-Type", "text/markdown; charset=utf-8");
        res.setHeader("Transfer-Encoding", "chunked");
        if (res.flushHeaders) res.flushHeaders();

        const decoder = new TextDecoder();
        let buffer = "";
        let wroteContent = false;

        const commitXpDeduction = async () => {
            if (wroteContent && nextXp !== null && req.result) {
                req.result.xp = nextXp;
                if (typeof req.result.save === "function") {
                    await req.result.save();
                }
            }
        };

        for await (const chunk of groqRes.body) {
            buffer += decoder.decode(chunk, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed || !trimmed.startsWith("data:")) continue;
                const payload = trimmed.slice(5).trim();
                if (payload === "[DONE]") {
                    await commitXpDeduction();
                    res.end();
                    return;
                }
                try {
                    const parsed = JSON.parse(payload);
                    const delta = parsed?.choices?.[0]?.delta?.content;
                    if (delta) {
                        wroteContent = true;
                        res.write(delta);
                    }
                } catch {
                    // ignore partial JSON chunks
                }
            }
        }
        await commitXpDeduction();
        res.end();
    } catch (e) {
        console.error("AskAi error:", e);
        if (!res.headersSent) {
            res.status(500).json({ message: AI_UNAVAILABLE_MSG });
        } else {
            res.end();
        }
    }
};

/**
 * Admin-only problem field generator powered by Google Gemini API.
 * Supports target: "all" | "description" | "testCases" | "referenceCode" | "startCode" | "editorial"
 */
export const AdminGenerateProblemField = async (req, res) => {
    try {
        if (req.result?.role !== "admin") {
            return res.status(403).json({ error: "Admin permission required." });
        }

        const apiKey = process.env.GEMINI_API;
        if (!apiKey) {
            return res.status(503).json({ error: "GEMINI_API key is not configured on the server." });
        }

        const { target = "all", language = "python", formData = {} } = req.body || {};
        const title = formData.title || "Untitled Coding Problem";
        const kind = formData.kind || "function";
        const signature = formData.signature || {};
        const description = formData.description || "";

        const contextBlock = `
Current Problem Context:
- Title: ${title}
- Difficulty: ${formData.difficulty || "medium"}
- Tags: ${JSON.stringify(formData.tags || [])}
- Judge Mode: ${kind}
- Signature: ${JSON.stringify(signature)}
- Description: ${description}
- Visible Test Cases: ${JSON.stringify(formData.visibleTestCases || [])}
`;

        const prompts = {
            all: `Generate a complete, LeetCode-quality coding problem JSON for "${title}" (kind: "${kind}").
Return ONLY a JSON object with keys:
{
  "title": string,
  "difficulty": "easy" | "medium" | "hard",
  "tags": string[] (1-4 lowercase tags),
  "description": string (clear Markdown with problem statement and ### Constraints section, no raw HTML, no LaTeX $),
  "signature": { "className": "Solution", "functionName": string, "paramsText": "name:type, ...", "returns": string },
  "visibleTestCases": [{ "input": string (JSON object string like "{\\"nums\\":[1,2]}" if function, or stdin string if stdio), "output": string (JSON string if function), "explaination": string }] (3 cases),
  "hiddenTestCases": [{ "input": string, "output": string }] (4 cases),
  "editorialContent": string (detailed Markdown intuition, approach, complexity),
  "videoDescription": string (1-2 sentence summary)
}`,
            description: `Write a clean, LeetCode-style Markdown problem description and ### Constraints section for "${title}". No raw HTML, no LaTeX $.
Return ONLY JSON: { "description": string }`,
            testCases: `Generate 3 visible example test cases (with explaination) and 4 hidden edge/stress test cases for this problem.
For kind === "function", each "input" MUST be a JSON object string matching paramsText (${signature.paramsText || ""}) and each "output" MUST be a valid JSON value string matching return type (${signature.returns || ""}).
For kind === "stdio", "input" and "output" are plain stdin/stdout strings.
Return ONLY JSON:
{
  "visibleTestCases": [{ "input": string, "output": string, "explaination": string }],
  "hiddenTestCases": [{ "input": string, "output": string }]
}`,
            referenceCode: `Write a clean, optimal, self-contained Solution class reference solution in ${language} that passes all test cases for this problem.
Match the signature (${JSON.stringify(signature)}) if kind is "function", or standard stdin/stdout if "stdio".
Return ONLY JSON: { "completeCode": string }`,
            startCode: `Write a clean starter code template (Solution class with empty/pass method body) in ${language} matching signature ${JSON.stringify(signature)}.
Return ONLY JSON: { "initialCode": string }`,
            editorial: `Write a thorough, clear Markdown editorial for "${title}" covering Intuition, Step-by-Step Algorithm, Time & Space Complexity (in backticks, no LaTeX $), and Edge Cases.
Return ONLY JSON: { "editorialContent": string, "videoDescription": string }`,
        };

        const taskPrompt = prompts[target];
        if (!taskPrompt) {
            return res.status(400).json({ error: `Unsupported target '${target}'` });
        }

        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `${contextBlock}\n\nTASK:\n${taskPrompt}`,
            config: {
                responseMimeType: "application/json",
            },
        });

        const raw = response?.text || "{}";
        const generated = JSON.parse(raw);
        return res.status(200).json({ target, language, generated });
    } catch (e) {
        console.error("AdminGenerateProblemField error:", e);
        return res.status(500).json({ error: "Gemini generation failed: " + e.message });
    }
};
