import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../utils/axiosClient";
import { Trash2, Search } from "lucide-react";
import {
  AdminPage,
  Notice,
  ConfirmModal,
  DifficultyLabel,
  btnDangerSoft,
  rowHover,
} from "../components/admin/AdminKit";
import { TagOverflow } from "../components/problem/TagOverflow";
import { card, rowDivide, muted, sectionTitle, field, focusRing } from "../utils/ui";

export default function DeleteProblem() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [problems, setProblems] = useState([]);
  const [search, setSearch] = useState("");
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    fetchProblems();
  }, []);

  const fetchProblems = async () => {
    setFetching(true);
    try {
      const { data } = await axiosClient.get("/problem");
      setProblems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError("Failed to fetch problems");
    } finally {
      setFetching(false);
    }
  };

  const handleDelete = async (problemId) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await axiosClient.delete(`/problem/delete/${problemId}`);
      setSuccess("Problem deleted successfully!");
      setProblems((prev) => prev.filter((p) => p._id !== problemId));
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data || "Failed to delete problem");
    } finally {
      setLoading(false);
      setConfirmDelete(null);
    }
  };

  const filteredProblems = problems.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminPage
      title="Delete problem"
      subtitle="Permanently purge problems and their associated test cases from the database."
      onBack={() => navigate("/admin")}
      maxWidth="max-w-4xl"
    >
      {error && <Notice tone="error">{error}</Notice>}
      {success && <Notice tone="success">{success}</Notice>}

      <section className={`${card} overflow-hidden`}>
        <div className="flex flex-col items-stretch justify-between gap-3 px-6 py-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <h3 className={sectionTitle}>Problems</h3>
            <span className={`text-sm tabular-nums ${muted}`}>{filteredProblems.length}</span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
            />
            <input
              type="text"
              placeholder="Search problem..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`h-9 w-full rounded-lg pl-9 pr-3 text-sm text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 ${field}`}
            />
          </div>
        </div>

        {fetching ? (
          <div className={`divide-y border-t border-slate-200/70 dark:border-white/[0.07] ${rowDivide}`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-2 px-6 py-4">
                <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-white/[0.06]" />
                <div className="h-3 w-1/5 animate-pulse rounded bg-slate-100 dark:bg-white/[0.06]" />
              </div>
            ))}
          </div>
        ) : filteredProblems.length === 0 ? (
          <div className={`border-t border-slate-200/70 px-6 py-14 text-center text-sm dark:border-white/[0.07] ${muted}`}>
            No problems match your search.
          </div>
        ) : (
          <div className={`divide-y border-t border-slate-200/70 dark:border-white/[0.07] ${rowDivide}`}>
            {filteredProblems.map((problem) => {
              const tagList = Array.isArray(problem.tags)
                ? problem.tags
                : typeof problem.tags === "string"
                ? problem.tags.split(",").map((t) => t.trim())
                : [];

              return (
                <div
                  key={problem._id}
                  className={`flex items-center justify-between gap-4 px-6 py-4 ${rowHover}`}
                >
                  <div className="min-w-0 space-y-1">
                    <h3 className="truncate text-base font-medium text-slate-900 dark:text-zinc-100">
                      {problem.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3">
                      <DifficultyLabel difficulty={problem.difficulty} />
                      <div className="flex items-center gap-2">
                        <TagOverflow tags={tagList} />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(problem)}
                    className={`${btnDangerSoft} shrink-0 cursor-pointer ${focusRing}`}
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {confirmDelete && (
        <ConfirmModal
          title="Confirm deletion"
          confirmLabel="Confirm delete"
          loadingLabel="Deleting..."
          loading={loading}
          onConfirm={() => handleDelete(confirmDelete._id)}
          onClose={() => setConfirmDelete(null)}
        >
          Are you sure you want to permanently delete{" "}
          <strong className="font-semibold text-slate-900 dark:text-zinc-100">"{confirmDelete.title}"</strong>? This
          action cannot be reversed.
        </ConfirmModal>
      )}
    </AdminPage>
  );
}