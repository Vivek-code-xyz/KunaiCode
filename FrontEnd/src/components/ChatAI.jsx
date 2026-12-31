import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import axiosClient, { getAuthToken } from "../utils/axiosClient";
import { mdCompactComponents } from "./markdownStyles";
import { divider, muted, sectionTitle, field, focusRing, btnPrimary } from "../utils/ui";

function cleanAiMarkdown(raw) {
    if (typeof raw !== "string") return "";
    // Preserve fenced code blocks untouched; normalize LaTeX/escape artifacts in prose
    return raw.split(/(```[\s\S]*?```)/g).map((part, i) => {
        if (i % 2 === 1) return part;
        return part
            .replace(/\$\$([\s\S]*?)\$\$/g, "$1")
            .replace(/\\\[([\s\S]*?)\\\]/g, "$1")
            .replace(/\\\(([\s\S]*?)\\\)/g, "$1")
            .replace(/\$([^$\n]+?)\$/g, "`$1`")
            .replace(/\\times/g, "×")
            .replace(/\\cdot/g, "·")
            .replace(/\\le\b/g, "≤")
            .replace(/\\ge\b/g, "≥")
            .replace(/\\neq\b/g, "≠")
            .replace(/\\rightarrow|\\to\b/g, "→")
            .replace(/\\infty/g, "∞")
            .replace(/\\log\b/g, "log")
            .replace(/\\sqrt\b/g, "sqrt")
            .replace(/\\text\{([^}]*)\}/g, "$1")
            .replace(/\\mathrm\{([^}]*)\}/g, "$1")
            .replace(/<br\s*\/?>/gi, "\n");
    }).join("");
}

export const ChatAI = ({ problem, initialPrompt, onConsumeInitialPrompt, isAdmin = false, promptCost = 5, onXpChange }) => {
    const [messages, setMessages] = useState([
        { parts: [{ text: "Hey there! Wanna help with your coding problem?" }], role: "model" }
    ]);
    const [inputMessage, setInputMessage] = useState("");
    const [isThinking, setIsThinking] = useState(false);
    const messageEndRef = useRef(null);
    const lastConsumedIdRef = useRef(null);

    useEffect(() => {
        messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isThinking]);

    useEffect(() => {
        if (initialPrompt?.text && initialPrompt.id !== lastConsumedIdRef.current) {
            lastConsumedIdRef.current = initialPrompt.id;
            sendMessageText(initialPrompt.text);
            onConsumeInitialPrompt?.();
        }
    }, [initialPrompt]);

    async function sendMessageText(rawText) {
        const text = (rawText || "").trim();
        if (text.length < 2 || isThinking) return;

        const userMsg = { role: "user", parts: [{ text }] };
        setInputMessage("");

        let placeholderIndex = 0;
        let context = [];
        setMessages(prev => {
            const updated = [...prev, userMsg, { role: "model", parts: [{ text: "" }] }];
            placeholderIndex = updated.length - 1;
            context = updated.slice(0, -1).slice(-8);
            return updated;
        });

        setIsThinking(true);
        try {
            const token = await getAuthToken();
            const res = await fetch(`${axiosClient.defaults.baseURL}/ai/chat`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    problemId: problem._id,
                    context,
                    message: userMsg.parts[0].text,
                    title: problem.title,
                    description: problem.description,
                    testCases: problem.visibleTestCases,
                    startCode: problem.startCode,
                }),
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => null);
                const fallbackMsg = errData?.message || "We are currently experiencing high demand. Please try again after a few hours.";
                setMessages(prev => {
                    const copy = [...prev];
                    copy[placeholderIndex] = { role: "model", parts: [{ text: fallbackMsg }] };
                    return copy;
                });
                return;
            }

            const updatedXpHeader = res.headers.get("X-Current-Xp");
            if (updatedXpHeader !== null && !Number.isNaN(Number(updatedXpHeader))) {
                onXpChange?.(Number(updatedXpHeader));
            }

            if (!res.body) {
                throw new Error('No response body');
            }

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let done = false;
            let accumulated = "";

            while (!done) {
                const { value, done: doneReading } = await reader.read();
                done = doneReading;
                if (value) {
                    const chunk = decoder.decode(value);
                    accumulated += chunk;
                    setMessages(prev => {
                        const copy = [...prev];
                        copy[placeholderIndex] = { role: "model", parts: [{ text: accumulated }] };
                        return copy;
                    });
                }
            }

        } catch (err) {
            console.error("API Error : " + err);
            setMessages(prev => {
                const copy = [...prev];
                copy[placeholderIndex] = { role: "model", parts: [{ text: "We are currently experiencing high demand. Please try again after a few hours." }] };
                return copy;
            });
        } finally {
            setIsThinking(false);
        }
    }

    function handleSend(e) {
        e.preventDefault();
        sendMessageText(inputMessage);
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
                <h3 className={sectionTitle}>Chat with AI</h3>
                <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-500/20">
                    {isAdmin ? "Free (Admin)" : `${promptCost} XP / prompt`}
                </span>
            </div>

            <div className={`h-96 overflow-y-auto space-y-5 border-y py-4 ${divider}`}>
                {messages.map((msg, index) => {
                    const isUser = msg.role === "user";
                    return (
                        <div key={index} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                            <div
                                className={`max-w-[86%] ${
                                    isUser
                                        ? "border-r-2 border-emerald-500 pr-3.5 text-right"
                                        : "border-l-2 border-slate-200 dark:border-white/10 pl-3.5 text-left"
                                }`}
                            >
                                <p
                                    className={`mb-1 text-xs font-semibold ${
                                        isUser
                                            ? "text-emerald-700 dark:text-emerald-400"
                                            : muted
                                    }`}
                                >
                                    {isUser ? "You" : "AI mentor"}
                                </p>
                                <div className="space-y-2 text-sm leading-normal">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdCompactComponents}>
                                        {isUser ? msg.parts[0].text : cleanAiMarkdown(msg.parts[0].text)}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {isThinking && (
                    <div className="border-l-2 border-slate-200 pl-4 dark:border-white/10">
                        <span className="loading loading-dots loading-xs text-emerald-500"></span>
                    </div>
                )}

                <div ref={messageEndRef} />
            </div>

            <form className="flex gap-2" onSubmit={handleSend}>
                <input
                    type="text"
                    placeholder="Type your message here..."
                    className={`h-10 w-full min-w-0 rounded-lg px-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                />
                <button
                    type="submit"
                    className={`${btnPrimary} inline-flex items-center justify-center gap-1.5 px-3.5 cursor-pointer disabled:opacity-50 disabled:pointer-events-none ${focusRing}`}
                    disabled={inputMessage.trim().length < 3 || isThinking}
                    aria-label="Send"
                    title={isAdmin ? "Send prompt (Free)" : `Send prompt (${promptCost} XP)`}
                >
                    <Send className="size-4" />
                    <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                        {isAdmin ? "Free" : `${promptCost} XP`}
                    </span>
                </button>
            </form>
        </div>
    );
};