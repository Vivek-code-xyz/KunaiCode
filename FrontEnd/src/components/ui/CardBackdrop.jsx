export function CardBackdrop({ variant = 0 }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {variant % 3 === 0 && (
        <>
          <div className="absolute -right-8 -top-8 size-28 rounded-full bg-slate-900/[0.025] dark:bg-white/[0.02]" />
          <div className="absolute right-10 -bottom-8 size-20 rounded-full bg-slate-900/[0.035] dark:bg-black/20" />
        </>
      )}
      {variant % 3 === 1 && (
        <>
          <div className="absolute -left-10 -bottom-10 size-28 rounded-full bg-slate-900/[0.025] dark:bg-white/[0.018]" />
          <div className="absolute right-0 top-0 size-24 bg-slate-900/[0.03] dark:bg-black/20 [clip-path:polygon(100%_0,0_0,100%_100%)]" />
        </>
      )}
      {variant % 3 === 2 && (
        <>
          <div className="absolute right-4 -top-6 size-20 bg-slate-900/[0.025] dark:bg-white/[0.018]" />
          <div className="absolute -right-6 -bottom-6 size-24 rounded-full bg-slate-900/[0.035] dark:bg-black/20" />
        </>
      )}
    </div>
  );
}
