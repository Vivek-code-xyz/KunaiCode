import { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { Menu, X, Trophy } from "lucide-react";
import Sidebar from "./Sidebar";
import BrandLogo from "./BrandLogo";
import XpBadge from "./XpBadge";
import ThemeSelector from "./ThemeSelector";
import UserMenu from "./UserMenu";
import { divider, focusRing } from "../utils/ui";

export default function AppLayout() {
  const { user } = useSelector((state) => state.auth);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="h-screen flex flex-col bg-[#f3f4f7] dark:bg-[#111114] text-slate-800 dark:text-zinc-200 overflow-hidden font-sans">
      <header className={`shrink-0 z-40 w-full bg-white dark:bg-[#1a1a1e] border-b ${divider}`}>
        <div className="w-full px-4 sm:px-6 h-12 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer ${focusRing}`}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <BrandLogo to="/problems" />
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <XpBadge xp={user?.xp ?? 0} className="hidden sm:inline-flex" />

            <Link
              to="/leaderboard"
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors ${focusRing}`}
            >
              <Trophy size={15} className="text-amber-500" aria-hidden="true" />
              <span>Leaderboard</span>
            </Link>

            <ThemeSelector />

            <UserMenu user={user} />
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden w-full relative">
        <Sidebar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
        <Outlet />
      </div>
    </div>
  );
}
