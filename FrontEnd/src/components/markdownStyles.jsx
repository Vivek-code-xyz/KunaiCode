// Shared element styles for ReactMarkdown (works with react-markdown v8 and v9).
// Strips non-DOM props that older versions pass to custom components.
const strip = (props) => {
  const { node, inline, ordered, index, siblingCount, depth, level, isHeader, ...rest } = props;
  return rest;
};

const el = (Tag, cls) =>
  function MdEl(props) {
    return <Tag className={cls} {...strip(props)} />;
  };

const build = (compact) => {
  const body = compact ? "text-sm leading-6" : "text-base leading-7";
  const text = "text-slate-700 dark:text-zinc-300";

  return {
    p: el("p", `${body} ${text}`),
    h1: el("h2", "pt-2 text-base font-semibold text-slate-900 dark:text-zinc-50"),
    h2: el("h2", "pt-2 text-base font-semibold text-slate-900 dark:text-zinc-50"),
    h3: el("h3", "pt-1 text-sm font-semibold text-slate-800 dark:text-zinc-100"),
    h4: el("h4", "text-sm font-semibold text-slate-800 dark:text-zinc-100"),
    strong: el("strong", "font-semibold text-slate-900 dark:text-zinc-100"),
    em: el("em", `italic ${text}`),
    ul: el("ul", `list-disc space-y-1.5 pl-5 ${body} ${text} marker:text-slate-400 dark:marker:text-zinc-600`),
    ol: el("ol", `list-decimal space-y-1.5 pl-5 ${body} ${text} marker:text-slate-400 dark:marker:text-zinc-500`),
    li: el("li", "pl-1"),
    a: function MdLink(props) {
      return (
        <a
          target="_blank"
          rel="noreferrer"
          className="font-medium text-emerald-700 dark:text-emerald-400 underline underline-offset-2 hover:opacity-80"
          {...strip(props)}
        />
      );
    },
    code: el(
      "code",
      "rounded-md bg-slate-100 dark:bg-white/[0.07] px-1.5 py-0.5 font-mono text-sm text-slate-800 dark:text-zinc-200"
    ),
    pre: el(
      "pre",
      "overflow-x-auto border-l-2 border-slate-200 dark:border-white/10 pl-4 font-mono text-sm leading-6 text-slate-800 dark:text-zinc-200 [&_code]:bg-transparent [&_code]:p-0 [&_code]:rounded-none"
    ),
    blockquote: el("blockquote", "border-l-2 border-emerald-500/50 pl-4 text-slate-600 dark:text-zinc-400"),
    hr: el("hr", "border-t border-slate-200/70 dark:border-white/[0.07]"),
    table: function MdTable(props) {
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" {...strip(props)} />
        </div>
      );
    },
    th: el("th", "border-b border-slate-200/70 dark:border-white/[0.07] px-3 py-2 font-medium text-slate-900 dark:text-zinc-100"),
    td: el("td", "border-b border-slate-100 dark:border-white/[0.05] px-3 py-2 text-slate-700 dark:text-zinc-300"),
  };
};

export const mdComponents = build(false); // problem statement
export const mdCompactComponents = build(true); // chat + discussions