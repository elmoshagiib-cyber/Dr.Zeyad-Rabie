/**
 * المنصة شغالة قدام الزائر على التابلت والتليفون في نفس الوقت:
 * الصفحة بتنزل، وبعدها دوسة على الشريط اللي تحت تفتح اللي بعدها. كل الصور من التطبيق نفسه (public/images/m/live).
 * كل صفحة طبقتين: المحتوى الطويل (page) وفوقه النافبار والشريط ثابتين (bar).
 */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { PiClipboardTextFill, PiGraduationCapFill, PiHouseFill, PiNotePencilFill } from "react-icons/pi";

/** h = طول صورة المحتوى، x = مكان التاب من اليمين (٪) */
export const SHOTS = [
  { k: "home", t: "الرئيسية", I: PiHouseFill, p: { h: 1500, x: 12.9 }, d: { h: 1240, x: 25.2 } },
  { k: "courses", t: "كورساتك", I: PiGraduationCapFill, p: { h: 844, x: 31.4 }, d: { h: 815, x: 37.6 } },
  { k: "hw", t: "واجباتك", I: PiNotePencilFill, p: { h: 844, x: 68.6 }, d: { h: 830, x: 62.4 } },
  { k: "exams", t: "امتحاناتك", I: PiClipboardTextFill, p: { h: 844, x: 87.1 }, d: { h: 1051, x: 74.8 } },
] as const;
const N = SHOTS.length;

/** الصفحة المفتوحة، وبتتقلب لوحدها طول ما القسم باين */
export function useLive() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.35 }), still = useReducedMotion();
  const [s, set] = useState({ at: 0, down: false, tap: false, n: 0 });
  useEffect(() => {
    if (!seen || still) return;
    const t = [setTimeout(() => set((v) => ({ ...v, down: true })), 1100), setTimeout(() => set((v) => ({ ...v, tap: true })), 3900), setTimeout(() => set((v) => ({ at: (v.at + 1) % N, down: false, tap: false, n: v.n + 1 })), 4450)];
    return () => t.forEach(clearTimeout);
  }, [seen, still, s.n]);
  return { ref, ...s, go: (at: number) => set((v) => ({ at, down: false, tap: false, n: v.n + 1 })) };
}
type Live = ReturnType<typeof useLive>;

const Pic = ({ src, w, h, className = "" }: { src: string; w: number; h: number; className?: string }) => (
  <>
    <img src={`/images/m/live/${src}-light.webp`} alt="" width={w} height={h} loading="lazy" draggable={false} className={`block h-auto w-full dark:hidden ${className}`} />
    <img src={`/images/m/live/${src}-dark.webp`} alt="" width={w} height={h} loading="lazy" draggable={false} className={`hidden h-auto w-full dark:block ${className}`} />
  </>
);
function Screen({ live, tablet = false }: { live: Live; tablet?: boolean }) {
  const { at, down, tap, go } = live, W = tablet ? 1180 : 390, H = tablet ? 790 : 844, pre = tablet ? "t" : "p", next = (at + 1) % N;
  return (
    <span className="relative block overflow-hidden" style={{ aspectRatio: `${W}/${H}` }}>
      {SHOTS.map((s, i) => {
        // المفتوحة واللي بعدها بس، عشان التحميل يفضل خفيف
        if (i !== at && i !== next && i !== (at + N - 1) % N) return null;
        const h = (tablet ? s.d : s.p).h, on = i === at;
        return (
          <motion.span key={s.k} aria-hidden={!on} className="absolute inset-0 block" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={on ? { duration: 0.35 } : { duration: 0, delay: 0.35 }} style={{ zIndex: on ? 2 : 1 }}>
            <motion.span className="block" initial={false} animate={{ y: on && down ? `${-Math.min((h - H) / h, 0.4) * 100}%` : "0%" }} transition={on && down ? { duration: 2.2, ease: [0.45, 0, 0.15, 1] } : { duration: 0, delay: on ? 0 : 0.35 }}><Pic src={`${pre}-${s.k}-page`} w={W} h={h} /></motion.span>
            <span className="absolute inset-0 block"><Pic src={`${pre}-${s.k}-bar`} w={W} h={H} /></span>
          </motion.span>
        );
      })}
      {/* الشريط بيتداس بجد */}
      {SHOTS.map((s, i) => <button key={s.k} type="button" tabIndex={-1} aria-hidden onClick={() => go(i)} className="absolute bottom-0 z-[3] h-[11%] translate-x-1/2 cursor-pointer" style={{ right: `${(tablet ? s.d : s.p).x}%`, width: tablet ? "12%" : "18%" }} />)}
      <AnimatePresence>
        {tap && <motion.i key="tap" aria-hidden initial={{ scale: 1.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 2.1, opacity: 0 }} transition={{ duration: 0.32 }} className="ld-tap absolute z-[4] block aspect-square translate-x-1/2 rounded-full" style={{ right: `${(tablet ? SHOTS[next].d : SHOTS[next].p).x}%`, bottom: tablet ? "1.500%" : "2%", width: tablet ? "4.600%" : "12.500%" }} />}
      </AnimatePresence>
    </span>
  );
}
/** أزرار الصفحات */
export function LiveTabs({ live, className = "" }: { live: Live; className?: string }) {
  return (
    <div role="tablist" aria-label="صفحات من التطبيق" className={`flex ${className}`}>
      {SHOTS.map((s, i) => { const on = live.at === i; return (
        <button key={s.k} type="button" role="tab" aria-selected={on} onClick={() => live.go(i)} className={`relative flex h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 text-[clamp(13.500px,3.700vw,16.500px)] font-black transition-colors duration-300 ${on ? "text-white" : ""}`}>
          {on && <motion.i layoutId="ld-on" className="absolute inset-0 block rounded-full bg-[#17112B]" transition={{ type: "spring", stiffness: 380, damping: 34 }} />}
          <s.I size={20} className="relative max-[420px]:hidden" /><span className="relative">{s.t}</span>
        </button>); })}
    </div>
  );
}
/** الجهازين وشّهم للزائر من غير ميل، والتليفون قدام التابلت. المقاسات كلها نسبة من عرض المسرح (cqw) */
export default function LiveDevices({ live, className = "" }: { live: Live; className?: string }) {
  const inn = (y: number, delay: number) => ({ initial: { y, opacity: 0 }, whileInView: { y: 0, opacity: 1 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.9, delay, ease: [0.22, 0.8, 0.24, 1] as const } });
  return (
    <div ref={live.ref} role="group" aria-label="المنصة على التابلت والموبايل" className={`ld relative ${className}`}>
      <motion.div {...inn(70, 0)} className="ld-t ld-body absolute"><i aria-hidden className="ld-cam absolute left-1/2 block -translate-x-1/2 rounded-full bg-[#3A3A42]" /><span className="ld-ts block overflow-hidden"><Screen live={live} tablet /></span></motion.div>
      <motion.div {...inn(110, 0.12)} className="ld-p ld-body absolute">
        <span className="ld-ps relative block overflow-hidden">
          <span aria-hidden dir="ltr" className="ld-bar relative flex items-center justify-between">
            <b className="font-bold leading-none" style={{ fontFamily: "'Geist Variable', Arial, sans-serif", fontSize: "1em" }}>9:41</b>
            <i className="absolute left-1/2 top-[.75em] h-[1.600em] w-[5.200em] -translate-x-1/2 rounded-full bg-black dark:ring-1 dark:ring-[#26262B]" />
            <svg viewBox="0 0 34 10" className="h-[.85em] w-[2.800em]" fill="currentColor"><rect x="0" y="6" width="2" height="4" rx=".7" /><rect x="3" y="4" width="2" height="6" rx=".7" /><rect x="6" y="2" width="2" height="8" rx=".7" /><rect x="9" y="0" width="2" height="10" rx=".7" /><rect x="16.500" y="1" width="14.500" height="8.500" rx="2.600" fill="none" stroke="currentColor" strokeOpacity=".5" /><rect x="18" y="2.500" width="10.500" height="5.500" rx="1.400" /><rect x="32" y="3.800" width="1.300" height="3" rx=".6" opacity=".5" /></svg>
          </span>
          <Screen live={live} />
        </span>
      </motion.div>
      <style>{`
        .ld { container-type: inline-size; } .ld-body { isolation: isolate; background: #0A0A0C; } .ld-t { z-index: 1; } .ld-p { z-index: 2; }
        .ld-t { right: 0; top: 0; width: 90cqw; padding: 1.500cqw; border-radius: 3.400cqw; box-shadow: inset 0 0 0 1.5px #3A3A40, 0 0 0 2px #A7A39B, 0 2.600cqw 4cqw -2cqw rgba(23,17,43,.5); } .ld-ts { border-radius: 2cqw; background: #FFFFFF; } .ld-cam { top: .55cqw; width: .5cqw; height: .5cqw; }
        .ld-p { left: 0; top: 9cqw; width: 25.500cqw; padding: .75cqw; border-radius: 4.200cqw; box-shadow: inset 0 0 0 1.5px #3A3A40, 0 0 0 2px #A7A39B, 0 2.400cqw 4cqw -1cqw rgba(23,17,43,.65); } .ld-ps { border-radius: 3.500cqw; background: #FFFFFF; color: #0A0A0C; }
        .ld-bar { font-size: 1.050cqw; height: 3em; padding: .4em 1.900em 0; } html.dark :is(.ld-ts, .ld-ps) { background: #000000; color: #FFFFFF; }
        .ld-tap { background: rgba(255,255,255,.55); box-shadow: 0 0 0 2px #FFFFFF, 0 2px 10px rgba(0,0,0,.35); }
        /* الموبايل: التليفون كامل، والتابلت وراه خارج من حافة اللوح */
        @media (max-width: 767px) {
          .ld-t { right: 5cqw; width: 136cqw; padding: 2.200cqw; border-radius: 6cqw; } .ld-ts { border-radius: 4cqw; } .ld-cam { top: .8cqw; width: .8cqw; height: .8cqw; }
          .ld-p { left: 5cqw; top: 12cqw; width: 45cqw; padding: 1.500cqw; border-radius: 8cqw; } .ld-ps { border-radius: 6.600cqw; } .ld-bar { font-size: 2cqw; }
        }
      `}</style>
    </div>
  );
}
