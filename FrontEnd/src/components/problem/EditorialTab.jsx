import { VideoOff, ExternalLink, BookOpen } from "lucide-react";
import FeatureLockOverlay from "../FeatureLockOverlay";
import { MarkdownContent } from "./MarkdownContent";
import { sectionTitle, muted, divider } from "../../utils/ui";

function toEmbedUrl(url) {
  if (!url) return "";
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : url;
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/embed/")) return url;
      if (u.pathname.startsWith("/shorts/")) {
        const id = u.pathname.split("/shorts/")[1]?.split("/")[0];
        return id ? `https://www.youtube.com/embed/${id}` : url;
      }
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : url;
    }
  } catch {
    return url;
  }
  return url;
}

export const EditorialTab = ({ problem, problemId, unlockStatus, onUnlock }) => {
  const links = Array.isArray(problem.editorialLinks)
    ? problem.editorialLinks.filter((l) => l?.url)
    : [];
  const hasEditorial = Boolean(
    problem.videoUrl || problem.videoDescription || problem.editorialContent || links.length > 0
  );
  const embedSrc = toEmbedUrl(problem.videoUrl);

  return (
    <div className="space-y-6">
      {!unlockStatus.unlockedEditorial && !unlockStatus.isAdmin ? (
        <FeatureLockOverlay
          feature="editorial"
          title="Official Editorial Locked"
          description="Unlock the full step-by-step explanation, video walkthrough, and curated reference links."
          cost={unlockStatus.costs?.editorial || 10}
          userXp={unlockStatus.currentXp || 0}
          problemId={problemId}
          onUnlock={onUnlock}
        />
      ) : !hasEditorial ? (
        <div className="py-16 px-4 text-center flex flex-col items-center justify-center gap-3">
          <div className="size-12 rounded-2xl bg-slate-100 dark:bg-white/[0.05] flex items-center justify-center text-slate-400 dark:text-zinc-500">
            <VideoOff size={24} />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-zinc-100">
            No editorial available
          </h3>
          <p className={`text-sm max-w-sm ${muted}`}>
            An official editorial has not been published for this problem yet.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {embedSrc && (
            <div className="space-y-3">
              <h3 className={sectionTitle}>Video walkthrough</h3>
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-black shadow-md">
                <iframe
                  src={embedSrc}
                  title="Editorial Video"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              {problem.videoDescription && (
                <p className={`text-sm leading-relaxed ${muted}`}>{problem.videoDescription}</p>
              )}
            </div>
          )}

          {problem.editorialContent && (
            <div className={`space-y-3 ${embedSrc ? `pt-5 border-t ${divider}` : ""}`}>
              <h3 className={`${sectionTitle} flex items-center gap-2`}>
                <BookOpen size={16} className="text-emerald-600 dark:text-emerald-400" />
                <span>Explanation</span>
              </h3>
              <div className="text-[15px] leading-7">
                <MarkdownContent>{problem.editorialContent}</MarkdownContent>
              </div>
            </div>
          )}

          {links.length > 0 && (
            <div className={`space-y-2.5 pt-5 border-t ${divider}`}>
              <h3 className={sectionTitle}>Reference links</h3>
              <div className="space-y-2">
                {links.map((item, idx) => (
                  <a
                    key={idx}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  >
                    <span className="truncate">{item.title || item.url}</span>
                    <ExternalLink size={14} className="shrink-0 opacity-70" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
