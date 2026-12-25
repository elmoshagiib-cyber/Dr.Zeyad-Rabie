/**
 * بعد الدفع: الماكينة بتطبع الفاتورة سطر سطر من المجرى، وتفضل متعلقة لحد ما الطالب يشدها بإيده أو يدوس «اقطعها».
 * لما تتقطع بيقدر يحفظها صورة، وهي نفسها محفوظة في حسابه.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import { PiArrowDownBold, PiArrowLeftBold, PiCheckBold, PiDownloadSimpleBold, PiScissorsFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { useReceipt, readOut } from "@/features/receipt/useReceipt";
import type { Receipt } from "@/features/receipt/draw";
import { Art, EASE } from "./kit";
import { loadReceipt, type Order } from "./parts";

const TEAR = 96;
/** الورقة بتطلع دفعات زي طابعة الكاشير، مش حركة واحدة ناعمة */
const STEPS = [0, 0.09, 0.09, 0.2, 0.2, 0.27, 0.27, 0.41, 0.41, 0.5, 0.5, 0.66, 0.66, 0.74, 0.74, 0.9, 0.9, 1];
const TIMES = STEPS.map((_, i) => i / (STEPS.length - 1));

export function Print({ o, onGo }: { o: Order; onGo: () => void }) {
  const [r, setR] = useState<Receipt | null>(null), { d, bad, saved, save } = useReceipt(r);
  const [phase, setPhase] = useState<"wait" | "print" | "hang" | "torn">("wait"), [held, setHeld] = useState(false);
  const pull = useMotionValue(0), side = useMotionValue(0), tilt = useTransform(pull, [0, TEAR], [0, -2.6]), y = useTransform(pull, (v) => v * 0.55);
  const from = useRef<{ x: number; y: number } | null>(null), state = useRef(phase); state.current = phase;
  const calm = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

  useEffect(() => { let on = true; loadReceipt(o).then((x) => on && setR(x)); return () => { on = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (d && state.current === "wait") setPhase(calm ? "hang" : "print"); }, [d, calm]);

  const tear = useCallback(() => {
    if (state.current !== "hang") return;
    state.current = "torn"; from.current = null; setHeld(false); setPhase("torn");
    navigator.vibrate?.(18);
    const s = calm ? { duration: 0 } : ({ type: "spring", stiffness: 190, damping: 17 } as const);
    animate(pull, 62, s); animate(side, 0, s);
  }, [calm, pull, side]);
  const cut = () => { if (state.current !== "hang") return; if (calm) return tear(); animate(pull, TEAR, { duration: 0.34, ease: "easeIn", onComplete: tear }); };

  const down = (e: React.PointerEvent) => { if (phase !== "hang") return; e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, y: e.clientY }; setHeld(true); };
  const move = (e: React.PointerEvent) => { const f = from.current; if (!f) return; const n = Math.max(0, e.clientY - f.y); pull.set(n); side.set((e.clientX - f.x) * 0.06); if (n >= TEAR) tear(); };
  const up = () => { if (!from.current) return; from.current = null; setHeld(false); animate(pull, 0, { type: "spring", stiffness: 420, damping: 22 }); animate(side, 0, { duration: 0.2 }); };

  const main = "ck-btn flex h-[62px] w-full cursor-pointer items-center justify-center gap-3 rounded-full text-[18.500px] font-black";
  return (
    <div className="pr mt-1 grid max-lg:pb-[130px] items-center gap-x-14 lg:mt-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
      <motion.div initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease: EASE }} className="max-lg:text-center">
        <h1 className="ck-h text-[clamp(32px,4.800vw,64px)] font-black leading-[1.45]">الكورس {kashida("اتفتح", 1)}</h1>
        <p className="ck-m text-[16.500px] font-bold leading-[1.75] max-md:hidden lg:text-[21px]">«{o.course.title.trim()}» بقى في كورساتك</p>
      </motion.div>
      {/* الماكينة والورقة */}
      <div className="pr-stage ck-paper relative mx-auto mt-3 w-full max-w-[460px] rounded-[30px] pb-[74px] md:mt-5 lg:row-span-2 lg:mt-0">
        <div className={`pm relative z-0 mx-auto overflow-hidden rounded-[30px] px-6 pb-9 pt-4 ${phase === "print" ? "pr-hum" : ""}`}>
          <Art />
          <div className="relative flex items-center justify-between"><img src="/images/brand/alkemiaei-solo-white.svg" alt="" className="h-[34px] w-auto" draggable={false} /><span role="status" className="flex items-center gap-2.5 text-[16px] font-extrabold text-white">{phase === "torn" ? "اتطبعت" : phase === "hang" ? "جاهزة" : "بنطبع الفاتورة"}<i className={`block h-3 w-3 rounded-full bg-[#EACD2C] ${phase === "print" || phase === "wait" ? "pr-led" : ""}`} /></span></div>
          <i aria-hidden className="pm-slot absolute inset-x-[7%] bottom-4 block h-[14px] rounded-full" />
        </div>
        <div className="pr-win relative z-10 -mt-[23px]">
          {d ? <div className="relative mx-auto" style={{ width: `min(340px, 76vw, max(262px, calc((100dvh - var(--pr-off)) * ${d.w / d.h})))` }}>
            <motion.div initial={{ y: "-101%" }} animate={{ y: phase === "print" ? STEPS.map((s) => `${-101 + 101 * s}%`) : phase === "wait" ? "-101%" : "0%" }} transition={phase === "print" ? { duration: 3.500, times: TIMES, ease: "linear" } : { duration: 0 }} onAnimationComplete={() => state.current === "print" && setPhase("hang")}>
              <motion.div style={{ y, x: side, rotate: tilt, transformOrigin: "100% 0%", touchAction: phase === "hang" ? "none" : "auto" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={`relative ${phase === "hang" ? (held ? "cursor-grabbing" : "cursor-grab") : ""}`}>
                {/* باقي الرول: بيبان وهو بيشد، ويرجع جوه لما تتقطع */}
                {phase !== "torn" && <i aria-hidden className="absolute inset-x-0 bottom-[calc(100%-14px)] block h-[90px] bg-[#FFFFFF]" />}
                <img src={d.url} alt={r ? readOut(r) : ""} width={d.w} height={d.h} draggable={false} className={`pr-paper relative block h-auto w-full select-none ${phase === "torn" ? "" : "pr-lock"}`} />
              </motion.div>
            </motion.div>
          </div> : !bad && <div aria-hidden className="h-[46dvh]" />}
          {/* سنان القطع قدام الورقة */}
          <svg aria-hidden className="pr-teeth pointer-events-none absolute inset-x-[7%] top-0 z-20 h-[10px] w-[86%]" preserveAspectRatio="none" viewBox="0 0 240 9"><path d={`M0 0H240V3${Array.from({ length: 24 }, (_, i) => `L${235 - i * 10} 9L${230 - i * 10} 3`).join("")}Z`} /></svg>
        </div>
      </div>
      <div className="pr-act z-30 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:px-4 max-lg:pb-[max(10px,env(safe-area-inset-bottom))] max-lg:pt-3 lg:static lg:mt-8 lg:max-w-[430px] lg:self-start lg:py-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={bad ? "bad" : phase === "torn" ? "torn" : phase === "hang" ? "hang" : "print"} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mx-auto grid max-w-[560px] gap-2.5 max-lg:grid-cols-2 lg:mx-0">
            {bad ? <p className="ck-m text-[16px] font-bold leading-[1.75] max-lg:col-span-2">الفاتورة ماتطبعتش هنا، بس هي محفوظة في حسابك.</p>
              : phase === "torn" ? <button type="button" onClick={save} className={`${main} ck-off ck-t`}>{saved ? <><PiCheckBold size={20} /> تمام</> : <><PiDownloadSimpleBold size={22} /> {touch ? "احفظها" : "احفظها صورة"}</>}</button>
              : phase === "hang" ? <button type="button" onClick={cut} className={`${main} ck-on`}><PiScissorsFill size={23} /> اقطعها</button>
              : <span className={`${main} ck-off ck-m !cursor-default`}>ثانية واحدة</span>}
            <button type="button" onClick={onGo} className={`${main} ${phase === "torn" || bad ? "ck-on" : "ck-off ck-t"} ${bad ? "max-lg:col-span-2" : ""}`}>ابدأ أول درس <PiArrowLeftBold size={18} /></button>
            {!bad && <p className="ck-m flex min-h-[28px] items-center justify-center gap-2 text-center text-[15.500px] font-bold leading-[1.7] max-lg:col-span-2 lg:justify-start lg:text-[17px]">{phase === "hang" ? <><PiArrowDownBold size={17} className="pr-hint shrink-0" /> أو شد الورقة لتحت بإيدك</> : phase === "torn" ? "هتلاقيها دايمًا في حسابك، في الفواتير" : ""}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
      <style>{`
        .pr { --pr-off: 404px; } @media (min-width: 768px) { .pr { --pr-off: 500px; } } @media (min-width: 1024px) { .pr { --pr-off: 282px; } }
        .pr-win { clip-path: inset(0 -60px -400px -60px); } .pr-teeth { fill: #17112B; } html.dark .pr-teeth { fill: #0B0714; }
        .pr-paper { filter: drop-shadow(0 10px 18px rgba(20,16,31,.16)); } html.dark .pr-paper { filter: none; } .pr-lock { pointer-events: none; -webkit-touch-callout: none; }
        .pr-act { background: var(--pg); } @media (min-width: 1024px) { .pr-act { background: none; } }
        @media (prefers-reduced-motion: no-preference) { .pr-hum { animation: pr-hum .16s linear infinite; } .pr-led { animation: pr-led .7s steps(2, jump-none) infinite; } .pr-hint { animation: pr-hint 1.5s ease-in-out infinite; } }
        @keyframes pr-hum { 50% { transform: translateY(1px); } } @keyframes pr-led { 50% { opacity: .25; } } @keyframes pr-hint { 50% { transform: translateY(6px); } }
      `}</style>
    </div>
  );
}
