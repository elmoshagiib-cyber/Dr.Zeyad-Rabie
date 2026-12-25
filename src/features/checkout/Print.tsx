/**
 * بعد الدفع: جهاز طباعة بشاشة بتعد النسبة، والفاتورة بتطلع منه سطر سطر وبتتفرد وهي نازلة.
 * بعدها يشدها بإيده (بصوت تمزيق بيعلى مع الشد) أو يدوس «اقطعها» (تحت أو على الجهاز نفسه)، ويحفظها صورة.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useMotionValueEvent, useTransform } from "framer-motion";
import { PiArrowDownBold, PiArrowLeftBold, PiCheckBold, PiDownloadSimpleBold, PiScissorsFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { useReceipt, readOut } from "@/features/receipt/useReceipt";
import type { Receipt } from "@/features/receipt/draw";
import { crackle, slice, snap, wake } from "@/features/receipt/sound";
import { Chem } from "@/components/ui/Chem";
import { EASE } from "./kit";
import { loadReceipt, type Order } from "./parts";

const TEAR = 110;
/** الورقة بتطلع دفعات زي طابعة الكاشير، مش حركة واحدة ناعمة */
const STEPS = [0, 0.07, 0.07, 0.15, 0.15, 0.2, 0.2, 0.34, 0.34, 0.42, 0.42, 0.5, 0.5, 0.66, 0.66, 0.73, 0.73, 0.88, 0.88, 1];
const TIMES = STEPS.map((_, i) => i / (STEPS.length - 1));

export function Print({ o, onGo }: { o: Order; onGo: () => void }) {
  const [r, setR] = useState<Receipt | null>(null), { d, bad, saved, save } = useReceipt(r);
  const [phase, setPhase] = useState<"wait" | "print" | "hang" | "torn">("wait"), [held, setHeld] = useState(false);
  const out = useMotionValue(0), slide = useTransform(out, (p) => `${-101 + 101 * p}%`), curl = useTransform(out, [0, 0.85, 1], [-34, -20, 0]);
  const [pc, setPc] = useState(0); useMotionValueEvent(out, "change", (v) => setPc(Math.round(v * 100)));
  const pull = useMotionValue(0), side = useMotionValue(0), tilt = useTransform(pull, [0, TEAR], [0, -3.4]), y = useTransform(pull, (v) => v * 0.5);
  const from = useRef<{ x: number; y: number; last: number } | null>(null), state = useRef(phase); state.current = phase;
  const calm = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

  useEffect(() => { let on = true; loadReceipt(o).then((x) => on && setR(x)); return () => { on = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!d || state.current !== "wait") return;
    if (calm) { out.set(1); setPhase("hang"); return; }
    setPhase("print");
    const c = animate(out, STEPS, { duration: 3.9, times: TIMES, ease: "easeInOut", delay: 0.35, onComplete: () => setPhase("hang") });
    return () => c.stop();
  }, [d, calm, out]);

  const tear = useCallback((loud = true) => {
    if (state.current !== "hang") return;
    state.current = "torn"; from.current = null; setHeld(false); setPhase("torn");
    if (loud) snap();
    navigator.vibrate?.([12, 24, 22]);
    const s = calm ? { duration: 0 } : ({ type: "spring", stiffness: 150, damping: 13 } as const);
    animate(pull, 66, s); animate(side, 0, s);
  }, [calm, pull, side]);
  const cut = () => { if (state.current !== "hang") return; wake(); slice(); if (calm) return tear(false); animate(pull, TEAR, { duration: 0.36, ease: "easeIn", onComplete: () => tear(false) }); };

  const down = (e: React.PointerEvent) => { if (phase !== "hang") return; wake(); e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, y: e.clientY, last: 0 }; setHeld(true); };
  const move = (e: React.PointerEvent) => {
    const f = from.current; if (!f) return;
    const n = Math.max(0, e.clientY - f.y); pull.set(Math.min(n, TEAR)); side.set((e.clientX - f.x) * 0.06);
    if (n - f.last > 9) { f.last = n; crackle(Math.min(1, n / TEAR)); }
    if (n >= TEAR) tear();
  };
  const up = () => { if (!from.current) return; from.current = null; setHeld(false); animate(pull, 0, { type: "spring", stiffness: 420, damping: 22 }); animate(side, 0, { duration: 0.2 }); };

  const main = "ck-btn flex h-[62px] w-full cursor-pointer items-center justify-center gap-3 rounded-full text-[18.500px] font-black", busy = phase === "print" || phase === "wait";
  return (
    <div className="pr mt-1 grid items-center gap-x-14 max-lg:pb-[130px] lg:mt-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
      <motion.div initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease: EASE }} className="max-lg:text-center">
        <h1 className="ck-h text-[clamp(32px,4.800vw,64px)] font-black leading-[1.45]">الكورس {kashida("اتفتح", 1)}</h1>
        <p className="ck-m text-[16.500px] font-bold leading-[1.75] max-md:hidden lg:text-[21px]">«{o.course.title.trim()}» بقى في كورساتك</p>
      </motion.div>
      {/* الماكينة والورقة */}
      <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: EASE }} className="pd relative mx-auto mt-3 w-full max-w-[480px] overflow-hidden rounded-[34px] pb-[78px] md:mt-5 lg:row-span-2 lg:mt-0">
        <Chem o={0.12} k={1.35} />
        {/* الجهاز */}
        <div className={`relative px-3 pt-3 md:px-4 md:pt-4 ${phase === "print" ? "pr-hum" : ""}`}>
          <i aria-hidden className="mx-auto block h-[13px] w-[72%] rounded-t-[13px] bg-[#CFB114]" />
          <div className="relative rounded-[28px] bg-[#EACD2C] p-3 pb-[50px] md:p-3.5 md:pb-[52px]">
            <div className="flex items-stretch gap-3">
              {/* الشاشة */}
              <div role="status" aria-label={busy ? "بتتطبع" : phase === "hang" ? "الفاتورة جاهزة" : "اتطبعت"} className="flex min-w-0 flex-1 flex-col justify-center rounded-[18px] bg-[#17112B] px-4 py-2.5 text-white">
                <div className="flex items-baseline justify-between"><span className="text-[17px] font-black leading-[1.5]">{phase === "torn" ? "بالهنا" : phase === "hang" ? "جاهزة" : "بتتطبع"}</span><bdi dir="ltr" className="text-[24px] font-black leading-[1.3] text-[#EACD2C] tabular-nums">{pc}%</bdi></div>
                <div aria-hidden className="mt-1.5 flex gap-[3px]">{Array.from({ length: 22 }, (_, i) => <i key={i} className={`block h-[11px] flex-1 rounded-[2.500px] transition-colors duration-150 ${pc > (i / 22) * 100 ? "bg-[#EACD2C]" : "bg-[#3B3353]"}`} />)}</div>
              </div>
              <span aria-hidden className="hidden grid-cols-3 content-center gap-[7px] px-1 md:grid">{Array.from({ length: 12 }, (_, i) => <i key={i} className="block h-[7px] w-[7px] rounded-full bg-[#17112B]" />)}</span>
              <button type="button" onClick={cut} disabled={phase !== "hang"} aria-label="اقطع الفاتورة" className="pr-k relative flex w-[72px] shrink-0 items-center justify-center rounded-[18px] bg-[#6323E6] text-white"><PiScissorsFill size={29} /></button>
            </div>
            <i aria-hidden className="absolute inset-x-0 bottom-0 block h-[38px] rounded-b-[28px] bg-[#DDBF1F]" /><i aria-hidden className="absolute inset-x-[6%] bottom-[13px] block h-[14px] rounded-full bg-[#17112B]" />
          </div>
        </div>
        <div className="pr-win relative z-10 -mt-[20px]">
          {d ? <div className="relative mx-auto" style={{ perspective: 900, width: `min(340px, 74vw, max(258px, calc((100dvh - var(--pr-off)) * ${d.w / d.h})))` }}>
            <motion.div style={{ y: slide, rotateX: curl, transformOrigin: "50% 0%" }}>
              <motion.div style={{ y, x: side, rotate: tilt, transformOrigin: "100% 0%", touchAction: phase === "hang" ? "none" : "auto" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={`relative ${phase === "hang" ? (held ? "cursor-grabbing" : "pr-sway cursor-grab") : ""}`}>
                {/* باقي الرول: بيبان وهو بيشد، ويرجع جوه لما تتقطع */}
                {phase !== "torn" && <i aria-hidden className="absolute inset-x-0 bottom-[calc(100%-12px)] block h-[100px] bg-[#6323E6]" />}
                <img src={d.url} alt={r ? readOut(r) : ""} width={d.w} height={d.h} draggable={false} className={`pr-paper relative block h-auto w-full select-none ${phase === "torn" ? "" : "pr-lock"}`} />
              </motion.div>
            </motion.div>
          </div> : !bad && <div aria-hidden className="h-[46dvh]" />}
          {/* سنان القطع قدام الورقة */}
          <svg aria-hidden className="pr-teeth pointer-events-none absolute inset-x-[8.500%] top-0 z-20 h-[8px] w-[83%]" preserveAspectRatio="none" viewBox="0 0 240 9"><path d={`M0 0H240V3${Array.from({ length: 40 }, (_, i) => `L${237 - i * 6} 9L${234 - i * 6} 3`).join("")}Z`} /></svg>
        </div>
      </motion.div>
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
        .pr { --pr-off: 446px; } @media (min-width: 768px) { .pr { --pr-off: 540px; } } @media (min-width: 1024px) { .pr { --pr-off: 330px; } }
        .pr-win { clip-path: inset(0 -80px -400px -80px); } .pr-teeth { fill: #17112B; } .pr-k { box-shadow: 0 5px 0 #4814B0; margin-bottom: 5px; transition: transform .12s, box-shadow .12s, opacity .2s; } .pr-k:not(:disabled) { cursor: pointer; } .pr-k:not(:disabled):active, .pr-k:disabled { transform: translateY(4px); box-shadow: 0 1px 0 #4814B0; } .pr-lock { pointer-events: none; -webkit-touch-callout: none; }
        .pr-act { background: var(--pg); } @media (min-width: 1024px) { .pr-act { background: none; } }
        @media (prefers-reduced-motion: no-preference) { .pr-hum { animation: pr-hum .16s linear infinite; } .pr-hint { animation: pr-hint 1.5s ease-in-out infinite; } .pr-sway { animation: pr-sway 1.1s ease-in-out 2; transform-origin: 50% 0; } }
        @keyframes pr-hum { 50% { transform: translateY(1px); } } @keyframes pr-hint { 50% { transform: translateY(6px); } } @keyframes pr-sway { 30% { translate: 1.5px 0; rotate: -.5deg; } 70% { translate: -1.5px 0; rotate: .5deg; } }
      `}</style>
    </div>
  );
}
