/** موجة سايل بتتكرر على أي عرض: hang = نازلة من شريط فوق، ومن غيرها = سطح سايل طالع لفوق */
import { useEffect } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

const wave = (color: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 12' preserveAspectRatio='none'><path fill='${color}' d='M0 0V6C20 12 60 12 80 6S140 0 160 6V0Z'/></svg>`)}")`;

export function Wave({ color, w = 160, h = 12, dur = 8, back = false, hang = false, className = "" }: { color: string; w?: number; h?: number; dur?: number; back?: boolean; hang?: boolean; className?: string }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute inset-x-0 block overflow-hidden ${className}`} style={{ height: h, transform: hang ? undefined : "scaleY(-1)" }}>
      <i className="lq-run absolute inset-y-0 left-0 block" style={{ width: `calc(100% + ${w}px)`, backgroundImage: wave(color), backgroundSize: `${w}px 100%`, backgroundRepeat: "repeat-x", ["--lq" as string]: `${-w}px`, animationDuration: `${dur}s`, animationDirection: back ? "reverse" : "normal" }} />
    </span>
  );
}

/** حافة النافبار على الفون: بتتموّج بهدوء، وبتعلى سنة مع سرعة الاسكرول */
export function LiquidEdge() {
  const still = useReducedMotion();
  const push = useMotionValue(1);
  const scaleY = useSpring(push, { stiffness: 120, damping: 9, mass: 0.7 });
  useEffect(() => {
    if (still) return;
    let y = 0, el: EventTarget | null = null, t = 0;
    const on = (e: Event) => {
      const n = e.target === document ? window.scrollY : (e.target as Element).scrollTop ?? 0;
      if (el !== e.target) { el = e.target; y = n; return; }
      push.set(1 + Math.min(Math.abs(n - y) / 26, 1.1));
      y = n;
      clearTimeout(t);
      t = window.setTimeout(() => push.set(1), 90);
    };
    document.addEventListener("scroll", on, { capture: true, passive: true });
    return () => { document.removeEventListener("scroll", on, { capture: true } as EventListenerOptions); clearTimeout(t); };
  }, [push, still]);
  return (
    <motion.span aria-hidden className="nb-edge pointer-events-none absolute inset-x-0 top-[calc(100%-1px)] block h-[15px] origin-top web:md:hidden" style={{ scaleY }}>
      <span className="dark:hidden">
        <Wave hang back color="#EACD2C" w={210} h={15} dur={11} className="top-0" />
        <Wave hang color="#6323E6" w={170} h={11} dur={7} className="top-0" />
      </span>
      {/* الداكن: الشريط غامق، والأصفر بيبان في الموجة اللي ورا */}
      <span className="hidden dark:block">
        <Wave hang back color="#EACD2C" w={210} h={15} dur={11} className="top-0" />
        <Wave hang color="#17171B" w={170} h={11} dur={7} className="top-0" />
      </span>
    </motion.span>
  );
}
