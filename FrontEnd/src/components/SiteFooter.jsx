import { useState } from "react";
import { Link } from "react-router-dom";
import { Linkedin, ShieldAlert, X } from "lucide-react";
import { CardBackdrop } from "./ui/CardBackdrop";
import { btnPrimary, divider, focusRing, muted } from "../utils/ui";

export default function SiteFooter({ compact = false }) {
  const [policyOpen, setPolicyOpen] = useState(false);

  return (
    <>
      <footer
        className={`w-full border-t ${divider} ${
          compact ? "pt-8 pb-4 mt-8" : "py-10"
        } text-slate-600 dark:text-zinc-400`}
      >
        <div
          className={`${
            compact ? "" : "max-w-7xl mx-auto px-6"
          } flex flex-col sm:flex-row sm:items-end justify-between gap-6`}
        >
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <img
                src="/assets/kunai-logo.svg"
                alt="KunaiCode"
                className="size-12 sm:size-14 shrink-0 object-contain"
              />
              <span className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-slate-900 dark:text-white leading-none">
                Kunai<span className="text-emerald-600 dark:text-emerald-400">Code</span>
              </span>
            </div>

            <p className={`text-sm font-medium ${muted}`}>
              Created by{" "}
              <span className="font-semibold text-slate-800 dark:text-zinc-200">
                Vivek Khasiya
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-medium">
            <a
              href="https://www.linkedin.com/in/vivek-khasiya-0aa6b1305/"
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-zinc-200 transition-colors ${focusRing}`}
            >
              <Linkedin size={15} className="text-[#0A66C2]" aria-hidden="true" />
              <span>LinkedIn</span>
            </a>

            <button
              type="button"
              onClick={() => setPolicyOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer ${focusRing}`}
            >
              <ShieldAlert size={15} className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Privacy Policy</span>
            </button>

            <Link
              to="/leaderboard"
              className="hover:text-slate-900 dark:hover:text-white transition-colors px-1.5 py-1"
            >
              Leaderboard
            </Link>
            <Link
              to="/profile"
              className="hover:text-slate-900 dark:hover:text-white transition-colors px-1.5 py-1"
            >
              Profile
            </Link>
          </div>
        </div>
      </footer>

      {policyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-notice-title"
          onClick={() => setPolicyOpen(false)}
        >
          <div
            className="pp-fade relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#1e1e22] p-6 sm:p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <CardBackdrop variant={1} />

            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20">
                    <ShieldAlert size={20} />
                  </div>
                  <div>
                    <h2
                      id="privacy-notice-title"
                      className="text-lg font-bold text-slate-900 dark:text-white"
                    >
                      Privacy Policy &amp; Notice
                    </h2>
                    <p className={`text-xs ${muted}`}>KunaiCode — Student Project</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPolicyOpen(false)}
                  className={`rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer ${focusRing}`}
                  aria-label="Close privacy policy"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
                <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-amber-900 dark:text-amber-200">
                  <strong>Heads up:</strong> This is a student project and may fail or experience
                  occasional downtime as it is running on free instances. It has limited execution
                  capability and shared API quota.
                </p>
                <p>
                  To keep the platform fair for everyone, code runs and submissions have daily free
                  allowances (5 free runs and 5 free submissions per day), after which they use XP
                  credits earned by solving problems.
                </p>
                <p className={muted}>
                  Only your account details, problem submissions, notes, and XP progress are stored
                  to power your profile and leaderboard ranking. No sensitive payment data is
                  collected.
                </p>
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPolicyOpen(false)}
                  className={`${btnPrimary} px-5 py-2 text-sm font-semibold cursor-pointer ${focusRing}`}
                >
                  I understand
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
