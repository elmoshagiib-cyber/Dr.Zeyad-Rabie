/**
 * شرح الفورم من غير فيديو: بيسيب الخانة اللي بيشرحها واضحة ويعمل بلور للباقي،
 * وسهم بيشاور عليها، وتحت زرار "التالي".
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, MotionConfig, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { kashida } from "@/components/ui/KTitle";

/** at = قيمة data-tour على العنصر */
export type TourStop = { at: string; title: string; text: string };
const PAD = 8;
const GAP = 58; // مكان السهم

export default function AuthTour({ stops, open, onClose }: { stops: TourStop[]; open: boolean; onClose: () => void }) {
  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>{open && <Tour key="tour" stops={stops} onClose={onClose} />}</AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}

// بيتعمل من جديد كل مرة يتفتح، فبيبدأ دايمًا من الأول
function Tour({ stops, onClose }: { stops: TourStop[]; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [side, setSide] = useState<{ below: boolean; y: number; cx: number; arrow: boolean } | null>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0), w = useMotionValue(0), h = useMotionValue(0);
  const card = useRef<HTMLDivElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const placed = useRef(false);
  const stop = stops[i];

  const hole = useTransform([x, y, w, h], ([a, b, c, d]: number[]) => {
    const r = Math.min(24, c / 2, d / 2);
    return `path(evenodd, "M-20 -20H3000V4000H-20Z M${a + r} ${b}h${c - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${d - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(c - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(d - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z")`;
  });

  useEffect(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = old; };
  }, []);

  useLayoutEffect(() => {
    if (!stop) return;
    const el = document.querySelector<HTMLElement>(`[data-tour="${stop.at}"]`);
    if (!el) return;
    if (!el.closest("header, footer")) {
      // الخانة والشرح مع بعض في نص الشاشة
      const r = el.getBoundingClientRect();
      window.scrollTo({ top: Math.max(0, window.scrollY + r.top - Math.max((document.querySelector("form.rw > header")?.getBoundingClientRect().bottom || 0) + PAD + 6, (window.innerHeight - r.height - PAD * 2 - GAP - (card.current?.offsetHeight || 190)) / 2)) });
    }
    const place = () => {
      const r = el.getBoundingClientRect();
      const to = [Math.max(6, r.left - PAD), r.top - PAD, Math.min(window.innerWidth - 12, r.width + PAD * 2), r.height + PAD * 2];
      [x, y, w, h].forEach((v, n) => (placed.current && !reduce ? animate(v, to[n], { type: "spring", stiffness: 260, damping: 30 }) : v.set(to[n])));
      placed.current = true;
      const ch = card.current?.offsetHeight || 190;
      const under = window.innerHeight - (to[1] + to[3]);
      const below = under > ch + GAP + 12 || under > to[1];
      const gap = Math.min(GAP, (below ? under : to[1]) - ch - 10); // شاشة قصيرة: المسافة بتصغر
      setSide({ below, y: below ? to[1] + to[3] + gap : to[1] - gap - ch, cx: to[0] + to[2] / 2, arrow: gap > 48 });
    };
    place();
    window.addEventListener("resize", place);
    const t = setTimeout(() => nextBtn.current?.focus({ preventScroll: true }), 60);
    return () => { window.removeEventListener("resize", place); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  const last = i === stops.length - 1;
  return (
          <motion.div dir="rtl" role="dialog" aria-modal="true" aria-label="شرح الصفحة" className="rw fixed inset-0 z-[110]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}
            onKeyDown={(e) => { if (e.key === "Escape") onClose(); if (e.key === "Tab") { e.preventDefault(); const b = [...(card.current?.querySelectorAll("button") || [])] as HTMLElement[]; b[(b.indexOf(document.activeElement as HTMLElement) + 1) % b.length]?.focus(); } }}>
            <motion.div style={{ clipPath: hole }} className="absolute inset-0 bg-black/55 backdrop-blur-[7px]" />
            <motion.div style={{ x, y, width: w, height: h }} className="pointer-events-none absolute left-0 top-0 rounded-[24px] ring-[2.5px] ring-[#EACD2C]" />
            {side && (
              <>
                {side.arrow && <svg key={`a${i}`} viewBox="0 0 60 50" className="pointer-events-none absolute h-[46px] w-[55px] text-[#EACD2C]" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"
                  style={{ left: side.cx - 27, top: side.below ? side.y - 52 : undefined, bottom: side.below ? undefined : window.innerHeight - side.y - (card.current?.offsetHeight || 190) - 52, transform: side.below ? undefined : "scaleY(-1)" }}>
                  <motion.path d="M48 47C50 28 42 16 27 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.16, duration: 0.32 }} />
                  <motion.path d="M29 20L26 6L40 6" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.42, duration: 0.2 }} />
                </svg>}
                <motion.div ref={card} initial={false} animate={{ y: side.y }} transition={{ type: "spring", stiffness: 260, damping: 30 }} className="rw-body absolute inset-x-5 top-0 rounded-[24px] p-5 md:mx-auto md:max-w-[440px]">
                  <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, delay: 0.08 }} aria-live="polite">
                    <h2 className="rw-h text-[20px] font-black leading-[1.5]">{kashida(stop.title, 2)}</h2>
                    <p className="rw-m mt-1 min-h-[52px] text-[14.5px] font-bold leading-[26px]">{stop.text}</p>
                  </motion.div>
                  <div className="mt-4 flex items-center gap-3">
                    <button ref={nextBtn} type="button" onClick={() => (last ? onClose() : setI(i + 1))} className="rw-cta h-[48px] flex-1 rounded-[15px] text-[15.5px] font-black">{last ? kashida("تمام فهمت", 2) : kashida("التالي", 2)}</button>
                    {!last && <button type="button" onClick={onClose} className="rw-m h-[48px] px-3 text-[14.5px] font-black">تخطي</button>}
                    <span className="flex gap-1" aria-label={`${i + 1} من ${stops.length}`}>
                      {stops.map((s, n) => <span key={s.at} className={`h-[6px] rounded-full transition-all duration-300 ${n === i ? "rw-bar w-[18px]" : "rw-off w-[6px]"}`} />)}
                    </span>
                  </div>
                </motion.div>
              </>
            )}
            {!side && <div ref={card} className="invisible absolute h-[190px]" />}
          </motion.div>
  );
}
