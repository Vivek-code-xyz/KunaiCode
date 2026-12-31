export const PAGE_CSS = `
@keyframes pp-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes pp-pop  { from { opacity: 0; transform: scale(.97) translateY(-4px); } to { opacity: 1; transform: none; } }
.pp-fade { animation: pp-fade .35s ease-out backwards; }
.pp-pop  { transform-origin: top left; animation: pp-pop .15s ease-out both; }
.pp-noscroll { scrollbar-width: none; }
.pp-noscroll::-webkit-scrollbar { display: none; }
@media (prefers-reduced-motion: reduce) { .pp-fade, .pp-pop { animation: none; } }
`;