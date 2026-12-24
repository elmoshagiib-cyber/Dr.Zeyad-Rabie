/**
 * المختبر الافتراضي: شاشة كاملة فيها كاس وموقد وترمومتر.
 * ارمي فلز بالدوس عليه أو اسحبه فوق الكاس، سخّن، ميّل الكاس، وكل تفاعل جديد بيتسجّل في دفتر الاكتشافات.
 */
import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiArrowCounterClockwiseBold, PiDropFill, PiEyedropperFill, PiFireFill, PiFlaskFill, PiNotebookFill, PiWarningFill, PiXBold } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { useTheme } from "@/context/ThemeContext";
import { LabEngine, type Indicator, type Status } from "./engine";
import { METALS, noReaction, reactionOf, TOTAL, type Metal, type Mode } from "./reactions";

const EASE = [0.22, 0.8, 0.24, 1] as const;
const NUM = { fontFamily: "'Geist Variable', Arial, sans-serif" };
const KEY = "lab-found";
/** المعادلة: الأرقام الصغيرة تحت */
const Eq = ({ t }: { t: string }) => <bdi dir="ltr" className="inline-block" style={NUM}>{t.split(/([₀-₉]+)/).map((x, i) => (i % 2 ? <sub key={i} className="text-[.66em]">{[...x].map((c) => "₀₁₂₃₄₅₆₇₈₉".indexOf(c))}</sub> : x))}</bdi>;
const LIQ: Record<Mode, string> = { water: "في الميه", acid: "في الحمض" };
const INDICATORS: { k: Indicator; t: string }[] = [{ k: "none", t: "من غير كاشف" }, { k: "phph", t: "فينولفثالين" }, { k: "litmus", t: "عباد الشمس" }];
const PH: Record<Status["ph"], string> = { acid: "حمضي", neutral: "متعادل", base: "قاعدي" };

type Note = { id: number; head: string; eq?: string; text: string; boom?: boolean; first: boolean };

export default function VirtualLab({ onClose }: { onClose: () => void }) {
  const { isDark } = useTheme();
  const cv = useRef<HTMLCanvasElement>(null);
  const eng = useRef<LabEngine | null>(null);
  const [st, setSt] = useState<Status>({ temp: 25, volume: 0, boiling: false, mode: "water", ph: "neutral", gas: false });
  const [power, setPower] = useState(0);
  const [ind, setInd] = useState<Indicator>("none");
  const [note, setNote] = useState<Note | null>(null);
  const [book, setBook] = useState(false);
  const [hint, setHint] = useState(true);
  const [ghost, setGhost] = useState<{ m: Metal; x: number; y: number } | null>(null);
  const [found, setFound] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } });
  const seen = useRef(found); seen.current = found;

  useEffect(() => {
    if (!cv.current) return;
    const e = new LabEngine(cv.current, {
      onStatus: setSt,
      onReact: (m, mode, r) => {
        const id = `${m.s}-${mode}`, first = !!r && !seen.current.includes(id);
        if (first) setFound((f) => { const n = [...f, id]; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* مش مهم */ } return n; });
        setNote({ id: Date.now(), head: `${m.name} ${LIQ[mode]}`, eq: r?.eq, text: r ? r.text : noReaction(m.s, mode), boom: r?.boom, first });
      },
      onPop: () => setNote({ id: Date.now(), head: "اختبار الغاز", eq: "2H₂ + O₂ → 2H₂O", text: "فرقعة! يبقى الغاز اللي طلع هيدروجين، واشتعل مع أكسجين الهوا.", first: false }),
    });
    eng.current = e;
    e.add(false); e.add(false);
    e.start();
    const ro = new ResizeObserver(() => e.resize()); ro.observe(cv.current);
    const vis = () => (document.hidden ? e.stop() : e.start()); document.addEventListener("visibilitychange", vis);
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && onClose(); window.addEventListener("keydown", esc);
    const old = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { e.stop(); ro.disconnect(); document.removeEventListener("visibilitychange", vis); window.removeEventListener("keydown", esc); document.body.style.overflow = old; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (eng.current) eng.current.dark = isDark; }, [isDark]);
  useEffect(() => { if (eng.current) eng.current.power = power / 100; }, [power]);
  useEffect(() => { if (eng.current) eng.current.indicator = ind; }, [ind]);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 11000); return () => clearTimeout(t); }, [note]);

  const at = (e: PE) => { const r = cv.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  /* ميل الكاس */
  const grab = useRef<number | null>(null);
  const down = (e: PE) => { const [x, y] = at(e); if (!eng.current?.hit(x, y)) return; grab.current = x; setHint(false); setNote(null); e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: PE) => { if (grab.current !== null) eng.current?.tilt(at(e)[0] - grab.current); };
  const up = () => { grab.current = null; eng.current?.release(); };
  /* الفلز: دوسة بترميه، وسحبة لفوق بتمسكه */
  const pick = useRef<{ m: Metal; x: number; y: number; on: boolean } | null>(null);
  const mDown = (m: Metal) => (e: PE) => { pick.current = { m, x: e.clientX, y: e.clientY, on: false }; e.currentTarget.setPointerCapture(e.pointerId); };
  const mMove = (e: PE) => { const p = pick.current; if (!p) return; if (!p.on && p.y - e.clientY > 12) p.on = true; if (p.on) setGhost({ m: p.m, x: e.clientX, y: e.clientY }); };
  const mUp = (e: PE) => {
    const p = pick.current; pick.current = null; setGhost(null); if (!p?.on) return;
    const [x, y] = at(e); if (y < cv.current!.clientHeight - 20) eng.current?.drop(p.m, x, y);
  };
  const dragged = useRef(false);

  const pct = (t: number) => Math.max(4, Math.min(100, t));
  const empty = st.volume < 8, hotC = st.temp > 75 ? "#EF4444" : st.temp > 45 ? "#F59E0B" : "#6323E6";
  const btn = "vl-b flex h-[50px] items-center justify-center gap-2 rounded-[17px] px-4 text-[15px] font-black active:scale-[.96]";

  return createPortal(
    <MotionConfig reducedMotion="user">
      <motion.div dir="rtl" role="dialog" aria-modal="true" aria-label="المختبر الافتراضي" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.5, ease: EASE }} className="vl fixed inset-0 z-[210] flex flex-col lg:flex-row">
        {/* المشهد */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing" />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-4 pt-[max(14px,env(safe-area-inset-top))] lg:px-7 lg:pt-6">
            <h2 className="text-[clamp(23px,2.5vw,38px)] font-black leading-[1.5] text-white">{kashida("المختبر", 2)}</h2>
            <span className="pointer-events-auto flex items-center gap-2">
              <button type="button" onClick={() => setBook(true)} className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[14.5px] font-black text-[#17112B]"><PiNotebookFill size={20} className="text-[#6323E6]" /> <bdi className="tabular-nums">{found.length} / {TOTAL}</bdi></button>
              <button type="button" onClick={onClose} aria-label="اقفل المختبر" className="bg-white text-[#17112B] flex h-11 w-11 items-center justify-center rounded-full"><PiXBold size={18} /></button>
            </span>
          </div>

          {/* الترمومتر وحالة المحلول */}
          <div className="pointer-events-none absolute bottom-[104px] left-3 flex w-[62px] flex-col items-center rounded-[24px] bg-white pb-3 pt-3.5 text-[#17112B] lg:bottom-[120px] lg:left-8 lg:w-[74px]">
            <span className="relative block h-[clamp(66px,12vh,140px)] w-[13px] rounded-full bg-[#E9E9EC]"><i className="absolute inset-x-[2.5px] bottom-0 block rounded-t-full transition-[height,background-color] duration-300" style={{ height: `${pct(st.temp)}%`, background: hotC }} /></span>
            <i className="-mt-1.5 block h-[25px] w-[25px] rounded-full transition-colors duration-300" style={{ background: hotC }} />
            <b dir="ltr" className="mt-1.5 text-[18px] font-black leading-none tabular-nums">{st.temp}°</b>
            <span className="mt-1.5 text-[12.5px] font-extrabold leading-none">{empty ? "فاضي" : st.boiling ? "بيغلي" : PH[st.ph]}</span>
          </div>

          {/* طلع غاز؟ يختبره بشظية مشتعلة */}
          <AnimatePresence>
            {st.gas && <motion.button type="button" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.35, ease: EASE }} onClick={() => { setNote(null); eng.current?.splint(); }} className="absolute bottom-[104px] right-3 flex w-[82px] flex-col items-center gap-1.5 rounded-[24px] bg-[#EACD2C] px-2 py-3.5 text-[13px] font-black leading-[1.5] text-[#17112B] active:scale-95 lg:bottom-[120px] lg:right-8 lg:w-[104px] lg:text-[15px]"><PiFireFill size={28} />اختبر الغاز بشظية</motion.button>}
          </AnimatePresence>

          {/* اللي حصل */}
          <AnimatePresence mode="wait">
            {note ? (
              <motion.div key={note.id} role="status" initial={{ opacity: 0, y: -18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4, ease: EASE }} onClick={() => setNote(null)}
                className={`absolute inset-x-4 top-[max(68px,calc(env(safe-area-inset-top)+56px))] mx-auto max-w-[470px] cursor-pointer rounded-[26px] bg-white px-5 py-4 text-[#17112B] lg:top-[92px]`}>
                <span className="flex items-center gap-2 text-[14px] font-extrabold">{note.boom && <PiWarningFill size={19} className="text-[#DC2626]" />}{note.head}{note.first && <b className="mr-auto rounded-full bg-[#EACD2C] px-3 text-[13px] font-black leading-[1.9] text-[#17112B]">اكتشاف جديد</b>}</span>
                {note.eq ? <b className="mt-1 block text-right text-[clamp(16px,4.6vw,21px)] font-extrabold leading-[1.6] text-[#6323E6]"><Eq t={note.eq} /></b> : <b className="mt-0.5 block text-[18px] font-black leading-[1.6]">مفيش تفاعل</b>}
                <p className="text-[14.5px] font-bold leading-[1.75]">{note.text}{note.boom ? " ممنوع تتجرّب بره المختبر ده." : ""}</p>
              </motion.div>
            ) : hint || empty ? (
              <motion.p key={empty ? "e" : "h"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-6 top-[max(72px,calc(env(safe-area-inset-top)+60px))] text-center text-[15.5px] font-extrabold leading-[1.8] text-white lg:top-[92px] lg:text-[19px]">{empty ? "الكاس فاضي. زوّد ميه أو حمض وابدأ" : "ارمي فلز في الكاس، أو ميّله بإيدك"}</motion.p>
            ) : null}
          </AnimatePresence>
        </div>

        {/* الأدوات */}
        <div className="vl-panel relative z-10 -mt-7 shrink-0 rounded-t-[32px] px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-4 lg:mt-0 lg:flex lg:rounded-none lg:w-[400px] lg:flex-col lg:justify-center lg:overflow-y-auto lg:px-7">
          <h3 className="vl-t mb-4 text-[21px] font-black max-lg:hidden">اختار فلز وارميه في الكاس</h3>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-2.5 lg:overflow-visible lg:px-0">
            {METALS.map((m) => {
              const done = (["water", "acid"] as Mode[]).filter((x) => reactionOf(m.s, x)).every((x) => found.includes(`${m.s}-${x}`)) && !!reactionOf(m.s, "acid");
              return (
                <button key={m.s} type="button" aria-label={`ارمي ${m.name}`} onPointerDown={(e) => { dragged.current = false; mDown(m)(e); }} onPointerMove={(e) => { mMove(e); if (pick.current?.on) dragged.current = true; }} onPointerUp={mUp} onPointerCancel={() => { pick.current = null; setGhost(null); }}
                  onClick={() => { if (!dragged.current) { eng.current?.drop(m); setHint(false); } }} className={`vl-el relative flex h-[78px] w-[70px] shrink-0 cursor-grab touch-pan-x select-none flex-col items-center justify-center rounded-[20px] active:scale-[.94] lg:h-[88px] lg:w-auto ${done ? "vl-el--done" : ""}`}>
                  <span className="absolute left-2.5 top-1.5 text-[11.5px] font-bold tabular-nums" style={NUM}>{m.n}</span>
                  <b className="mt-2 text-[25px] font-extrabold leading-none" style={NUM}>{m.s}</b>
                  <span className="mt-1.5 text-[12px] font-extrabold leading-[1.3]">{m.name}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-[1fr_1fr_50px] gap-2 lg:mt-5">
            <button type="button" onClick={() => eng.current?.add(false)} className={btn}><PiDropFill size={20} className="text-[#4FB3F6]" /> ميّه</button>
            <button type="button" onClick={() => eng.current?.add(true)} className={btn}><PiFlaskFill size={20} className="vl-acid" /> حمض <bdi style={NUM}>HCl</bdi></button>
            <button type="button" onClick={() => { eng.current?.reset(); setPower(0); setNote(null); }} aria-label="فضّي الكاس وابدأ من جديد" className={`${btn} px-0`}><PiArrowCounterClockwiseBold size={20} /></button>
          </div>

          <div className="mt-2 flex items-center gap-1 lg:mt-3">
            <PiEyedropperFill size={21} className="vl-ac ml-1.5 shrink-0" aria-hidden />
            <div role="group" aria-label="الكاشف" className="vl-seg grid flex-1 grid-cols-3 rounded-[16px] p-1">
              {INDICATORS.map((x) => <button key={x.k} type="button" aria-pressed={ind === x.k} onClick={() => setInd(x.k)} className={`relative h-10 rounded-[12px] text-[13.5px] font-extrabold ${ind === x.k ? "vl-on" : "vl-m"}`}>{ind === x.k && <motion.span layoutId="vl-seg" className="vl-pill absolute inset-0 rounded-[12px]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}<span className="relative">{x.t}</span></button>)}
            </div>
          </div>

          <label className="mt-3 flex items-center gap-3 lg:mt-5">
            <PiFireFill size={23} className={power ? "text-[#F97316]" : "vl-m"} aria-hidden />
            <span className="sr-only">الموقد</span>
            <input type="range" min={0} max={100} value={power} onChange={(e) => setPower(Number(e.target.value))} dir="ltr" className="vl-range flex-1" style={{ ["--v" as string]: `${power}%` }} />
            <span className="vl-t w-[58px] text-left text-[14px] font-black tabular-nums">{power ? `${power}%` : "مطفي"}</span>
          </label>
        </div>

        {ghost && <span aria-hidden className="vl-el pointer-events-none fixed z-10 flex h-[62px] w-[58px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[17px] text-[24px] font-extrabold" style={{ left: ghost.x, top: ghost.y, ...NUM }}>{ghost.m.s}</span>}

        {/* دفتر الاكتشافات */}
        <AnimatePresence>
          {book && (
            <div className="absolute inset-0 z-20">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBook(false)} className="absolute inset-0 bg-black/55" />
              <motion.div initial={{ y: "100vh" }} animate={{ y: 0 }} exit={{ y: "100vh" }} transition={{ type: "spring", stiffness: 340, damping: 36 }} className="vl-sheet absolute inset-x-0 bottom-0 flex max-h-[84dvh] flex-col rounded-t-[30px] md:inset-0 md:m-auto md:h-fit md:max-w-[560px] md:rounded-[36px]">
                <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-6 md:px-8">
                  <span><h3 className="vl-t text-[24px] font-black leading-[1.5]">دفتر {kashida("الاكتشافات", 2)}</h3><p className="vl-m text-[14.5px] font-bold leading-[1.7]">{found.length === TOTAL ? "اكتشفت كل التفاعلات" : `اكتشفت ${found.length} من ${TOTAL} تفاعل`}</p></span>
                  <button type="button" onClick={() => setBook(false)} aria-label="اقفل الدفتر" className="vl-chip flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><PiXBold size={17} /></button>
                </div>
                <ul className="overflow-y-auto px-5 pb-[max(22px,env(safe-area-inset-bottom))] md:px-8 md:pb-8">
                  {METALS.flatMap((m) => (["water", "acid"] as Mode[]).filter((x) => reactionOf(m.s, x)).map((x) => ({ m, x, r: reactionOf(m.s, x)!, on: found.includes(`${m.s}-${x}`) }))).sort((a, b) => Number(b.on) - Number(a.on)).map(({ m, x, r, on }) => (
                    <li key={m.s + x} className="vl-row flex items-center gap-3.5 py-3">
                      <span className={`flex h-[46px] w-[43px] shrink-0 items-center justify-center rounded-[14px] text-[19px] font-extrabold ${on ? "bg-[#EACD2C] text-[#17112B]" : "vl-off"}`} style={NUM}>{on ? m.s : "؟"}</span>
                      <span className="min-w-0 flex-1"><b className="vl-t block text-[15.5px] font-black leading-[1.6]">{on ? `${m.name} ${LIQ[x]}` : `جرّب ${m.name} ${LIQ[x]}`}</b>{on && <span className="vl-m block text-right text-[14.5px] font-bold leading-[1.6]"><Eq t={r.eq} /></span>}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        <style>{`
          .vl { background: #FFFFFF; } html.dark .vl { background: #0B0B0D; }
          .vl-t { color: #17112B; } html.dark .vl-t { color: #F5F5F7; } .vl-m { color: #63636B; } html.dark .vl-m { color: #A0A0AA; } .vl-ac { color: #6323E6; } html.dark .vl-ac { color: #EACD2C; }
          .vl-chip, .vl-b { background: #F2F2F3; color: #17112B; } html.dark :is(.vl-chip, .vl-b) { background: #1F1F24; color: #F5F5F7; } .vl-b { transition: transform .15s; } .vl-acid { color: #A8C436; }
          .vl-panel { background: #FFFFFF; } html.dark .vl-panel { background: #121215; }
          .vl-el { background: #6323E6; color: #FFFFFF; transition: transform .15s; } .vl-el--done { background: #EACD2C; color: #17112B; }
          .vl-seg { background: #F2F2F3; } html.dark .vl-seg { background: #1F1F24; } .vl-pill { background: #6323E6; } html.dark .vl-pill { background: #EACD2C; } .vl-on { color: #FFFFFF; } html.dark .vl-on { color: #17112B; }
          .vl-range { -webkit-appearance: none; appearance: none; height: 34px; background: transparent; cursor: pointer; } .vl-range::-webkit-slider-runnable-track { height: 10px; border-radius: 9px; background: linear-gradient(#F97316, #F97316) 0/var(--v) 100% no-repeat, var(--tr); } .vl-range::-moz-range-track { height: 10px; border-radius: 9px; background: var(--tr); } .vl-range::-moz-range-progress { height: 10px; border-radius: 9px; background: #F97316; }
          .vl-range { --tr: #E9E9EC; } html.dark .vl-range { --tr: #2A2A30; } .vl-range::-webkit-slider-thumb { -webkit-appearance: none; margin-top: -8px; height: 26px; width: 26px; border-radius: 50%; background: #FFFFFF; border: 6px solid #F97316; } .vl-range::-moz-range-thumb { height: 14px; width: 14px; border-radius: 50%; background: #FFFFFF; border: 6px solid #F97316; }
          .vl-sheet { background: #FFFFFF; } html.dark .vl-sheet { background: #17171A; } .vl-row + .vl-row { border-top: 1px solid #EDEDF0; } html.dark .vl-row + .vl-row { border-top-color: #26262B; } .vl-off { background: #F2F2F3; color: #8A8A93; } html.dark .vl-off { background: #26262B; color: #8A8A93; }
          .vl button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .vl :is(button, input):focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
        `}</style>
      </motion.div>
    </MotionConfig>,
    document.body,
  );
}
