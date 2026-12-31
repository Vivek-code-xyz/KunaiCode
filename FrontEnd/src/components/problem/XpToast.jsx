import { useRef, useState } from "react";
import { Zap } from "lucide-react";
import { CardBackdrop } from "../ui/CardBackdrop";
import { btnPrimary, focusRing } from "../../utils/ui";

export const XpToast = ({ notification, onClose }) => {
  const cardRef = useRef(null);
  const [flying, setFlying] = useState(false);

  const handleOk = () => {
    if (flying) return;
    const card = cardRef.current;
    const target = document.getElementById("topbar-xp-badge");

    if (!card || !target || typeof card.animate !== "function") {
      onClose();
      return;
    }

    setFlying(true);

    const startRect = card.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();

    const dx = targetRect.left + targetRect.width / 2 - (startRect.left + startRect.width / 2);
    const dy = targetRect.top + targetRect.height / 2 - (startRect.top + startRect.height / 2);

    // Curved bird-like flight arc toward the top bar XP counter
    const anim = card.animate(
      [
        { transform: "translate3d(0px, 0px, 0) scale(1) rotate(0deg)", opacity: 1 },
        {
          transform: `translate3d(${dx * 0.28}px, ${dy * 0.15 - 64}px, 0) scale(0.72) rotate(-10deg)`,
          opacity: 0.98,
          offset: 0.35,
        },
        {
          transform: `translate3d(${dx * 0.72}px, ${dy * 0.78 - 28}px, 0) scale(0.36) rotate(8deg)`,
          opacity: 0.9,
          offset: 0.75,
        },
        {
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.14) rotate(0deg)`,
          opacity: 0.15,
        },
      ],
      {
        duration: 680,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      }
    );

    anim.onfinish = () => {
      onClose();
    };
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-colors duration-300 ${
        flying ? "bg-transparent pointer-events-none" : "bg-black/45 backdrop-blur-xs"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="xp-gain-title"
    >
      <div
        ref={cardRef}
        className="pp-fade relative w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#1e1e22] p-7 sm:p-8 text-center shadow-2xl"
      >
        <CardBackdrop variant={0} />

        <div className="relative z-10 flex flex-col items-center space-y-4">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/25">
            <Zap size={28} className="fill-current" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <h2
              id="xp-gain-title"
              className="text-3xl sm:text-4xl font-black tracking-tight uppercase text-slate-900 dark:text-white"
            >
              XP GAIN
            </h2>
            <p className="text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              +{notification.earned} XP
            </p>
          </div>

          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Problem solved! Claim your reward and add it to your balance.
          </p>

          <button
            type="button"
            onClick={handleOk}
            disabled={flying}
            className={`${btnPrimary} w-full justify-center py-2.5 text-sm font-semibold cursor-pointer ${focusRing}`}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};