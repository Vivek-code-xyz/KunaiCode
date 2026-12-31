import { Link } from "react-router-dom";
import ThemeSelector from "../ThemeSelector";
import XpBadge from "../XpBadge";
import BrandLogo from "../BrandLogo";
import UserMenu from "../UserMenu";
import { divider, focusRing } from "../../utils/ui";

const navLink =
  "rounded-lg px-3 py-2 text-sm font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors";

export const ProblemHeader = ({ user, xp }) => (
  <header
    className={`shrink-0 z-40 w-full h-12 px-4 sm:px-6 flex items-center justify-between gap-4 bg-white/90 dark:bg-[#1a1a1e]/90 backdrop-blur border-b ${divider}`}
  >
    <div className="flex items-center gap-6">
      <BrandLogo to="/problems" />

      <nav className="hidden md:flex items-center gap-1">
        <Link to="/problems" className={navLink}>
          Home
        </Link>
        <Link
          to="/practice"
          className="rounded-lg px-3 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-400"
        >
          Practice
        </Link>
        <Link to="/contests" className={navLink}>
          Contests
        </Link>
        <Link to="/leaderboard" className={navLink}>
          Community
        </Link>
      </nav>
    </div>

    <div className="flex items-center gap-4">
      <XpBadge xp={xp} />

      <ThemeSelector />

      <UserMenu user={user} />
    </div>
  </header>
);
