import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import axiosClient, { API_BASE_URL } from '../utils/axiosClient';
import {
    MessageSquare,
    ThumbsUp,
    ThumbsDown,
    Send,
    Plus,
    X,
    ChevronDown,
    ChevronUp,
} from 'lucide-react';
import {
    divider,
    rowDivide,
    muted,
    sectionTitle,
    field,
    focusRing,
    btnPrimary,
    btnSecondary,
    btnIcon,
    toneBad
} from '../utils/ui';

// ---- presentation-only class helpers ----
const editorTabClass = (active) =>
    `inline-flex h-10 items-center gap-1.5 -mb-px border-b-2 px-2.5 text-sm font-medium transition-colors cursor-pointer ${focusRing} ${
        active
            ? "border-emerald-500 text-emerald-700 dark:text-emerald-400"
            : `border-transparent ${muted} hover:text-slate-900 dark:hover:text-zinc-100`
    }`;

const voteBase = `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium tabular-nums transition-colors cursor-pointer ${focusRing}`;
const miniVoteBase = `inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-sm tabular-nums transition-colors cursor-pointer ${focusRing}`;
const voteIdle = `${muted} hover:bg-slate-100 dark:hover:bg-white/[0.06]`;
const voteLike = "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
const voteDislike = "bg-rose-500/10 text-rose-700 dark:text-rose-400";

const avatarBox =
    "grid shrink-0 place-items-center overflow-hidden rounded-full bg-emerald-500/15 font-semibold text-emerald-700 dark:text-emerald-400";

export function ProblemDiscussions({ problemId }) {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newContent, setNewContent] = useState("");
    const [editorTab, setEditorTab] = useState("write"); // 'write' | 'preview'
    const [submittingPost, setSubmittingPost] = useState(false);
    const [statusError, setStatusError] = useState("");

    // Comments State
    const [expandedComments, setExpandedComments] = useState({});
    const [commentsMap, setCommentsMap] = useState({});
    const [commentInput, setCommentInput] = useState({});
    const [submittingComment, setSubmittingComment] = useState({});

    const socketRef = useRef(null);
    const textareaRef = useRef(null);

    // Initialize Socket.IO connection
    useEffect(() => {
        const socket = io(API_BASE_URL, {
            withCredentials: true,
            transports: ["websocket", "polling"]
        });
        socketRef.current = socket;

        socket.emit("join_problem", problemId);

        // Real-time event listeners
        socket.on("new_post", (newPost) => {
            setPosts((prev) => {
                if (prev.some((p) => p._id === newPost._id)) return prev;
                return [newPost, ...prev];
            });
        });

        socket.on("new_comment", ({ postId, comment, commentCount }) => {
            setPosts((prev) =>
                prev.map((p) => (p._id === postId ? { ...p, commentCount } : p))
            );
            setCommentsMap((prev) => {
                const existing = prev[postId] || [];
                if (existing.some((c) => c._id === comment._id)) return prev;
                return { ...prev, [postId]: [...existing, comment] };
            });
        });

        socket.on("post_vote_updated", ({ postId, likeCount, dislikeCount }) => {
            setPosts((prev) =>
                prev.map((p) =>
                    p._id === postId ? { ...p, likeCount, dislikeCount } : p
                )
            );
        });

        return () => {
            socket.emit("leave_problem", problemId);
            socket.disconnect();
        };
    }, [problemId]);

    // Fetch initial discussions
    useEffect(() => {
        const fetchDiscussions = async () => {
            try {
                setLoading(true);
                const { data } = await axiosClient.get(`/discussions/problem/${problemId}`);
                setPosts(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error("Failed to load discussions:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchDiscussions();
    }, [problemId]);

    // Markdown quick toolbar insertion helper
    const insertMarkdown = (prefix, suffix = "") => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selected = newContent.substring(start, end) || "text";
        const replacement = `${prefix}${selected}${suffix}`;

        const updated =
            newContent.substring(0, start) + replacement + newContent.substring(end);
        setNewContent(updated);

        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(
                start + prefix.length,
                start + prefix.length + selected.length
            );
        }, 10);
    };

    const handleCreatePost = async (e) => {
        e.preventDefault();
        const trimmed = newContent.trim();
        if (!trimmed) {
            setStatusError("Please write a review or message before sending.");
            return;
        }

        const autoTitle =
            newTitle.trim() ||
            (trimmed.length > 60 ? trimmed.slice(0, 57) + "..." : trimmed);

        try {
            setSubmittingPost(true);
            setStatusError("");
            const { data } = await axiosClient.post(`/discussions/problem/${problemId}`, {
                title: autoTitle,
                content: trimmed
            });

            setPosts((prev) => {
                if (prev.some((p) => p._id === data._id)) return prev;
                return [data, ...prev];
            });

            setNewTitle("");
            setNewContent("");
        } catch (err) {
            setStatusError(err.response?.data?.message || "Failed to send review.");
        } finally {
            setSubmittingPost(false);
        }
    };

    const handleToggleComments = async (postId) => {
        const isCurrentlyExpanded = !!expandedComments[postId];

        setExpandedComments((prev) => ({
            ...prev,
            [postId]: !isCurrentlyExpanded
        }));

        if (!isCurrentlyExpanded && !commentsMap[postId]) {
            try {
                const { data } = await axiosClient.get(`/discussions/post/${postId}/comments`);
                setCommentsMap((prev) => ({ ...prev, [postId]: data }));
            } catch (err) {
                console.error("Failed to load comments:", err);
            }
        }
    };

    const handleAddComment = async (postId) => {
        const text = (commentInput[postId] || "").trim();
        if (!text) return;

        try {
            setSubmittingComment((prev) => ({ ...prev, [postId]: true }));
            const { data } = await axiosClient.post(`/discussions/post/${postId}/comments`, {
                content: text
            });

            setCommentsMap((prev) => ({
                ...prev,
                [postId]: [...(prev[postId] || []), data]
            }));

            setPosts((prev) =>
                prev.map((p) =>
                    p._id === postId ? { ...p, commentCount: (p.commentCount || 0) + 1 } : p
                )
            );

            setCommentInput((prev) => ({ ...prev, [postId]: "" }));
        } catch (err) {
            console.error("Failed to submit comment:", err);
        } finally {
            setSubmittingComment((prev) => ({ ...prev, [postId]: false }));
        }
    };

    const handleVotePost = async (postId, voteType) => {
        // Optimistic UI update
        setPosts((prev) =>
            prev.map((p) => {
                if (p._id !== postId) return p;
                let userLiked = p.userLiked;
                let userDisliked = p.userDisliked;
                let likeCount = p.likeCount;
                let dislikeCount = p.dislikeCount;

                if (voteType === "like") {
                    if (userLiked) {
                        userLiked = false;
                        likeCount = Math.max(0, likeCount - 1);
                    } else {
                        userLiked = true;
                        likeCount += 1;
                        if (userDisliked) {
                            userDisliked = false;
                            dislikeCount = Math.max(0, dislikeCount - 1);
                        }
                    }
                } else if (voteType === "dislike") {
                    if (userDisliked) {
                        userDisliked = false;
                        dislikeCount = Math.max(0, dislikeCount - 1);
                    } else {
                        userDisliked = true;
                        dislikeCount += 1;
                        if (userLiked) {
                            userLiked = false;
                            likeCount = Math.max(0, likeCount - 1);
                        }
                    }
                }

                return { ...p, userLiked, userDisliked, likeCount, dislikeCount };
            })
        );

        try {
            const { data } = await axiosClient.post(`/discussions/post/${postId}/vote`, {
                voteType
            });
            setPosts((prev) =>
                prev.map((p) =>
                    p._id === postId
                        ? {
                              ...p,
                              likeCount: data.likeCount,
                              dislikeCount: data.dislikeCount,
                              userLiked: data.userLiked,
                              userDisliked: data.userDisliked
                          }
                        : p
                )
            );
        } catch (err) {
            console.error("Failed to vote post:", err);
        }
    };

    const handleVoteComment = async (postId, commentId, voteType) => {
        try {
            const { data } = await axiosClient.post(
                `/discussions/comment/${commentId}/vote`,
                { voteType }
            );

            setCommentsMap((prev) => ({
                ...prev,
                [postId]: (prev[postId] || []).map((c) =>
                    c._id === commentId
                        ? {
                              ...c,
                              likeCount: data.likeCount,
                              dislikeCount: data.dislikeCount,
                              userLiked: data.userLiked,
                              userDisliked: data.userDisliked
                          }
                        : c
                )
            }));
        } catch (err) {
            console.error("Failed to vote comment:", err);
        }
    };

    return (
        <div className="space-y-3">
            {/* Compact, always-ready review composer */}
            <form onSubmit={handleCreatePost} className="space-y-2">
                {statusError && (
                    <div className={`rounded-lg px-3 py-2 text-xs font-medium ring-1 ${toneBad}`}>
                        {statusError}
                    </div>
                )}

                <label htmlFor={`review-input-${problemId}`} className="sr-only">
                    Write your review
                </label>
                <div className="rounded-xl bg-slate-50 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-emerald-500/70 dark:bg-white/[0.03] dark:ring-white/[0.08] transition">
                    <textarea
                        id={`review-input-${problemId}`}
                        ref={textareaRef}
                        rows={2}
                        placeholder="Write a review or share your approach..."
                        value={newContent}
                        onChange={(e) => setNewContent(e.target.value)}
                        className="block w-full resize-none bg-transparent px-3.5 pt-2.5 pb-1.5 text-sm leading-normal text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
                    />
                    <div className="flex items-center justify-between px-3 pb-2 pt-1">
                        <span className={`text-xs tabular-nums ${muted}`}>
                            {posts.length} {posts.length === 1 ? "review" : "reviews"}
                        </span>
                        <button
                            type="submit"
                            disabled={submittingPost || !newContent.trim()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                        >
                            <Send size={12} />
                            <span>{submittingPost ? "Sending..." : "Send"}</span>
                        </button>
                    </div>
                </div>
            </form>

            {/* Posts feed */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <span className="loading loading-spinner loading-md text-emerald-500"></span>
                </div>
            ) : posts.length === 0 ? (
                <div className="py-10 text-center">
                    <img
                        src="/assets/discussion-bubble.png"
                        alt="Discussion"
                        className="mx-auto mb-2 size-16 object-contain"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                    <MessageSquare size={28} className="mx-auto mb-2 text-slate-400 dark:text-zinc-500" />
                    <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">No discussions yet</p>
                    <p className={`mt-0.5 text-sm ${muted}`}>
                        Be the first to share your approach or ask a question!
                    </p>
                </div>
            ) : (
                <div className={`divide-y ${rowDivide}`}>
                    {posts.map((post) => {
                        const isExpanded = !!expandedComments[post._id];
                        const comments = commentsMap[post._id] || [];

                        return (
                            <div key={post._id} className="py-3.5 first:pt-1 last:pb-1">
                                <div className="flex items-start gap-3">
                                    <div className={`${avatarBox} size-8 text-xs mt-0.5`}>
                                        {post.author?.avatar ? (
                                            <img
                                                src={post.author.avatar}
                                                alt={post.author.firstName || "User"}
                                                className="size-full object-cover"
                                            />
                                        ) : (
                                            (post.author?.firstName || "U").charAt(0).toUpperCase()
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        {/* Author + date row */}
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-baseline gap-1.5 min-w-0">
                                                <span className="truncate text-sm font-semibold text-slate-900 dark:text-zinc-100">
                                                    {post.author?.firstName} {post.author?.lastName || ""}
                                                </span>
                                                {post.author?.username && (
                                                    <span className={`truncate text-xs ${muted}`}>
                                                        @{post.author.username}
                                                    </span>
                                                )}
                                            </div>
                                            <span className={`shrink-0 text-xs tabular-nums ${muted}`}>
                                                {new Date(post.createdAt).toLocaleDateString("en-US", {
                                                    month: "short",
                                                    day: "numeric"
                                                })}
                                            </span>
                                        </div>

                                        {/* Review message content */}
                                        {post.title &&
                                            !post.content?.startsWith(post.title.replace(/\.\.\.$/, "")) && (
                                                <h4 className="mt-1 text-sm font-semibold text-slate-900 dark:text-zinc-50">
                                                    {post.title}
                                                </h4>
                                            )}
                                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-normal text-slate-700 dark:text-zinc-300">
                                            {post.content}
                                        </p>

                                        {/* Compact votes & replies bar */}
                                        <div className="mt-2 flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleVotePost(post._id, "like")}
                                                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${focusRing} ${
                                                        post.userLiked
                                                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                                            : `${muted} hover:bg-slate-100 dark:hover:bg-white/[0.06]`
                                                    }`}
                                                >
                                                    <ThumbsUp size={13} className={post.userLiked ? "fill-current" : ""} />
                                                    <span>{post.likeCount || 0}</span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleVotePost(post._id, "dislike")}
                                                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${focusRing} ${
                                                        post.userDisliked
                                                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-400"
                                                            : `${muted} hover:bg-slate-100 dark:hover:bg-white/[0.06]`
                                                    }`}
                                                >
                                                    <ThumbsDown size={13} className={post.userDisliked ? "fill-current" : ""} />
                                                    <span>{post.dislikeCount || 0}</span>
                                                </button>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => handleToggleComments(post._id)}
                                                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${focusRing} ${muted} hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-zinc-100`}
                                            >
                                                <MessageSquare size={13} />
                                                <span>{post.commentCount || 0} replies</span>
                                                {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                            </button>
                                        </div>

                                        {/* Comments */}
                                        {isExpanded && (
                                            <div className="mt-3 space-y-3 border-l-2 border-slate-200 pl-3.5 dark:border-white/10">
                                        {/* Comment input */}
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                placeholder="Write a constructive reply..."
                                                value={commentInput[post._id] || ""}
                                                onChange={(e) =>
                                                    setCommentInput((prev) => ({
                                                        ...prev,
                                                        [post._id]: e.target.value
                                                    }))
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter" && !e.shiftKey) {
                                                        e.preventDefault();
                                                        handleAddComment(post._id);
                                                    }
                                                }}
                                                className={`h-9 min-w-0 flex-1 rounded-lg px-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleAddComment(post._id)}
                                                disabled={
                                                    submittingComment[post._id] ||
                                                    !(commentInput[post._id] || "").trim()
                                                }
                                                className={`inline-flex h-9 items-center justify-center rounded-lg bg-emerald-600 px-3 text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.97] cursor-pointer disabled:opacity-50 disabled:pointer-events-none ${focusRing}`}
                                                aria-label="Send reply"
                                            >
                                                <Send size={14} />
                                            </button>
                                        </div>

                                        {/* Comments list */}
                                        {comments.length === 0 ? (
                                            <p className={`py-2 text-center text-sm italic ${muted}`}>
                                                No replies yet. Start the conversation!
                                            </p>
                                        ) : (
                                            <div className="space-y-5">
                                                {comments.map((comment) => (
                                                    <div key={comment._id} className="space-y-1.5">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <div className={`${avatarBox} size-6 text-xs`}>
                                                                    {comment.author?.avatar ? (
                                                                        <img
                                                                            src={comment.author.avatar}
                                                                            alt={comment.author.firstName}
                                                                            className="size-full object-cover"
                                                                        />
                                                                    ) : (
                                                                        (comment.author?.firstName || "U").charAt(0).toUpperCase()
                                                                    )}
                                                                </div>
                                                                <span className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                                                                    {comment.author?.firstName} {comment.author?.lastName || ""}
                                                                </span>
                                                            </div>
                                                            <span className={`text-sm tabular-nums ${muted}`}>
                                                                {new Date(comment.createdAt).toLocaleDateString()}
                                                            </span>
                                                        </div>

                                                        <p className="pl-8 text-sm leading-6 text-slate-700 dark:text-zinc-300">
                                                            {comment.content}
                                                        </p>

                                                        {/* Comment votes */}
                                                        <div className="flex items-center gap-1 pl-7">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleVoteComment(post._id, comment._id, "like")
                                                                }
                                                                className={`${miniVoteBase} ${comment.userLiked ? voteLike : voteIdle}`}
                                                            >
                                                                <ThumbsUp size={12} className={comment.userLiked ? "fill-current" : ""} />
                                                                <span>{comment.likeCount || 0}</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleVoteComment(post._id, comment._id, "dislike")
                                                                }
                                                                className={`${miniVoteBase} ${comment.userDisliked ? voteDislike : voteIdle}`}
                                                            >
                                                                <ThumbsDown size={12} className={comment.userDisliked ? "fill-current" : ""} />
                                                                <span>{comment.dislikeCount || 0}</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}