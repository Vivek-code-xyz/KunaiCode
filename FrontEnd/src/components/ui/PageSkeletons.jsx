import { card, divider, pageBg } from "../../utils/ui";

export const Skel = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-lg bg-slate-200/80 dark:bg-white/[0.07] ${className}`}
  />
);

export function ProblemPageSkeleton() {
  return (
    <div className={`h-screen overflow-hidden ${pageBg} flex flex-col`}>
      {/* Top Bar */}
      <div className={`shrink-0 h-12 px-4 sm:px-6 flex items-center justify-between border-b ${divider} bg-white/90 dark:bg-[#1a1a1e]/90`}>
        <div className="flex items-center gap-6">
          <Skel className="h-6 w-28" />
          <div className="hidden md:flex items-center gap-3">
            <Skel className="h-4 w-12" />
            <Skel className="h-4 w-14" />
            <Skel className="h-4 w-16" />
            <Skel className="h-4 w-20" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Skel className="h-6 w-16 rounded-lg" />
          <Skel className="size-8 rounded-lg" />
          <Skel className="size-8 rounded-full" />
        </div>
      </div>

      {/* Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row gap-2.5 p-2.5 overflow-hidden">
        {/* Left Panel */}
        <div className={`${card} w-full lg:w-[40%] h-full p-5 flex flex-col gap-5 overflow-hidden`}>
          <div className="flex items-center gap-2 border-b pb-3 border-slate-200/60 dark:border-white/[0.06]">
            <Skel className="h-6 w-24" />
            <Skel className="h-6 w-20" />
            <Skel className="h-6 w-20" />
            <Skel className="h-6 w-14" />
          </div>
          <div className="space-y-3">
            <Skel className="h-8 w-3/4" />
            <div className="flex items-center gap-2">
              <Skel className="h-5 w-16 rounded-full" />
              <Skel className="h-5 w-20 rounded-full" />
              <Skel className="h-5 w-16 rounded-full" />
            </div>
          </div>
          <div className="space-y-2.5 pt-2">
            <Skel className="h-4 w-full" />
            <Skel className="h-4 w-11/12" />
            <Skel className="h-4 w-4/5" />
            <Skel className="h-4 w-10/12" />
          </div>
          <div className="rounded-xl border border-slate-200/60 dark:border-white/[0.06] p-4 space-y-2.5 mt-2">
            <Skel className="h-4 w-24" />
            <Skel className="h-4 w-3/4" />
            <Skel className="h-4 w-1/2" />
            <Skel className="h-4 w-5/6" />
          </div>
        </div>

        {/* Right Panel */}
        <div className="flex-1 h-full flex flex-col gap-2.5 overflow-hidden">
          <div className={`${card} flex-1 flex flex-col overflow-hidden`}>
            <div className={`px-4 py-2.5 flex items-center justify-between border-b ${divider}`}>
              <div className="flex items-center gap-2.5">
                <Skel className="h-9 w-28 rounded-lg" />
                <Skel className="hidden sm:block h-9 w-28 rounded-xl" />
              </div>
              <div className="flex items-center gap-2">
                <Skel className="h-9 w-28 rounded-lg" />
                <Skel className="h-9 w-24 rounded-lg" />
              </div>
            </div>
            <div className="flex-1 p-5 space-y-3">
              <Skel className="h-4 w-48" />
              <Skel className="h-4 w-64 ml-4" />
              <Skel className="h-4 w-56 ml-8" />
              <Skel className="h-4 w-72 ml-8" />
              <Skel className="h-4 w-44 ml-8" />
              <Skel className="h-4 w-32 ml-4" />
              <Skel className="h-4 w-12" />
            </div>
          </div>

          <div className={`${card} h-44 p-4 space-y-3 shrink-0`}>
            <div className="flex items-center gap-3">
              <Skel className="h-5 w-24" />
              <Skel className="h-5 w-20" />
            </div>
            <div className="flex gap-3">
              <Skel className="h-24 w-28 rounded-xl" />
              <Skel className="h-24 flex-1 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-[#f3f4f7] dark:bg-[#111114] px-4 sm:px-8 py-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Banner & Identity Card */}
        <div className={`${card} overflow-hidden`}>
          <Skel className="h-32 w-full rounded-none" />
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Skel className="size-20 rounded-full shrink-0" />
              <div className="space-y-2">
                <Skel className="h-6 w-44" />
                <Skel className="h-4 w-28" />
                <Skel className="h-3.5 w-64" />
              </div>
            </div>
            <Skel className="h-9 w-28 rounded-xl" />
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${card} p-5 space-y-2.5`}>
              <Skel className="h-3.5 w-24" />
              <Skel className="h-7 w-16" />
              <Skel className="h-3 w-20" />
            </div>
          ))}
        </div>

        {/* Activity Heatmap Card */}
        <div className={`${card} p-6 space-y-4`}>
          <div className="flex items-center justify-between">
            <Skel className="h-5 w-40" />
            <Skel className="h-5 w-24" />
          </div>
          <Skel className="h-28 w-full rounded-xl" />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`${card} p-6 space-y-4`}>
            <Skel className="h-5 w-36" />
            <Skel className="h-44 w-full rounded-xl" />
          </div>
          <div className={`${card} p-6 space-y-4`}>
            <Skel className="h-5 w-36" />
            <div className="flex items-center justify-center h-44">
              <Skel className="size-32 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SubmissionDetailsSkeleton() {
  return (
    <div className="min-h-screen bg-[#f6f7f9] dark:bg-[#141417] px-4 sm:px-8 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Skel className="h-5 w-40" />
          <Skel className="h-8 w-28 rounded-lg" />
        </div>

        {/* Verdict Summary Card */}
        <div className={`${card} p-6 space-y-5`}>
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skel className="h-7 w-36" />
              <Skel className="h-4 w-56" />
            </div>
            <Skel className="h-8 w-24 rounded-full" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl bg-slate-50 dark:bg-white/[0.03] p-4 space-y-2">
                <Skel className="h-3 w-16" />
                <Skel className="h-6 w-20" />
              </div>
            ))}
          </div>
        </div>

        {/* Test Cases Card */}
        <div className={`${card} p-6 space-y-4`}>
          <div className="flex items-center justify-between">
            <Skel className="h-5 w-32" />
            <Skel className="h-4 w-16" />
          </div>
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <Skel key={i} className="h-11 w-full rounded-xl" />
            ))}
          </div>
        </div>

        {/* Source Code Card */}
        <div className={`${card} overflow-hidden`}>
          <div className={`px-6 py-4 flex items-center justify-between border-b ${divider}`}>
            <Skel className="h-5 w-28" />
            <Skel className="h-8 w-20 rounded-lg" />
          </div>
          <div className="p-6 space-y-2.5">
            <Skel className="h-4 w-48" />
            <Skel className="h-4 w-72" />
            <Skel className="h-4 w-64" />
            <Skel className="h-4 w-52" />
            <Skel className="h-4 w-40" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HomepageHeroSkeleton() {
  return (
    <div className={`${card} p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6`}>
      <div className="space-y-3 flex-1">
        <Skel className="h-5 w-32 rounded-full" />
        <Skel className="h-7 w-64" />
        <Skel className="h-4 w-80 max-w-full" />
        <Skel className="h-9 w-36 rounded-xl mt-2" />
      </div>
      <Skel className="h-24 w-full lg:w-64 rounded-2xl shrink-0" />
    </div>
  );
}

export function HomepageTableRowsSkeleton({ rows = 6 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i}>
      <td className="py-4 px-4"><Skel className="h-4 w-6" /></td>
      <td className="py-4 px-6"><Skel className="h-4 w-20" /></td>
      <td className="py-4 px-6">
        <div className="space-y-1.5">
          <Skel className="h-4 w-48" />
          <Skel className="h-3 w-64" />
        </div>
      </td>
      <td className="py-4 px-6"><Skel className="h-5 w-16 rounded-full" /></td>
      <td className="py-4 px-6"><Skel className="h-4 w-24" /></td>
      <td className="py-4 px-6 text-right"><Skel className="h-7 w-16 rounded-lg ml-auto" /></td>
    </tr>
  ));
}
