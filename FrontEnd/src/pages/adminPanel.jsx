import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axiosClient from "../utils/axiosClient";
import ThemeSelector from "../components/ThemeSelector";
import BrandLogo from "../components/BrandLogo";
import { TagOverflow } from "../components/problem/TagOverflow";
import {
  pageBg,
  pageText,
  card,
  divider,
  rowDivide,
  muted,
  sectionTitle,
  field,
  focusRing,
  btnPrimary,
  btnSecondary,
  btnIcon,
  toneOk,
  toneBad,
} from "../utils/ui";
import {
  ShieldAlert,
  BarChart3,
  Code2,
  Tag as TagIcon,
  History,
  PlusCircle,
  Edit3,
  Trash2,
  RefreshCw,
  ArrowLeft,
  Search,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Cpu,
  Users,
  FileCode,
  Layers,
  ChevronRight,
  TrendingUp,
  Clock,
  Plus,
  Eye,
  X,
  Calendar,
  CalendarPlus,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Presentation-only helpers (no page logic lives here)                */
/* ------------------------------------------------------------------ */

const AP_CSS = `
@keyframes ap-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes ap-pop  { from { opacity: 0; transform: scale(.97) translateY(-4px); } to { opacity: 1; transform: none; } }
@keyframes pp-pop  { from { opacity: 0; transform: scale(.97) translateY(-4px); } to { opacity: 1; transform: none; } }
.ap-fade { animation: ap-fade .35s ease-out backwards; }
.ap-pop  { animation: ap-pop .15s ease-out both; }
.pp-pop  { transform-origin: top left; animation: pp-pop .15s ease-out both; }
.ap-noscroll { scrollbar-width: none; }
.ap-noscroll::-webkit-scrollbar { display: none; }
@media (prefers-reduced-motion: reduce) { .ap-fade, .ap-pop, .pp-pop { animation: none; } }
`;

const btnDanger =
  "bg-rose-600 hover:bg-rose-700 text-white rounded-lg px-4 py-2 text-sm font-medium shadow-sm active:scale-[0.97] transition";
const modalBody = "flex-1 overflow-y-auto px-6 py-5 space-y-4";
const modalFooter = `flex shrink-0 justify-end gap-2 border-t px-6 py-4 ${divider}`;
const labelCls = "mb-1.5 block text-sm font-medium text-slate-700 dark:text-zinc-300";
const thCls = `px-6 py-3.5 text-sm font-medium ${muted}`;
const tdCls = "px-6 py-4";
const rowHover = "hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors";
const dash = (v) => (v ?? "—");

const tabClass = (active) =>
  `inline-flex shrink-0 items-center gap-2 -mb-px border-b-2 px-3 py-3.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${focusRing} ${
    active
      ? "border-emerald-500 text-emerald-700 dark:text-emerald-400"
      : `border-transparent ${muted} hover:text-slate-900 dark:hover:text-zinc-100`
  }`;

const difficultyTone = (d) =>
  d === "easy"
    ? { text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" }
    : d === "medium"
    ? { text: "text-amber-700 dark:text-amber-400", dot: "bg-amber-500" }
    : { text: "text-rose-700 dark:text-rose-400", dot: "bg-rose-500" };

const DifficultyLabel = ({ difficulty }) => {
  const t = difficultyTone(difficulty);
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium capitalize ${t.text}`}>
      <span className={`size-1.5 rounded-full ${t.dot}`} />
      {difficulty}
    </span>
  );
};

const StatCell = ({ icon: Icon, iconClass, label, value, children }) => (
  <div className="bg-white p-6 dark:bg-[#1f1f23]">
    <div className={`flex items-center gap-2 text-sm font-medium ${muted}`}>
      <Icon size={16} className={iconClass} />
      <span>{label}</span>
    </div>
    <div className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-white">
      {value}
    </div>
    <div className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums ${muted}`}>
      {children}
    </div>
  </div>
);

const Dot = () => <span className="text-slate-300 dark:text-zinc-600">·</span>;

const SkeletonRows = ({ cols, rows = 4 }) =>
  Array.from({ length: rows }).map((_, r) => (
    <tr key={r}>
      {Array.from({ length: cols }).map((__, c) => (
        <td key={c} className={tdCls}>
          <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-white/[0.06]" />
        </td>
      ))}
    </tr>
  ));

const Modal = ({ title, subtitle, icon: Icon, iconClass, onClose, children }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className={`${card} ap-pop flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden`}
      >
        <div className={`flex shrink-0 items-start justify-between gap-3 border-b px-6 py-4 ${divider}`}>
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-zinc-50">
              {Icon && <Icon size={16} className={iconClass || "text-emerald-600 dark:text-emerald-400"} />}
              <span>{title}</span>
            </h3>
            {subtitle && <p className={`mt-0.5 text-sm ${muted}`}>{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`${btnIcon} cursor-pointer ${focusRing}`}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

const TagFormModal = ({
  title,
  icon,
  nameLabel,
  namePlaceholder,
  descPlaceholder,
  submitLabel,
  savingLabel,
  loading,
  formData,
  setFormData,
  onSubmit,
  onClose,
}) => (
  <Modal title={title} icon={icon} onClose={onClose}>
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className={modalBody}>
        <div>
          <label className={labelCls}>{nameLabel}</label>
          <input
            type="text"
            required
            placeholder={namePlaceholder}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className={`h-10 w-full rounded-lg px-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`}
          />
        </div>

        <div>
          <label className={labelCls}>Description</label>
          <textarea
            rows={3}
            placeholder={descPlaceholder}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className={`w-full rounded-lg px-3 py-2.5 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`}
          />
        </div>

        <div>
          <label className={labelCls}>Colour accent</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              className="h-10 w-12 cursor-pointer rounded-lg bg-transparent p-1 ring-1 ring-slate-200 dark:ring-white/[0.09]"
            />
            <input
              type="text"
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              className={`h-10 flex-1 rounded-lg px-3 font-mono text-sm text-slate-800 dark:text-zinc-200 ${field}`}
            />
          </div>
        </div>
      </div>

      <div className={modalFooter}>
        <button type="button" onClick={onClose} className={`${btnSecondary} cursor-pointer ${focusRing}`}>
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className={`${btnPrimary} cursor-pointer disabled:opacity-60 disabled:pointer-events-none ${focusRing}`}
        >
          {loading ? savingLabel : submitLabel}
        </button>
      </div>
    </form>
  </Modal>
);

const ConfirmModal = ({ title, confirmLabel, loadingLabel, loading, onConfirm, onClose, children }) => (
  <Modal
    title={title}
    icon={AlertTriangle}
    iconClass="text-rose-600 dark:text-rose-400"
    onClose={onClose}
  >
    <div className={modalBody}>
      <p className={`text-sm leading-6 ${muted}`}>{children}</p>
    </div>
    <div className={modalFooter}>
      <button type="button" onClick={onClose} className={`${btnSecondary} cursor-pointer ${focusRing}`}>
        Cancel
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={loading}
        className={`${btnDanger} cursor-pointer disabled:opacity-60 disabled:pointer-events-none ${focusRing}`}
      >
        {loading ? loadingLabel : confirmLabel}
      </button>
    </div>
  </Modal>
);

/* ------------------------------------------------------------------ */

export default function AdminPanel() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState("analytics"); // 'analytics' | 'problems' | 'tags' | 'submissions'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Data states
  const [analytics, setAnalytics] = useState(null);
  const [problems, setProblems] = useState([]);
  const [tags, setTags] = useState([]);

  // Filter states
  const [problemSearch, setProblemSearch] = useState("");
  const [problemDifficulty, setProblemDifficulty] = useState("all");
  const [problemTag, setProblemTag] = useState("all");

  // Tag Manager Modals
  const [isCreateTagOpen, setIsCreateTagOpen] = useState(false);
  const [isEditTagOpen, setIsEditTagOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState(null);
  const [tagFormData, setTagFormData] = useState({ name: "", description: "", color: "#10b981" });

  // Problem Delete Modal
  const [confirmDeleteProblem, setConfirmDeleteProblem] = useState(null);
  const [confirmDeleteTag, setConfirmDeleteTag] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (user && user.role === "admin") {
      fetchAdminData();
    }
  }, [user]);

  const fetchAdminData = async () => {
    setLoading(true);
    setError("");
    try {
      const [analyticsRes, problemsRes, tagsRes] = await Promise.all([
        axiosClient.get("/admin/analytics"),
        axiosClient.get("/problem"),
        axiosClient.get("/tags")
      ]);

      setAnalytics(analyticsRes.data);
      setProblems(Array.isArray(problemsRes.data) ? problemsRes.data : []);
      setTags(Array.isArray(tagsRes.data) ? tagsRes.data : []);
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  };

  const refreshAnalytics = async () => {
    setRefreshing(true);
    try {
      const { data } = await axiosClient.get("/admin/analytics");
      setAnalytics(data);
    } catch (err) {
      setError("Failed to refresh analytics");
    } finally {
      setRefreshing(false);
    }
  };

  // Tag Operations
  const handleCreateTag = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setError("");
    try {
      const { data } = await axiosClient.post("/tags", tagFormData);
      setTags((prev) => [...prev, data.tag]);
      setIsCreateTagOpen(false);
      setTagFormData({ name: "", description: "", color: "#10b981" });
      setSuccess("Tag created successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create tag");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateTag = async (e) => {
    e.preventDefault();
    if (!selectedTag) return;
    setActionLoading(true);
    setError("");
    try {
      const { data } = await axiosClient.put(`/tags/${selectedTag._id}`, tagFormData);
      setTags((prev) => prev.map((t) => (t._id === selectedTag._id ? { ...t, ...data.tag } : t)));
      setIsEditTagOpen(false);
      setSelectedTag(null);
      setSuccess("Tag updated successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update tag");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTag = async () => {
    if (!confirmDeleteTag) return;
    setActionLoading(true);
    setError("");
    try {
      await axiosClient.delete(`/tags/${confirmDeleteTag._id}`);
      setTags((prev) => prev.filter((t) => t._id !== confirmDeleteTag._id));
      setConfirmDeleteTag(null);
      setSuccess("Tag deleted successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete tag");
    } finally {
      setActionLoading(false);
    }
  };

  // Problem Delete Operation
  const handleDeleteProblem = async () => {
    if (!confirmDeleteProblem) return;
    setActionLoading(true);
    setError("");
    try {
      await axiosClient.delete(`/problem/delete/${confirmDeleteProblem._id}`);
      setProblems((prev) => prev.filter((p) => p._id !== confirmDeleteProblem._id));
      setConfirmDeleteProblem(null);
      setSuccess("Problem deleted successfully!");
      setTimeout(() => setSuccess(""), 3000);
      if (analytics) {
        setAnalytics((prev) => ({
          ...prev,
          problems: { ...prev.problems, total: Math.max(0, prev.problems.total - 1) }
        }));
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete problem");
    } finally {
      setActionLoading(false);
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <div className={`min-h-screen ${pageBg} ${pageText} flex items-center justify-center p-6 font-sans`}>
        <div className={`${card} w-full max-w-md p-8 text-center`}>
          <ShieldAlert size={40} className="mx-auto mb-4 text-rose-600 dark:text-rose-400" />
          <h1 className="mb-1 text-xl font-semibold text-slate-900 dark:text-white">Access denied</h1>
          <p className={`mb-6 text-sm leading-6 ${muted}`}>
            You do not possess the administrator privileges required to view the management console.
          </p>
          <button
            type="button"
            onClick={() => navigate("/")}
            className={`${btnPrimary} w-full cursor-pointer ${focusRing}`}
          >
            Return to homepage
          </button>
        </div>
      </div>
    );
  }

  // Filter problems for Problems Hub
  const filteredProblems = problems.filter((prob) => {
    const q = problemSearch.trim().toLowerCase();
    const qNum = q.replace(/^#/, "");
    const matchesSearch =
      !q ||
      (qNum !== "" && String(prob.problemNumber || "").includes(qNum)) ||
      prob.title.toLowerCase().includes(q) ||
      (Array.isArray(prob.tags) && prob.tags.some((t) => t.toLowerCase().includes(q)));

    const matchesDifficulty = problemDifficulty === "all" || prob.difficulty === problemDifficulty;

    const matchesTag =
      problemTag === "all" ||
      (Array.isArray(prob.tags) ? prob.tags.includes(problemTag) : prob.tags === problemTag);

    return matchesSearch && matchesDifficulty && matchesTag;
  });

  const judgeTone =
    analytics?.judge?.status === "healthy"
      ? { text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500 animate-pulse" }
      : analytics?.judge?.status === "degraded"
      ? { text: "text-amber-700 dark:text-amber-400", dot: "bg-amber-500" }
      : { text: "text-rose-700 dark:text-rose-400", dot: "bg-rose-500" };

  const selectCls = "";

  const dateKey = (offsetDays = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const todayKey = dateKey(0);
  const tomorrowKey = dateKey(1);

  const handleSetDailyChallenge = async (prob, targetDate) => {
    const nextDate = prob.dailyChallengeDate === targetDate ? null : targetDate;
    try {
      await axiosClient.put(`/problem/daily/${prob._id}`, { date: nextDate });
      setProblems((prev) =>
        prev.map((p) => {
          if (p._id === prob._id) return { ...p, dailyChallengeDate: nextDate };
          if (nextDate && p.dailyChallengeDate === nextDate) return { ...p, dailyChallengeDate: null };
          return p;
        })
      );
      showToast(
        "success",
        nextDate === todayKey
          ? `"${prob.title}" is now Today's Daily Challenge`
          : nextDate === tomorrowKey
          ? `"${prob.title}" scheduled for Tomorrow's Daily Challenge`
          : `Cleared Daily Challenge schedule for "${prob.title}"`
      );
    } catch (err) {
      showToast("error", err.response?.data?.error || "Failed to update daily challenge");
    }
  };

  return (
    <div className={`h-screen flex flex-col overflow-hidden font-sans ${pageBg} ${pageText}`}>
      <style>{AP_CSS}</style>

      {/* Header */}
      <header
        className={`shrink-0 z-40 w-full h-12 px-4 sm:px-6 flex items-center justify-between gap-4 bg-white dark:bg-[#1a1a1e] border-b ${divider}`}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className={`${btnSecondary} inline-flex items-center gap-1.5 cursor-pointer ${focusRing}`}
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Home</span>
          </button>

          <div className={`h-5 w-px bg-slate-200/70 dark:bg-white/[0.07]`} />

          <div className="flex items-center gap-2.5">
            <BrandLogo to="/problems" />
            <span className={`hidden text-sm sm:inline ${muted}`}>Admin console</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {analytics?.judge && (
            <div className="hidden sm:inline-flex items-center gap-3">
              <div className={`inline-flex items-center gap-2 text-sm font-medium tabular-nums ${judgeTone.text}`}>
                <span className={`size-2 rounded-full ${judgeTone.dot}`} />
                <span className="capitalize">
                  Judge {analytics.judge.status} ({analytics.judge.latencyMs}ms)
                </span>
              </div>
              {analytics.judge.quota && (
                <div
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums ${divider} ${muted}`}
                  title="OnlineCompiler.io monthly API quota"
                >
                  <span>Used:</span>
                  <span className="text-slate-900 dark:text-zinc-100 font-semibold">
                    {analytics.judge.quota.used.toLocaleString()}
                  </span>
                  <span>/</span>
                  <span>{analytics.judge.quota.limit.toLocaleString()}</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    ({analytics.judge.quota.remaining.toLocaleString()} left)
                  </span>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={refreshAnalytics}
            disabled={refreshing}
            className={`${btnIcon} cursor-pointer disabled:opacity-60 ${focusRing}`}
            title="Refresh analytics data"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          </button>

          <ThemeSelector />

          <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Admin</span>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 overflow-y-auto px-4 py-8 sm:px-8">
        <div className="ap-fade mx-auto w-full max-w-[1280px] space-y-6">
          {/* Alerts */}
          {error && (
            <div className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium ring-1 ${toneBad}`}>
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} />
                <span>{error}</span>
              </div>
              <button
                onClick={() => setError("")}
                className={`${btnIcon} cursor-pointer ${focusRing}`}
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {success && (
            <div className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium ring-1 ${toneOk}`}>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} />
                <span>{success}</span>
              </div>
              <button
                onClick={() => setSuccess("")}
                className={`${btnIcon} cursor-pointer ${focusRing}`}
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Page title */}
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Admin console</h1>
            <p className={`mt-1 text-base ${muted}`}>
              Manage problems, tags and review platform activity.
            </p>
          </div>

          {/* KPI summary: one card, hairline-separated */}
          <section className={`${card} overflow-hidden`}>
            <div className="grid grid-cols-1 gap-px bg-slate-200/70 dark:bg-white/[0.07] sm:grid-cols-2 lg:grid-cols-4">
              <StatCell
                icon={FileCode}
                iconClass="text-emerald-600 dark:text-emerald-400"
                label="Total problems"
                value={analytics?.problems?.total ?? problems.length}
              >
                <span className="text-emerald-700 dark:text-emerald-400">
                  {dash(analytics?.problems?.difficulty?.easy)} easy
                </span>
                <Dot />
                <span className="text-amber-700 dark:text-amber-400">
                  {dash(analytics?.problems?.difficulty?.medium)} medium
                </span>
                <Dot />
                <span className="text-rose-700 dark:text-rose-400">
                  {dash(analytics?.problems?.difficulty?.hard)} hard
                </span>
              </StatCell>

              <StatCell
                icon={Users}
                iconClass="text-blue-600 dark:text-blue-400"
                label="Registered users"
                value={dash(analytics?.users?.total)}
              >
                <span>
                  {dash(analytics?.users?.verified)} verified ({dash(analytics?.users?.verifiedPercentage)}%)
                </span>
                <Dot />
                <span>{dash(analytics?.users?.recentSignups)} new (30d)</span>
              </StatCell>

              <StatCell
                icon={TrendingUp}
                iconClass="text-violet-600 dark:text-violet-400"
                label="Total submissions"
                value={dash(analytics?.submissions?.total)}
              >
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  {dash(analytics?.submissions?.acceptanceRate)}%
                </span>
                <span>platform acceptance</span>
              </StatCell>

              <StatCell
                icon={Layers}
                iconClass="text-slate-500 dark:text-zinc-400"
                label="Active tags"
                value={tags.length}
              >
                <span>Up to 5 tags per problem</span>
              </StatCell>
            </div>
          </section>

          {/* Tab navigation */}
          <section className={`flex flex-col items-start justify-between gap-3 border-b sm:flex-row sm:items-center ${divider}`}>
            <div className="ap-noscroll flex max-w-full items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab("analytics")}
                className={tabClass(activeTab === "analytics")}
              >
                <BarChart3 size={15} />
                <span>Overview & analytics</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("problems")}
                className={tabClass(activeTab === "problems")}
              >
                <Code2 size={15} />
                <span>Problems hub</span>
                <span className={`text-sm tabular-nums ${muted}`}>{problems.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("tags")}
                className={tabClass(activeTab === "tags")}
              >
                <TagIcon size={15} />
                <span>Tags manager</span>
                <span className={`text-sm tabular-nums ${muted}`}>{tags.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("submissions")}
                className={tabClass(activeTab === "submissions")}
              >
                <History size={15} />
                <span>Live submissions</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate("/admin/create")}
              className={`${btnPrimary} mb-2 inline-flex w-full items-center justify-center gap-1.5 cursor-pointer sm:mb-0 sm:w-auto ${focusRing}`}
            >
              <PlusCircle size={16} />
              <span>New problem</span>
            </button>
          </section>

          {/* ───────────── TAB 1: OVERVIEW & ANALYTICS ───────────── */}
          {activeTab === "analytics" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Verdict distribution */}
                <div className={`${card} p-6`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className={sectionTitle}>Submissions verdict breakdown</h3>
                      <p className={`mt-0.5 text-sm ${muted}`}>Share of all submissions by outcome.</p>
                    </div>
                    <span className={`text-sm tabular-nums ${muted}`}>
                      Total: {analytics?.submissions?.total ?? 0}
                    </span>
                  </div>

                  <div className="mt-5 space-y-4">
                    {[
                      { label: "Accepted", key: "Accepted", color: "bg-emerald-500" },
                      { label: "Wrong Answer", key: "Wrong Answer", color: "bg-rose-500" },
                      { label: "Time Limit Exceeded", key: "Time Limit Exceeded", color: "bg-amber-500" },
                      { label: "Runtime Error", key: "Runtime Error", color: "bg-slate-500" },
                      { label: "Compile Error", key: "Compile Error", color: "bg-slate-400" },
                    ].map((verdict) => {
                      const count = analytics?.submissions?.verdicts?.[verdict.key] || 0;
                      const total = analytics?.submissions?.total || 1;
                      const percent = Math.round((count / total) * 100);

                      return (
                        <div key={verdict.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-zinc-300">
                              <span className={`size-2 rounded-full ${verdict.color}`} />
                              {verdict.label}
                            </span>
                            <span className={`tabular-nums ${muted}`}>
                              {count} ({percent}%)
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-md bg-slate-100 dark:bg-white/[0.06]">
                            <div
                              className={`h-full rounded-md ${verdict.color} transition-[width] duration-700`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Language popularity */}
                <div className={`${card} p-6`}>
                  <div>
                    <h3 className={sectionTitle}>Language popularity</h3>
                    <p className={`mt-0.5 text-sm ${muted}`}>Submission count and share per language.</p>
                  </div>

                  <div className={`mt-3 divide-y ${rowDivide}`}>
                    {[
                      { lang: "cpp", name: "C++ (C++17)" },
                      { lang: "java", name: "Java (17)" },
                      { lang: "python", name: "Python (3)" },
                      { lang: "javascript", name: "JavaScript" },
                    ].map((item) => {
                      const count = analytics?.submissions?.languages?.[item.lang] || 0;
                      const total = analytics?.submissions?.total || 1;
                      const pct = Math.round((count / total) * 100);

                      return (
                        <div key={item.lang} className="flex items-center gap-4 py-3.5">
                          <span className="w-32 shrink-0 text-sm font-medium text-slate-800 dark:text-zinc-200">
                            {item.name}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-md bg-slate-100 dark:bg-white/[0.06]">
                            <div
                              className="h-full rounded-md bg-emerald-500 transition-[width] duration-700"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className={`w-20 shrink-0 text-right text-sm tabular-nums ${muted}`}>
                            {count} · {pct}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Tag coverage */}
              <div className={`${card} p-6`}>
                <div>
                  <h3 className={sectionTitle}>Problem tag coverage</h3>
                  <p className={`mt-0.5 text-sm ${muted}`}>Number of problems using each tag.</p>
                </div>

                {tags.length === 0 ? (
                  <p className={`mt-4 text-sm ${muted}`}>No tags created yet.</p>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
                    {tags.map((t) => (
                      <div key={t._id} className="inline-flex items-center gap-2 text-sm">
                        <span className="size-2 rounded-full" style={{ backgroundColor: t.color || "#10b981" }} />
                        <span className="font-medium capitalize text-slate-800 dark:text-zinc-200">{t.name}</span>
                        <span className={`tabular-nums ${muted}`}>{t.problemCount || 0}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ───────────── TAB 2: PROBLEMS HUB ───────────── */}
          {activeTab === "problems" && (
            <section className={card}>
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6">
                <div className="flex items-center gap-2">
                  <h3 className={sectionTitle}>Problems</h3>
                  <span className={`text-sm tabular-nums ${muted}`}>{filteredProblems.length}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate("/admin/create?daily=tomorrow")}
                    className={`${btnSecondary} inline-flex items-center gap-1.5 cursor-pointer ${focusRing}`}
                  >
                    <CalendarPlus size={15} className="text-emerald-600 dark:text-emerald-400" />
                    <span>New daily challenge</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/admin/create")}
                    className={`${btnPrimary} inline-flex items-center gap-1.5 cursor-pointer ${focusRing}`}
                  >
                    <Plus size={15} />
                    <span>Create problem</span>
                  </button>
                </div>
              </div>

              {/* Filter bar */}
              <div className="flex flex-col items-stretch justify-between gap-3 px-6 pb-5 pt-4 sm:flex-row sm:items-center">
                <div className="relative w-full sm:w-72">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
                  />
                  <input
                    type="text"
                    placeholder="Search problem or tag..."
                    value={problemSearch}
                    onChange={(e) => setProblemSearch(e.target.value)}
                    className={`h-9 w-full rounded-lg pl-9 pr-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`}
                  />
                </div>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <select
                    value={problemDifficulty}
                    onChange={(e) => setProblemDifficulty(e.target.value)}
                    className={`${selectCls} flex-1 sm:flex-none`}
                  >
                    <option value="all" className="bg-white dark:bg-[#1f1f23]">All difficulties</option>
                    <option value="easy" className="bg-white dark:bg-[#1f1f23]">Easy</option>
                    <option value="medium" className="bg-white dark:bg-[#1f1f23]">Medium</option>
                    <option value="hard" className="bg-white dark:bg-[#1f1f23]">Hard</option>
                  </select>

                  <select
                    value={problemTag}
                    onChange={(e) => setProblemTag(e.target.value)}
                    className={`${selectCls} flex-1 capitalize sm:flex-none`}
                  >
                    <option value="all" className="bg-white dark:bg-[#1f1f23]">All tags</option>
                    {tags.map((t) => (
                      <option key={t._id} value={t.name} className="bg-white dark:bg-[#1f1f23]">
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className={`border-y ${divider}`}>
                      <th className={`${thCls} w-16`}>#</th>
                      <th className={thCls}>Title</th>
                      <th className={thCls}>Difficulty</th>
                      <th className={thCls}>Tags</th>
                      <th className={`${thCls} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${rowDivide}`}>
                    {loading ? (
                      <SkeletonRows cols={5} />
                    ) : filteredProblems.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={`px-6 py-12 text-center text-sm ${muted}`}>
                          No problems match your current criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredProblems.map((prob) => {
                        const tagList = Array.isArray(prob.tags)
                          ? prob.tags
                          : typeof prob.tags === "string"
                          ? prob.tags.split(",").map((t) => t.trim())
                          : [];

                        return (
                          <tr key={prob._id} className={rowHover}>
                            <td className={`${tdCls} font-semibold tabular-nums ${muted}`}>
                              {prob.problemNumber ?? "—"}
                            </td>
                            <td className={tdCls}>
                              <div className="flex flex-wrap items-center gap-2 text-base font-medium text-slate-900 dark:text-zinc-100">
                                <span>{prob.title}</span>
                                <Link
                                  to={`/problem/${prob._id}`}
                                  target="_blank"
                                  className={`rounded ${muted} hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors ${focusRing}`}
                                  title="Open problem preview"
                                >
                                  <ExternalLink size={14} />
                                </Link>
                                {prob.dailyChallengeDate === todayKey && (
                                  <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-500/25">
                                    Today's daily
                                  </span>
                                )}
                                {prob.dailyChallengeDate === tomorrowKey && (
                                  <span className="rounded-md bg-amber-500/12 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400 ring-1 ring-amber-500/25">
                                    Next day's daily
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className={tdCls}>
                              <DifficultyLabel difficulty={prob.difficulty} />
                            </td>
                            <td className={tdCls}>
                              <div className="flex items-center gap-2">
                                <TagOverflow tags={tagList} />
                              </div>
                            </td>
                            <td className={`${tdCls} text-right`}>
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleSetDailyChallenge(prob, todayKey)}
                                  className={`${btnIcon} cursor-pointer ${focusRing} ${
                                    prob.dailyChallengeDate === todayKey
                                      ? "!text-emerald-600 dark:!text-emerald-400 bg-emerald-500/10"
                                      : ""
                                  }`}
                                  title={
                                    prob.dailyChallengeDate === todayKey
                                      ? "Clear Today's Daily Challenge"
                                      : "Set as Today's Daily Challenge"
                                  }
                                >
                                  <Calendar size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetDailyChallenge(prob, tomorrowKey)}
                                  className={`${btnIcon} cursor-pointer ${focusRing} ${
                                    prob.dailyChallengeDate === tomorrowKey
                                      ? "!text-amber-600 dark:!text-amber-400 bg-amber-500/10"
                                      : ""
                                  }`}
                                  title={
                                    prob.dailyChallengeDate === tomorrowKey
                                      ? "Clear Next Day's Daily Challenge"
                                      : "Schedule for Next Day's Daily Challenge"
                                  }
                                >
                                  <CalendarPlus size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/admin/update?id=${prob._id}`)}
                                  className={`${btnIcon} cursor-pointer ${focusRing}`}
                                  title="Edit problem"
                                >
                                  <Edit3 size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProblem(prob)}
                                  className={`${btnIcon} hover:!text-rose-600 dark:hover:!text-rose-400 cursor-pointer ${focusRing}`}
                                  title="Delete problem"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ───────────── TAB 3: TAGS MANAGER ───────────── */}
          {activeTab === "tags" && (
            <section className={card}>
              <div className={`flex items-center justify-between gap-4 border-b px-6 py-5 ${divider}`}>
                <div>
                  <h3 className={sectionTitle}>System tag registry</h3>
                  <p className={`mt-0.5 text-sm ${muted}`}>
                    Algorithmic categories available for problems (problems support up to 5 tags).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTagFormData({ name: "", description: "", color: "#10b981" });
                    setIsCreateTagOpen(true);
                  }}
                  className={`${btnPrimary} inline-flex shrink-0 items-center gap-1.5 cursor-pointer ${focusRing}`}
                >
                  <Plus size={16} />
                  <span>Create tag</span>
                </button>
              </div>

              {tags.length === 0 ? (
                <p className={`px-6 py-12 text-center text-sm ${muted}`}>No tags created yet.</p>
              ) : (
                <div className={`divide-y ${rowDivide}`}>
                  {tags.map((t) => (
                    <div key={t._id} className={`flex items-center gap-4 px-6 py-4 ${rowHover}`}>
                      <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: t.color || "#10b981" }} />

                      <div className="min-w-0 flex-1">
                        <h4 className="text-base font-medium capitalize text-slate-900 dark:text-zinc-100">
                          {t.name}
                        </h4>
                        <p className={`line-clamp-1 text-sm ${muted}`}>
                          {t.description || "No description provided."}
                        </p>
                      </div>

                      <span className={`hidden shrink-0 text-sm tabular-nums sm:block ${muted}`}>
                        {t.problemCount || 0} problems
                      </span>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTag(t);
                            setTagFormData({
                              name: t.name,
                              description: t.description || "",
                              color: t.color || "#10b981",
                            });
                            setIsEditTagOpen(true);
                          }}
                          className={`${btnIcon} cursor-pointer ${focusRing}`}
                          title="Edit tag"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTag(t)}
                          className={`${btnIcon} hover:!text-rose-600 dark:hover:!text-rose-400 cursor-pointer ${focusRing}`}
                          title="Delete tag"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ───────────── TAB 4: REAL-TIME SUBMISSIONS ───────────── */}
          {activeTab === "submissions" && (
            <section className={card}>
              <div className="flex items-center justify-between gap-4 px-6 py-5">
                <div>
                  <h3 className={sectionTitle}>Recent platform activity</h3>
                  <p className={`mt-0.5 text-sm ${muted}`}>Live execution feed across all algorithm problems.</p>
                </div>
                <button
                  type="button"
                  onClick={refreshAnalytics}
                  className={`${btnSecondary} inline-flex shrink-0 items-center gap-1.5 cursor-pointer ${focusRing}`}
                >
                  <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className={`border-y ${divider}`}>
                      <th className={thCls}>User</th>
                      <th className={thCls}>Problem</th>
                      <th className={thCls}>Verdict</th>
                      <th className={thCls}>Language</th>
                      <th className={thCls}>Runtime</th>
                      <th className={`${thCls} text-right`}>Details</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${rowDivide}`}>
                    {loading ? (
                      <SkeletonRows cols={6} />
                    ) : analytics?.recentActivity?.submissions?.length === 0 ? (
                      <tr>
                        <td colSpan={6} className={`px-6 py-12 text-center text-sm ${muted}`}>
                          No recent submissions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      analytics?.recentActivity?.submissions?.map((sub) => {
                        const accepted = sub.status === "accepted" || sub.verdict === "Accepted";
                        return (
                          <tr key={sub._id} className={rowHover}>
                            <td className={tdCls}>
                              <div className="flex items-center gap-2.5">
                                {sub.userId?.avatar ? (
                                  <img
                                    src={sub.userId.avatar}
                                    alt="avatar"
                                    className="size-7 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="grid size-7 place-items-center rounded-full bg-emerald-500/15 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                                    {(sub.userId?.name || "U")[0]}
                                  </div>
                                )}
                                <span className="text-base font-medium text-slate-900 dark:text-zinc-100">
                                  {sub.userId?.username || sub.userId?.name || "Anonymous"}
                                </span>
                              </div>
                            </td>
                            <td className={tdCls}>
                              <span className="text-base text-slate-800 dark:text-zinc-200">
                                {sub.problemId?.title || "Problem"}
                              </span>
                            </td>
                            <td className={tdCls}>
                              <span
                                className={`inline-flex items-center gap-2 text-sm font-medium ${
                                  accepted
                                    ? "text-emerald-700 dark:text-emerald-400"
                                    : "text-rose-700 dark:text-rose-400"
                                }`}
                              >
                                <span className={`size-1.5 rounded-full ${accepted ? "bg-emerald-500" : "bg-rose-500"}`} />
                                {sub.verdict || sub.status}
                              </span>
                            </td>
                            <td className={`${tdCls} text-sm text-slate-700 dark:text-zinc-300`}>{sub.language}</td>
                            <td className={`${tdCls} text-sm tabular-nums ${muted}`}>
                              {sub.runtime != null ? `${sub.runtime} ms` : "—"}
                            </td>
                            <td className={`${tdCls} text-right`}>
                              <Link
                                to={`/submissions/${sub._id}`}
                                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 transition-colors ${focusRing}`}
                              >
                                Inspect
                                <ChevronRight size={14} />
                              </Link>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* ───────────── MODALS ───────────── */}
      {isCreateTagOpen && (
        <TagFormModal
          title="Create new algorithmic tag"
          icon={TagIcon}
          nameLabel="Tag name"
          namePlaceholder="e.g. dynamic-programming"
          descPlaceholder="Explain the pattern or data structure..."
          submitLabel="Create tag"
          savingLabel="Saving..."
          loading={actionLoading}
          formData={tagFormData}
          setFormData={setTagFormData}
          onSubmit={handleCreateTag}
          onClose={() => setIsCreateTagOpen(false)}
        />
      )}

      {isEditTagOpen && selectedTag && (
        <TagFormModal
          title={`Edit tag: ${selectedTag.name}`}
          icon={Edit3}
          nameLabel="Tag name (cascades to all problems)"
          submitLabel="Update tag"
          savingLabel="Saving..."
          loading={actionLoading}
          formData={tagFormData}
          setFormData={setTagFormData}
          onSubmit={handleUpdateTag}
          onClose={() => setIsEditTagOpen(false)}
        />
      )}

      {confirmDeleteProblem && (
        <ConfirmModal
          title="Delete problem"
          confirmLabel="Confirm delete"
          loadingLabel="Deleting..."
          loading={actionLoading}
          onConfirm={handleDeleteProblem}
          onClose={() => setConfirmDeleteProblem(null)}
        >
          Are you sure you want to permanently delete{" "}
          <strong className="font-semibold text-slate-900 dark:text-zinc-100">"{confirmDeleteProblem.title}"</strong>?
          All associated test cases and problem data will be removed.
        </ConfirmModal>
      )}

      {confirmDeleteTag && (
        <ConfirmModal
          title={`Delete tag "${confirmDeleteTag.name}"`}
          confirmLabel="Confirm delete"
          loadingLabel="Deleting..."
          loading={actionLoading}
          onConfirm={handleDeleteTag}
          onClose={() => setConfirmDeleteTag(null)}
        >
          Deleting this tag will also pull it from all {confirmDeleteTag.problemCount || 0} problems currently using it.
        </ConfirmModal>
      )}
    </div>
  );
}