import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import axiosClient from "../utils/axiosClient";

const PAGE_SIZE = 15;
const STORAGE_FAVORITES_KEY = "kunaicode_favorites";

const CORE_TOPICS = [
  "Array",
  "String",
  "Hash Table",
  "Linked List",
  "Tree",
  "Graph",
  "Binary Search",
  "Dynamic Programming",
  "Sorting",
  "Math",
];
// Longest first, so "Binary Search Tree" lands in "Binary Search" rather than "Tree"
const CORE_BY_LENGTH = [...CORE_TOPICS].sort((a, b) => b.length - a.length);

const DIFFICULTY_RANK = { easy: 1, medium: 2, hard: 3 };
// Sensible starting direction for each sort key
const DEFAULT_ORDER = { recent: "desc", title: "asc", difficulty: "asc" };

const toTagList = (tags) =>
  (Array.isArray(tags) ? tags : typeof tags === "string" ? tags.split(",") : [])
    .map((t) => String(t).trim())
    .filter(Boolean);

// One rule used by BOTH the topic counts and the topic filter, so they always agree
const bucketOf = (rawTag) => {
  const lower = rawTag.toLowerCase();
  for (const core of CORE_BY_LENGTH) {
    const c = core.toLowerCase();
    if (lower.includes(c) || (lower.length >= 4 && c.includes(lower))) {
      return { key: c, name: core };
    }
  }
  return { key: lower, name: rawTag.charAt(0).toUpperCase() + rawTag.slice(1) };
};

const bucketKeys = (problem) => new Set(toTagList(problem.tags).map((t) => bucketOf(t).key));

export function useInfiniteProblems() {
  const [allProblems, setAllProblems] = useState([]);
  const [solvedSet, setSolvedSet] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Filters & sorting
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [difficulty, setDifficulty] = useState("all");
  const [selectedTag, setSelectedTag] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState("recent");
  const [sortOrder, setSortOrder] = useState("desc");

  // Infinite scroll
  const [page, setPage] = useState(1);
  const observerRef = useRef(null);
  const sentinelNodeRef = useRef(null);

  // Favorites (kept in this browser)
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FAVORITES_KEY);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FAVORITES_KEY, JSON.stringify(Array.from(favorites)));
    } catch (e) {
      console.error("Failed to save favorites to localStorage", e);
    }
  }, [favorites]);

  const toggleFavorite = useCallback((problemId) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(problemId)) next.delete(problemId);
      else next.add(problemId);
      return next;
    });
  }, []);

  // Picking a sort key also picks its natural direction
  const changeSortBy = useCallback((key) => {
    setSortBy(key);
    setSortOrder(DEFAULT_ORDER[key] ?? "asc");
  }, []);

  const toggleSortOrder = useCallback(() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc")), []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch problems + the user's solved problems
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setLoading(true);
      setError(null);

      const [probsRes, solvedRes] = await Promise.allSettled([
        axiosClient.get("/problem"),
        axiosClient.get("/problem/user/solved"),
      ]);
      if (!isMounted) return;

      if (probsRes.status === "fulfilled" && Array.isArray(probsRes.value?.data)) {
        setAllProblems(probsRes.value.data);
      } else {
        setAllProblems([]);
        const reason = probsRes.status === "rejected" ? probsRes.reason : null;
        setError(reason?.response?.data?.message || reason?.message || "Failed to load problems");
      }

      // Solved list is optional (e.g. signed-out visitors)
      if (solvedRes.status === "fulfilled" && Array.isArray(solvedRes.value?.data)) {
        setSolvedSet(new Set(solvedRes.value.data.map((p) => p._id)));
      }

      setLoading(false);
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  // Topic stats (total + solved per topic)
  const tagsStats = useMemo(() => {
    const statsMap = new Map();
    CORE_TOPICS.forEach((topic) => {
      statsMap.set(topic.toLowerCase(), { name: topic, total: 0, solved: 0 });
    });

    allProblems.forEach((prob) => {
      const isSolved = solvedSet.has(prob._id);
      // Count each problem once per topic, even if it has several tags in it
      const seen = new Set();
      toTagList(prob.tags).forEach((rawTag) => {
        const { key, name } = bucketOf(rawTag);
        if (seen.has(key)) return;
        seen.add(key);

        if (!statsMap.has(key)) statsMap.set(key, { name, total: 0, solved: 0 });
        const entry = statsMap.get(key);
        entry.total += 1;
        if (isSolved) entry.solved += 1;
      });
    });

    return Array.from(statsMap.values()).filter((item) => item.total > 0 || CORE_TOPICS.includes(item.name));
  }, [allProblems, solvedSet]);

  // Filtered & sorted master list
  const filteredProblems = useMemo(() => {
    let result = [...allProblems];

    // 1. Search
    const q = debouncedSearch.toLowerCase().trim();
    if (q) {
      const qNum = q.replace(/^#/, "");
      result = result.filter((p) => {
        const numMatch = qNum !== "" && String(p.problemNumber || "").includes(qNum);
        const titleMatch = (p.title || "").toLowerCase().includes(q);
        const tagMatch = toTagList(p.tags).join(" ").toLowerCase().includes(q);
        const diffMatch = (p.difficulty || "").toLowerCase() === q;
        return numMatch || titleMatch || tagMatch || diffMatch;
      });
    }

    // 2. Difficulty
    if (difficulty !== "all") {
      result = result.filter((p) => (p.difficulty || "").toLowerCase() === difficulty.toLowerCase());
    }

    // 3. Topic (same rule as the counts)
    if (selectedTag) {
      const key = bucketOf(selectedTag.trim()).key;
      result = result.filter((p) => bucketKeys(p).has(key));
    }

    // 4. Favorites
    if (favoritesOnly) {
      result = result.filter((p) => favorites.has(p._id));
    }

    // 5. Sorting: comparators are natural-ascending, sortOrder flips them
    const rank = (p) => DIFFICULTY_RANK[(p.difficulty || "").toLowerCase()] ?? 2;
    result.sort((a, b) => {
      let c;
      if (sortBy === "title") {
        c = (a.title || "").localeCompare(b.title || "", undefined, { sensitivity: "base", numeric: true });
      } else if (sortBy === "difficulty") {
        c = rank(a) - rank(b);
      } else {
        c = new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      }
      if (c === 0) c = (a.title || "").localeCompare(b.title || "");
      return sortOrder === "asc" ? c : -c;
    });

    return result;
  }, [allProblems, debouncedSearch, difficulty, selectedTag, favoritesOnly, favorites, sortBy, sortOrder]);

  // Back to the first page whenever the list changes shape
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, difficulty, selectedTag, favoritesOnly, sortBy, sortOrder]);

  const visibleProblems = useMemo(() => filteredProblems.slice(0, page * PAGE_SIZE), [filteredProblems, page]);
  const hasMore = visibleProblems.length < filteredProblems.length;

  const hasMoreRef = useRef(hasMore);
  hasMoreRef.current = hasMore;

  // Stable callback ref: one observer for the sentinel
  const sentinelRef = useCallback((node) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    sentinelNodeRef.current = node;
    if (!node) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreRef.current) setPage((p) => p + 1);
      },
      { rootMargin: "300px" }
    );
    observerRef.current.observe(node);
  }, []);

  // If the sentinel is still on screen after a page was added (tall screens, short lists),
  // observe it again so the next page loads too.
  useEffect(() => {
    const node = sentinelNodeRef.current;
    const obs = observerRef.current;
    if (node && obs && hasMore) {
      obs.unobserve(node);
      obs.observe(node);
    }
  }, [visibleProblems.length, hasMore]);

  useEffect(() => () => observerRef.current?.disconnect(), []);

  const resetFilters = useCallback(() => {
    setSearch("");
    setDebouncedSearch("");
    setDifficulty("all");
    setSelectedTag("");
    setFavoritesOnly(false);
    setSortBy("recent");
    setSortOrder("desc");
  }, []);

  return {
    allProblems,
    solvedSet,
    visibleProblems,
    totalFilteredCount: filteredProblems.length,
    loading,
    error,
    reload,
    hasMore,
    sentinelRef,
    search,
    setSearch,
    difficulty,
    setDifficulty,
    selectedTag,
    setSelectedTag,
    favoritesOnly,
    setFavoritesOnly,
    sortBy,
    setSortBy: changeSortBy,
    sortOrder,
    toggleSortOrder,
    resetFilters,
    tagsStats,
    favorites,
    toggleFavorite,
  };
}