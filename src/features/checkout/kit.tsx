/** قطع مشتركة بين الفاتورة وماكينة الدفع والطباعة */
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export const EASE = [0.22, 0.8, 0.24, 1] as const;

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
  .pd { background: #17112B; } html.dark .pd { background: #1A1626; } .pd-win { overflow: hidden; margin: 0 -14px; padding-inline: 14px; } .pd-win > .absolute { left: 14px; right: 14px; } .pd-slot { background: #05030B; box-shadow: inset 0 0 0 1.5px #3B3353; }
  .pd-seg, .pd-sum, .pd-wa { background: #2A2342; } html.dark :is(.pd-seg, .pd-sum, .pd-wa) { background: #2C2542; } .pd-wa { transition: background-color .2s; } .pd-wa:hover { background: #362D55; } .pd-v { display: block; height: 42px; width: 1.5px; flex-shrink: 0; background: #4A4168; }
  .cp .ck-cell { background: #FFFFFF !important; color: #17112B !important; border-radius: 12px; box-shadow: none; } .cp .ck-now { box-shadow: inset 0 0 0 3px #6323E6 !important; } .cp .ck-bad { box-shadow: inset 0 0 0 3px #C2321F !important; } .cp .ck-dash { background: #17112B !important; height: 3px; } .cp-cut { border-top: 2px dashed #17112B; margin-inline: 20px; opacity: 1; } .cp-n { position: absolute; top: -14px; height: 26px; width: 26px; border-radius: 99px; background: #17112B; margin-inline: -20px; } html.dark .cp-n { background: #1A1626; }
  @media (prefers-reduced-motion: no-preference) { .pd-led { animation: pr-led .5s steps(2, jump-none) infinite; } } @keyframes pr-led { 50% { opacity: .2; } }
`}</style>;
