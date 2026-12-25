/** دورق المعمل: بيتملي والطالب بيكتب بياناته، وبيتفاعل لما يدخل */
import { useEffect, useId, useRef } from "react";
import { AnimatePresence, motion, useAnimationControls, useInView, useReducedMotion } from "framer-motion";

const BODY = "M64 18V66L25 142A14 14 0 0 0 38 162H122A14 14 0 0 0 135 142L96 66V18Z";
const WAVE = "M0 6Q20 -4 40 6T80 6T120 6T160 6T200 6T240 6T280 6T320 6V170H0Z";
const BUBBLES = [
  { x: 52, r: 4.5, d: 0, t: 3.1 }, { x: 78, r: 3, d: 0.9, t: 2.5 }, { x: 101, r: 5.5, d: 1.6, t: 3.6 },
  { x: 66, r: 2.6, d: 2.1, t: 2.8 }, { x: 90, r: 3.6, d: 0.4, t: 3.3 },
];

export function LiveFlask({ fill, corked, done, shake, drop }: {
  /** 0 → 1 */
  fill: number;
  /** السدادة بتنزل وهو بيكتب كلمة السر */
  corked: boolean;
  done: boolean;
  /** رقم بيزيد مع كل محاولة غلط */
  shake: number;
  /** عدد أرقام الموبايل المكتوبة: كل رقم بنقطة */
  drop: number;
}) {
  const id = useId();
  const ref = useRef<SVGSVGElement>(null);
  // بره الشاشة بيقف خالص بدل ما يفضل يترسم
  const calm = useReducedMotion(), seen = useInView(ref), still = calm || !seen;
  const box = useAnimationControls();
  useEffect(() => {
    if (shake) box.start({ rotate: [0, -7, 6, -4, 3, 0], transition: { duration: 0.5 } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shake]);
  const top = 150 - (done ? 1 : Math.min(fill, 1)) * 76;

  return (
    <motion.svg ref={ref} viewBox="0 0 160 172" animate={box} style={{ originX: 0.5, originY: 0.9 }} className="af-flask block h-full w-full overflow-visible" fill="none" aria-hidden>
      <defs><clipPath id={id}><path d={BODY} /></clipPath></defs>
      <path d={BODY} className="fl-glass" />
      <g clipPath={`url(#${id})`}>
        <motion.g initial={false} animate={{ y: top }} transition={{ type: "spring", stiffness: 90, damping: 13 }}>
          <motion.path d={WAVE} className="fl-back" animate={still ? undefined : { x: [-120, -40] }} transition={{ duration: 3.4, ease: "linear", repeat: Infinity }} />
          <motion.path d={WAVE} className={done ? "fl-done" : "fl-liquid"} animate={still ? undefined : { x: [-40, -120] }} transition={{ duration: 2.4, ease: "linear", repeat: Infinity }} transform="translate(0 4)" />
        </motion.g>
        {!still && BUBBLES.map((b) => (
          <motion.circle key={b.x} cx={b.x} r={b.r} className="fl-bubble" animate={{ cy: [168, top + 12], opacity: [0, 1, 1, 0] }} transition={{ duration: done ? 0.8 : b.t, delay: done ? b.d / 4 : b.d, repeat: Infinity, ease: "easeOut" }} />
        ))}
      </g>
      {!still && drop > 0 && !corked && (
        <motion.path key={drop} d="M80 0c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12Z" className="fl-drop" initial={{ y: -22, opacity: 1 }} animate={{ y: top - 8, opacity: [1, 1, 0] }} transition={{ duration: 0.42, ease: "easeIn" }} />
      )}
      <path d={BODY} className="fl-line" />
      <path d="M56 18H104" className="fl-line" />
      <path d="M40 132H52M48 116H57M56 100H63" className="fl-mark" />
      <AnimatePresence>
        {corked && !done && (
          <motion.path d="M67 6H93L90 32H70Z" className="fl-cork" strokeLinejoin="round" initial={{ y: -26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -26, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 20 }} />
        )}
      </AnimatePresence>
    </motion.svg>
  );
}

/** دورق صغير لكروت الصفوف: كل ما الصف يعلى، يتملي أكتر */
export function MiniFlask({ level }: { level: 1 | 2 | 3 }) {
  const id = useId();
  const y = [0, 128, 104, 78][level];
  return (
    <svg viewBox="10 8 140 160" className="block h-full w-full" fill="none" aria-hidden>
      <defs><clipPath id={id}><path d={BODY} /></clipPath></defs>
      <path d={`M0 ${y}Q20 ${y - 9} 40 ${y}T80 ${y}T120 ${y}T160 ${y}V170H0Z`} clipPath={`url(#${id})`} className="mf-liquid" />
      <path d={BODY} stroke="currentColor" strokeWidth="7" strokeLinejoin="round" />
      <path d="M54 18H106" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
