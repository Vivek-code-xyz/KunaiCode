import React, { useState } from "react";
import { Lock, Flame, Sparkles, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import axiosClient from "../utils/axiosClient";
import { muted, rowDivide, focusRing, btnPrimary, btnSecondary, toneOk, toneBad } from "../utils/ui";

const FeatureLockOverlay = ({
  feature,
  title,
  description,
  cost = 0,
  userXp = 0,
  problemId,
  onUnlock,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const hasEnoughXp = userXp >= cost;

  const handleUnlock = async () => {
    if (!hasEnoughXp || loading) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await axiosClient.post(`/problem/${problemId}/unlock`, {
        feature,
      });
      setSuccessMsg(data.message || "Unlocked successfully!");
      if (onUnlock) {
        onUnlock(data);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Failed to unlock feature"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      {/* Illustration (falls back to a lock icon if the image is missing) */}
      <div className="mb-4 grid size-16 place-items-center">
        <img
          src={feature === "ai" ? "/assets/ai-mentor.png" : "/assets/lock-chest.png"}
          onError={(e) => { e.currentTarget.style.display = 'none'; const fb = e.currentTarget.nextElementSibling; if (fb) fb.style.display = 'block'; }}
          alt="Locked Feature"
          className="size-full object-contain"
        />
        <Lock className="hidden size-9 text-slate-400 dark:text-zinc-500" strokeWidth={2.2} />
      </div>

      {/* Title & description */}
      <h3 className="mb-1 text-lg font-semibold text-slate-900 dark:text-zinc-50">{title}</h3>
      <p className={`mb-6 max-w-md text-sm leading-6 ${muted}`}>{description}</p>

      {/* XP cost & balance */}
      <div className={`mb-6 flex items-center divide-x ${rowDivide}`}>
        <div className="flex items-center gap-1.5 pr-5 text-sm">
          <span className={muted}>Unlock cost</span>
          <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
            <Flame size={14} className="text-slate-500 dark:text-zinc-400" />
            {cost} XP
          </span>
        </div>

        <div className="flex items-center gap-1.5 pl-5 text-sm">
          <span className={muted}>Your balance</span>
          <span
            className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
              hasEnoughXp
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-rose-700 dark:text-rose-400"
            }`}
          >
            <Flame size={14} />
            {userXp} XP
          </span>
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div className={`mb-4 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ring-1 ${toneBad}`}>
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {successMsg && (
        <div className={`mb-4 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ring-1 ${toneOk}`}>
          <CheckCircle2 size={14} />
          {successMsg}
        </div>
      )}

      {/* Action */}
      {hasEnoughXp ? (
        <button
          onClick={handleUnlock}
          disabled={loading}
          className={`${btnPrimary} inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 disabled:pointer-events-none ${focusRing}`}
        >
          {loading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Unlocking...
            </>
          ) : (
            <>
              <Sparkles size={14} />
              Unlock for {cost} XP
            </>
          )}
        </button>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <button
            disabled
            className={`${btnSecondary} opacity-50 cursor-not-allowed pointer-events-none`}
          >
            Insufficient XP ({cost - userXp} XP needed)
          </button>
          <span className={`text-sm ${muted}`}>
            Solve problems to earn XP (+25 Easy, +50 Medium, +100 Hard)
          </span>
        </div>
      )}
    </div>
  );
};

export default FeatureLockOverlay;