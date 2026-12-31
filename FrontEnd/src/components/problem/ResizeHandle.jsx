export const ResizeHandle = ({ onMouseDown }) => (
  <div
    onMouseDown={onMouseDown}
    className="hidden lg:flex w-1.5 cursor-col-resize items-center justify-center group select-none z-20 shrink-0"
    title="Drag to resize panels"
  >
    <div className="h-6 w-[2px] rounded-full bg-slate-300 dark:bg-white/20 group-hover:bg-emerald-500 group-hover:h-10 transition-all" />
  </div>
);
