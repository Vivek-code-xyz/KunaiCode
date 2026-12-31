import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { User as UserIcon, Trophy, FolderKanban, LogOut } from "lucide-react";
import { logoutUser } from "../Redux/authSlice";
import { divider, focusRing } from "../utils/ui";

export default function UserMenu({ user: userProp }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.auth.user);
  const user = userProp || authUser;

  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    try {
      await dispatch(logoutUser()).unwrap();
    } catch {
      // ignore and still redirect
    } finally {
      navigate("/login");
    }
  };

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          to="/login"
          className="text-xs font-semibold px-3 py-1.5 text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          Login
        </Link>
        <Link
          to="/signup"
          className="text-xs font-semibold px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
        >
          Sign Up
        </Link>
      </div>
    );
  }

  const itemCls =
    "flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] transition-colors";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={`${user.firstName || "User"} profile`}
        className={`w-8 h-8 rounded-full overflow-hidden bg-emerald-100 dark:bg-[#1e3a29] border border-emerald-200 dark:border-[#2a4d36] text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shadow-xs hover:ring-2 hover:ring-emerald-500/40 transition-all cursor-pointer ${focusRing}`}
      >
        {user.avatar ? (
          <img src={user.avatar} alt={user.firstName || "Profile"} className="w-full h-full object-cover" />
        ) : (
          <span>{(user.firstName || "U").charAt(0).toUpperCase()}</span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#1f1f23] border border-slate-200/70 dark:border-white/[0.07] rounded-2xl shadow-lg py-1.5 z-50"
        >
          <div className={`px-4 py-2.5 border-b ${divider}`}>
            <p className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate">
              {user.firstName} {user.lastName || ""}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-zinc-500 truncate">{user.emailId}</p>
          </div>

          <div className="py-1">
            <Link to="/profile" role="menuitem" onClick={() => setOpen(false)} className={itemCls}>
              <UserIcon size={14} />
              <span>My Profile</span>
            </Link>

            <Link to="/leaderboard" role="menuitem" onClick={() => setOpen(false)} className={itemCls}>
              <Trophy size={14} />
              <span>Leaderboard</span>
            </Link>

            {user?.role === "admin" && (
              <Link to="/admin" role="menuitem" onClick={() => setOpen(false)} className={itemCls}>
                <FolderKanban size={14} />
                <span>Admin Panel</span>
              </Link>
            )}
          </div>

          <div className={`border-t ${divider} pt-1`}>
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 text-left px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
