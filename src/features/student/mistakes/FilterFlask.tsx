/** دورق الأخطاء: كل غلطة حبة شوائب جواه، وكل ما تتصلّح واحدة بتطلع برّه والمحلول بيصفى */
import { useId, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";

const BODY = "M80 12V84L20 190A22 22 0 0 0 39 223H181A22 22 0 0 0 200 190L140 84V12Z";
export function FilterFlask({ keys, clean, className = "" }: { keys: string[]; clean: number; className?: string }) {
  const id = useId();
  // أماكن ثابتة لكل حبة، مترصصة من القاع لفوق
  const spots = useMemo(() => { const o: { x: number; y: number; r: number }[] = []; for (let row = 0; row < 5; row++) { const n = 8 - row, y = 206 - row * 19; for (let i = 0; i < n; i++) o.push({ x: 110 + (i - (n - 1) / 2) * 19.5 + (row % 2 ? 3 : -2), y: y - ((i * 7 + row * 3) % 5), r: 6.5 + ((i * 5 + row * 2) % 4) }); } return o; }, []);
  const dots = keys.slice(0, spots.length);
  return (
    <svg aria-hidden viewBox="0 0 220 236" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs><clipPath id={id}><path d={BODY} /></clipPath></defs>
      <path d={BODY} fill="#FFFFFF" fillOpacity=".14" />
      <g clipPath={`url(#${id})`}>
        <path className="ff-w" d="M-80 112Q-60 104 -40 112T0 112T40 112T80 112T120 112T160 112T200 112T240 112T280 112V240H-80Z" fill="#EACD2C" />
        <motion.rect x="0" y="100" width="220" height="136" fill="#17112B" initial={false} animate={{ opacity: dots.length ? 0.1 + 0.22 * (1 - clean) : 0 }} transition={{ duration: 0.9 }} />
        <AnimatePresence>
          {dots.map((k, i) => <motion.circle key={k} initial={{ cy: 60, cx: 110, r: 0 }} animate={{ cx: spots[i].x, cy: spots[i].y, r: spots[i].r }} exit={{ cy: -20, cx: 110, r: 3, transition: { duration: 0.9, ease: [0.45, 0, 0.15, 1] } }} transition={{ duration: 0.6, delay: Math.min(0.5, i * 0.03), ease: [0.22, 0.8, 0.24, 1] }} fill="#17112B" />)}
        </AnimatePresence>
      </g>
      <path d={BODY} stroke="#FFFFFF" strokeWidth="8" /><path d="M66 12H154" stroke="#FFFFFF" strokeWidth="11" />
      <path d="M55 176L84 126" stroke="#FFFFFF" strokeWidth="7" opacity=".75" />
      <style>{`@media (prefers-reduced-motion: no-preference) { .ff-w { animation: ff-w 3.4s linear infinite; } } @keyframes ff-w { to { transform: translateX(80px); } }`}</style>
    </svg>
  );
}
