/** قطع مشتركة بين الفاتورة وماكينة الدفع والطباعة */
import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BarPattern } from "@/components/layout/BarArt";

export const EASE = [0.22, 0.8, 0.24, 1] as const;
export const Art = ({ color = "#FFFFFF", o = 0.5 }: { color?: string; o?: number }) => { const id = useId(); return <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={id} color={color} /></defs><rect width="100%" height="100%" fill={`url(#${id})`} opacity={o} /></svg>; };

/** خانات الكود: 4 وبعدهم 4، والكتابة في خانة واحدة مخفية فاللصق بيشتغل عادي */
export function CodeBox({ value, onChange, bad, disabled }: { value: string; onChange: (v: string) => void; bad: boolean; disabled: boolean }) {
  const [on, setOn] = useState(false);
  const cell = (i: number) => <span key={i} className={`ck-cell relative flex aspect-[1/1.25] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-[13px] text-[clamp(21px,5.600vw,30px)] font-black md:rounded-[17px] ${on && i === Math.min(value.length, 7) ? "ck-now" : ""} ${bad ? "ck-bad" : ""}`}><AnimatePresence>{value[i] && <motion.span key={value[i]} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>{value[i]}</motion.span>}</AnimatePresence></span>;
  return (
    <motion.label dir="ltr" animate={bad ? { x: [0, -9, 9, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.4 }} className="relative flex cursor-text items-center gap-[5px] md:gap-2">
      {[0, 1, 2, 3].map(cell)}<i aria-hidden className="ck-dash block h-[4px] w-2.5 shrink-0 rounded-full md:w-4" />{[4, 5, 6, 7].map(cell)}
      <input value={value} disabled={disabled} onChange={(e) => onChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))} onFocus={() => setOn(true)} onBlur={() => setOn(false)} aria-label="كود الاشتراك" aria-invalid={bad} autoComplete="one-time-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" className="absolute inset-0 h-full w-full cursor-text opacity-0" />
    </motion.label>
  );
}


export const PayStyle = () => <style>{`
  .pm { background: #6323E6; } html.dark .pm { background: #4E18BF; } .pm-d { background: #4814B0; } html.dark .pm-d { background: #35108A; } button.pm-d:hover { background: #3E0F9C; } html.dark button.pm-d:hover { background: #2C0C75; }
  .pm-s { background: #FFFFFF; color: #14101F; } html.dark .pm-s { background: #0C0C0E; color: #F5F5F7; } .pm-s .ck-cell { background: #F4F4F5; } html.dark .pm-s .ck-cell { background: #1C1C21; }
  .pm-slot { background: #17112B; } html.dark .pm-slot { background: #0B0714; }
  .pm-left { background: #6323E6; color: #FFFFFF; } html.dark .pm-left { background: #6D35E0; } .pm-miss { box-shadow: inset 0 0 0 2.5px #C2321F; color: #C2321F; } html.dark .pm-miss { box-shadow: inset 0 0 0 2.5px #F87171; color: #F87171; } .pm-track { background: #EFEFF1; } html.dark .pm-track { background: #1C1C21; }
  .pm-edge { background: #17112B; } html.dark .pm-edge { background: #0B0714; }
`}</style>;
