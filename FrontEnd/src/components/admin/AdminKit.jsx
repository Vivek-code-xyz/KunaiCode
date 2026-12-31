import { useEffect } from "react";
import { ArrowLeft, AlertTriangle, CheckCircle2, X } from "lucide-react";
import ThemeSelector from "../ThemeSelector";
import BrandLogo from "../BrandLogo";
import {
  pageBg,
  pageText,
  card,
  divider,
  muted,
  focusRing,
  btnSecondary,
  btnIcon,
  toneOk,
  toneBad,
} from "../../utils/ui";

export const ADMIN_CSS = `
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

export const btnDanger =
  "bg-rose-600 hover:bg-rose-700 text-white rounded-lg px-4 py-2 text-sm font-medium shadow-sm active:scale-[0.97] transition";
export const btnDangerSoft =
  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 transition-colors";
export const modalBody = "flex-1 overflow-y-auto px-6 py-5 space-y-4";
export const modalFooter = `flex shrink-0 justify-end gap-2 border-t px-6 py-4 ${divider}`;
export const labelCls = "mb-1.5 block text-sm font-medium text-slate-700 dark:text-zinc-300";
export const rowHover = "hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors";

const difficultyTone = (d) =>
  d === "easy"
    ? { text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" }
    : d === "medium"
    ? { text: "text-amber-700 dark:text-amber-400", dot: "bg-amber-500" }
    : { text: "text-rose-700 dark:text-rose-400", dot: "bg-rose-500" };

export const DifficultyLabel = ({ difficulty }) => {
  const t = difficultyTone(difficulty);
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium capitalize ${t.text}`}>
      <span className={`size-1.5 rounded-full ${t.dot}`} />
      {difficulty}
    </span>
  );
};

/* Page shell: header + scrolling main + page title */
export const AdminPage = ({
  title,
  subtitle,
  onBack,
  backLabel = "Admin",
  actions,
  maxWidth = "max-w-5xl",
  children,
}) => (
  <div className={`h-screen flex flex-col overflow-hidden font-sans ${pageBg} ${pageText}`}>
    <style>{ADMIN_CSS}</style>

    <header
      className={`shrink-0 z-40 w-full h-12 px-4 sm:px-6 flex items-center justify-between gap-4 bg-white/90 dark:bg-[#1a1a1e]/90 backdrop-blur border-b ${divider}`}
    >
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          className={`${btnSecondary} inline-flex items-center gap-1.5 cursor-pointer ${focusRing}`}
        >
          <ArrowLeft size={16} />
          <span>{backLabel}</span>
        </button>

        <div className="h-5 w-px bg-slate-200/70 dark:bg-white/[0.07]" />

        <BrandLogo to="/problems" />
      </div>

      <div className="flex items-center gap-3">
        <ThemeSelector />
        {actions}
      </div>
    </header>

    <main className="flex-1 overflow-y-auto px-4 py-8 sm:px-8">
      <div className={`ap-fade mx-auto w-full space-y-6 ${maxWidth}`}>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          {subtitle && <p className={`mt-1 text-base ${muted}`}>{subtitle}</p>}
        </div>
        {children}
      </div>
    </main>
  </div>
);

export const Notice = ({ tone, title, onClose, children }) => (
  <div
    className={`flex items-start justify-between gap-3 rounded-xl px-4 py-3 text-sm ring-1 ${
      tone === "error" ? toneBad : toneOk
    }`}
  >
    <div className="flex items-start gap-2">
      {tone === "error" ? (
        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      ) : (
        <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
      )}
      <div className="space-y-0.5">
        {title && <p className="font-semibold">{title}</p>}
        <div className="whitespace-pre-wrap font-medium">{children}</div>
      </div>
    </div>
    {onClose && (
      <button
        type="button"
        onClick={onClose}
        className={`${btnIcon} cursor-pointer ${focusRing}`}
        aria-label="Dismiss"
      >
        <X size={16} />
      </button>
    )}
  </div>
);

export const Modal = ({ title, subtitle, icon: Icon, iconClass, onClose, children }) => {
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

export const ConfirmModal = ({ title, confirmLabel, loadingLabel, loading, onConfirm, onClose, children }) => (
  <Modal title={title} icon={AlertTriangle} iconClass="text-rose-600 dark:text-rose-400" onClose={onClose}>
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