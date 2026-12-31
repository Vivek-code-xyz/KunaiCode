import { Link } from "react-router-dom";
import { focusRing } from "../utils/ui";

export default function BrandLogo({ to = "/problems", className = "" }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2.5 rounded-lg group ${focusRing} ${className}`}
    >
      <img
        src="/assets/kunai-logo.svg"
        alt="KunaiCode"
        className="size-9 shrink-0 object-contain transition-transform duration-200 group-hover:scale-105"
      />
      <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
        Kunai<span className="text-emerald-600 dark:text-emerald-400">Code</span>
      </span>
    </Link>
  );
}
