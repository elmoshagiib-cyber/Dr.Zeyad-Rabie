/**
 * المختبر الافتراضي: شاشة كاملة فيها كاس وموقد وترمومتر.
 * الفلزات مكعبات على رفوف: بتتمسك وتترمي في الكاس (أو بدوسة)، سخّن، ميّل الكاس، وكل تفاعل جديد بيتسجّل في دفتر الاكتشافات.
 */
import { memo, useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiArrowCounterClockwiseBold, PiFireFill, PiHandGrabbing, PiHandGrabbingFill, PiNotebookFill, PiWarningFill, PiXBold } from "react-icons/pi";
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
const INDICATORS: { k: Indicator; t: string; c?: string }[] = [{ k: "none", t: "من غير كاشف" }, { k: "phph", t: "فينولفثالين", c: "#F0439B" }, { k: "litmus", t: "عباد الشمس", c: "#2F6BFF" }];
/** مكعب الفلز: نفس شكله على الرف وفي الإيد وفي الكاس */
const Cube = ({ m, className = "", style }: { m: Metal; className?: string; style?: React.CSSProperties }) => <span className={`vl-cube relative flex items-center justify-center font-extrabold leading-none ${className}`} style={{ background: m.color, ...NUM, ...style }}><i className="absolute left-[12%] top-[10%] text-[.44em] font-bold not-italic leading-none tabular-nums">{m.n}</i><span className="translate-y-[12%]">{m.s}</span></span>;
/** زجاجة المحلول */
const Bottle = ({ c, t }: { c: string; t: string }) => (
  <svg viewBox="0 0 60 78" aria-hidden className="h-full w-auto shrink-0" style={{ direction: "ltr" }}><rect x="21" y="2" width="18" height="10" rx="3.500" fill="#6323E6" className="vl-cap" /><path d="M23 12H37V20C37 24 54 25 54 38V66A10 10 0 0 1 44 76H16A10 10 0 0 1 6 66V38C6 25 23 24 23 20Z" className="vl-glass" /><path d="M11 40H49V65A6 6 0 0 1 43 71H17A6 6 0 0 1 11 65Z" fill={c} /><rect x="6" y="45" width="48" height="18" fill="#FFFFFF" /><text x="30" y="58.500" textAnchor="middle" fontSize="13" fontWeight="800" fill="#17112B" style={NUM}>{t}</text></svg>
);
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
  const box = useRef<HTMLDivElement>(null), shelf = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState(false); // الإيد اللي بتوري الطالب يعمل إيه
  const [ghost, setGhost] = useState<Metal | null>(null), hand = useRef<HTMLSpanElement>(null);
  const [fly, setFly] = useState<{ m: Metal; id: number; a: number[]; b: number[] } | null>(null);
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
    eng.current = e; const later = setTimeout(() => setDemo(true), 2800);
    e.add(false); e.add(false);
    e.start();
    const ro = new ResizeObserver(() => e.resize()); ro.observe(cv.current);
    const vis = () => (document.hidden ? e.stop() : e.start()); document.addEventListener("visibilitychange", vis);
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && onClose(); window.addEventListener("keydown", esc);
    const old = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { clearTimeout(later); e.stop(); ro.disconnect(); document.removeEventListener("visibilitychange", vis); window.removeEventListener("keydown", esc); document.body.style.overflow = old; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (eng.current) eng.current.dark = isDark; }, [isDark]);
  useEffect(() => { if (eng.current) eng.current.power = power / 100; }, [power]);
  useEffect(() => { if (eng.current) eng.current.indicator = ind; }, [ind]);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 11000); return () => clearTimeout(t); }, [note]);

  const at = (e: PE) => { const r = cv.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const stopDemo = () => setDemo(false);
  /* سرعة الإيد: عشان الرمية تبقى رمية */
  const trail = useRef<number[][]>([]);
  const mark = (e: PE) => { const t = performance.now(); trail.current = [...trail.current.filter((q) => t - q[2] < 90), [e.clientX, e.clientY, t]]; };
  const speed = () => { const now = performance.now(); trail.current = trail.current.filter((q) => now - q[2] < 90); const a = trail.current[0], b = trail.current[trail.current.length - 1]; const dt = a && b ? (b[2] - a[2]) / 1000 : 0; return dt > 0.015 ? [((b[0] - a[0]) / dt) * 0.55, ((b[1] - a[1]) / dt) * 0.55] : [0, 0]; };
  /* على المشهد: يا يمسك فلز وقع على الترابيزة، يا يميّل الكاس */
  const grab = useRef<number | "piece" | null>(null);
  const down = (e: PE) => {
    const [x, y] = at(e), g = eng.current; if (!g) return;
    if (g.take(x, y)) grab.current = "piece"; else if (g.hit(x, y)) grab.current = x; else return;
    trail.current = []; stopDemo(); setNote(null); e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PE) => { const [x, y] = at(e); mark(e); if (grab.current === "piece") eng.current?.carry(x, y); else if (grab.current !== null) eng.current?.tilt(x - grab.current); };
  const up = () => { if (grab.current === "piece") { const [vx, vy] = speed(); eng.current?.free(vx, vy); } grab.current = null; eng.current?.release(); };
  /* المكعب من على الرف: بيتمسك ويمشي مع الإيد، ودوسة سريعة بتطيّره لوحده لحد الكاس */
  const pick = useRef<{ m: Metal; x: number; y: number; on: boolean } | null>(null);
  const place = (e: PE) => { if (hand.current) hand.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -62%)`; };
  const mDown = (m: Metal) => (e: PE) => { pick.current = { m, x: e.clientX, y: e.clientY, on: false }; trail.current = []; e.currentTarget.setPointerCapture(e.pointerId); };
  const mMove = (e: PE) => {
    const p = pick.current; if (!p) return; mark(e);
    if (!p.on) {
      const dx = e.clientX - p.x, dy = p.y - e.clientY, rail = !!shelf.current && shelf.current.scrollWidth > shelf.current.clientWidth + 4;
      if (rail && e.pointerType !== "mouse" ? dy < 9 : Math.hypot(dx, dy) < 6) return;
      p.on = true; stopDemo(); setNote(null); setGhost(p.m);
    }
    place(e); const [x, y] = at(e); eng.current?.aim(x, y);
  };
  const mEnd = (e: PE, cancel = false) => {
    const p = pick.current; pick.current = null; setGhost(null); if (!p) return;
    const g = eng.current!; g.aim();
    const r = cv.current!.getBoundingClientRect(), [x, y] = at(e);
    if (p.on) { if (!cancel && x > 0 && x < r.width && y < r.height - 24) g.drop(p.m, x, y, ...(speed() as [number, number])); return; }
    if (cancel) return;
    toss(p.m, e.currentTarget as HTMLElement);
  };
  const toss = (m: Metal, el: HTMLElement) => {
    stopDemo(); setNote(null);
    const c = el.getBoundingClientRect(), r = cv.current!.getBoundingClientRect(), q = eng.current!.mouth;
    setFly({ m, id: Date.now(), a: [c.left + c.width / 2, c.top + c.height / 2], b: [r.left + q.x, r.top + Math.max(30, q.y)] });
  };

  const pct = (t: number) => Math.max(4, Math.min(100, t));
  const size = eng.current?.mouth.size ?? 40, empty = st.volume < 8, hotC = st.temp > 75 ? "#EF4444" : st.temp > 45 ? "#F59E0B" : "#6323E6";
  const ready = (m: Metal) => (["water", "acid"] as Mode[]).filter((x) => reactionOf(m.s, x));

  return createPortal(
    <MotionConfig reducedMotion="user">
      <motion.div dir="rtl" role="dialog" aria-modal="true" aria-label="المختبر الافتراضي" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.5, ease: EASE }} ref={box} className="vl fixed inset-0 z-[210] flex flex-col lg:flex-row">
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
            ) : demo || empty ? (
              <motion.p key={empty ? "e" : "h"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`${empty ? "" : "[@media(max-height:690px)_and_(max-width:1023px)]:hidden"} pointer-events-none absolute inset-x-6 top-[max(72px,calc(env(safe-area-inset-top)+60px))] text-center text-[15.5px] font-extrabold leading-[1.8] text-white lg:top-[92px] lg:text-[19px]`}>{empty ? "الكاس فاضي. زوّد ميه أو حمض وابدأ" : "امسك الفلز واسحبه لحد الكاس وسيبه"}</motion.p>
            ) : null}
          </AnimatePresence>
        </div>

        {/* الأدوات: الرفوف، والمحاليل، والكاشف، والموقد */}
        <div className="vl-panel relative z-10 -mt-7 shrink-0 rounded-t-[32px] px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-4 md:px-7 lg:mt-0 lg:flex lg:w-[clamp(400px,33vw,480px)] lg:flex-col lg:justify-between lg:gap-3 lg:overflow-y-auto lg:rounded-none lg:px-7 lg:py-5">
          <div className="flex items-center justify-between gap-3 max-lg:hidden">
            <h3 className="vl-t text-[27px] font-black leading-[1.4]">{kashida("الفلزات", 2)}</h3>
            <button type="button" onClick={() => setDemo(true)} className="vl-chip flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-black"><PiHandGrabbingFill size={21} className="vl-ac" /> وريني أعمل إيه</button>
          </div>
          <div ref={shelf} className="vl-shelf no-scrollbar -mx-4 -mt-1.5 overflow-x-auto px-4 pt-1.5 lg:mt-0 lg:pt-0 md:-mx-7 md:px-7 lg:mx-0 lg:overflow-visible lg:px-0">
            <div className="vl-rows grid w-max min-w-full gap-x-1 lg:w-full lg:gap-x-0">
              {METALS.map((m) => {
                const need = ready(m), done = need.length > 0 && need.every((x) => found.includes(`${m.s}-${x}`));
                return (
                  <button key={m.s} type="button" aria-label={`${m.name}: اسحبه للكاس أو دوس عليه`} data-m={m.s} onPointerDown={mDown(m)} onPointerMove={mMove} onPointerUp={(e) => mEnd(e)} onPointerCancel={(e) => mEnd(e, true)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toss(m, e.currentTarget); } }} className="vl-spot group relative flex w-full min-w-[62px] cursor-grab touch-pan-x select-none flex-col items-center lg:min-w-0 lg:touch-none">
                    <span className="relative block h-[50px] w-[50px] lg:h-[clamp(44px,6.9vh,66px)] lg:w-[clamp(44px,6.9vh,66px)]"><i className="vl-gone absolute inset-0 rounded-[15px]" />{ghost !== m && <Cube m={m} className="h-full w-full rounded-[15px] text-[21px] transition-transform duration-200 group-hover:-translate-y-1.5 group-active:scale-95 lg:text-[clamp(20px,3.2vh,26px)]" />}{done && <i className="absolute -right-1.5 -top-1.5 h-[17px] w-[17px] rounded-full border-[3px] border-[var(--bg)] bg-[#EACD2C]" />}</span>
                    <span className="vl-plank block h-[7px] w-full" />
                    <span className="vl-t block pb-2 pt-1 text-[13px] font-extrabold leading-[1.4] lg:pb-2.5 lg:text-[14px]">{m.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-1.5 grid grid-cols-[1fr_1fr_52px] gap-2 lg:mt-0 lg:grid-cols-[1fr_1fr_64px] lg:gap-2.5">
            {([[false, "#4FB3F6", "H₂O", "ميّه"], [true, "#C9E265", "HCl", "حمض"]] as const).map(([acid, c, f, t]) => <button key={f} type="button" onClick={() => { eng.current?.add(acid); }} aria-label={`زوّد ${t}`} className="vl-b flex h-[56px] items-center justify-center gap-2.5 rounded-[19px] py-1.5 text-[16px] font-black active:scale-[.96] lg:h-[clamp(66px,11vh,92px)] lg:gap-3.5 lg:rounded-[26px] lg:py-2.5 lg:text-[19px]"><Bottle c={c} t={f} /> {t}</button>)}
            <button type="button" onClick={() => { eng.current?.reset(); setPower(0); setNote(null); }} aria-label="فضّي الكاس وابدأ من جديد" title="فضّي الكاس" className="vl-b flex items-center justify-center rounded-[19px] active:scale-[.96] lg:rounded-[26px]"><PiArrowCounterClockwiseBold size={22} /></button>
          </div>

          <div role="group" aria-label="الكاشف" className="vl-seg mt-2 grid grid-cols-3 rounded-[19px] p-1 lg:mt-0 lg:rounded-[24px] lg:p-1.5">
            {INDICATORS.map((x) => <button key={x.k} type="button" aria-pressed={ind === x.k} onClick={() => setInd(x.k)} className={`relative h-[42px] rounded-[15px] text-[13px] font-extrabold min-[380px]:text-[14px] lg:h-[50px] lg:rounded-[19px] lg:text-[15.500px] ${ind === x.k ? "vl-on" : "vl-t"}`}>{ind === x.k && <motion.span layoutId="vl-seg" className="vl-pill absolute inset-0 rounded-[inherit]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}<span className="relative flex items-center justify-center gap-1.5">{x.c && <svg viewBox="0 0 16 20" aria-hidden className="h-[17px] w-[14px]"><path d="M8 1C8 1 15 8.500 15 13A7 6.500 0 0 1 1 13C1 8.500 8 1 8 1Z" fill={x.c} stroke="#FFFFFF" strokeWidth="1.600" /></svg>}{x.t}</span></button>)}
          </div>

          <label className="vl-heat mt-2 flex items-center gap-3 rounded-[19px] px-4 py-1 lg:mt-0 lg:rounded-[24px] lg:py-3">
            <PiFireFill size={25} className={power ? "text-[#F97316]" : "vl-m"} aria-hidden />
            <span className="vl-t text-[15px] font-black lg:text-[17px]">الموقد</span>
            <input type="range" min={0} max={100} value={power} onChange={(e) => setPower(Number(e.target.value))} dir="ltr" className="vl-range min-w-0 flex-1" style={{ ["--v" as string]: `${power}%` }} />
            <span className="vl-t w-[48px] text-left text-[15px] font-black tabular-nums">{power ? `${power}%` : "مطفي"}</span>
          </label>
        </div>

        {/* الفلز في الإيد */}
        {ghost && <span ref={hand} aria-hidden className="pointer-events-none fixed left-0 top-0 z-30" style={{ transform: "translate(-200px,-200px)" }}><Cube m={ghost} className="rotate-[-7deg]" style={{ width: size + 8, height: size + 8, borderRadius: size * 0.26, fontSize: size * 0.46 }} /></span>}
        {fly && <motion.span key={fly.id} aria-hidden className="pointer-events-none fixed left-0 top-0 z-30" initial={{ x: fly.a[0] - size / 2, y: fly.a[1] - size / 2, rotate: 0 }} animate={{ x: fly.b[0] - size / 2, y: [fly.a[1] - size / 2, Math.min(fly.a[1], fly.b[1]) - size / 2 - 46, fly.b[1] - size / 2], rotate: -14 }} transition={{ duration: 0.5, ease: "easeInOut", y: { duration: 0.5, times: [0, 0.62, 1], ease: ["easeOut", "easeIn"] } }} onAnimationComplete={() => { const r = cv.current?.getBoundingClientRect(); if (r) eng.current?.drop(fly.m, fly.b[0] - r.left, fly.b[1] - r.top, 0, 160); setFly(null); }}><Cube m={fly.m} style={{ width: size, height: size, borderRadius: size * 0.24, fontSize: size * 0.44 }} /></motion.span>}
        <AnimatePresence>{demo && !ghost && !book && !empty && <Demo box={box} cv={cv} eng={eng} />}</AnimatePresence>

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
          .vl-chip, .vl-b { background: #F2F2F3; color: #17112B; } html.dark :is(.vl-chip, .vl-b) { background: #1F1F24; color: #F5F5F7; } .vl-b { transition: transform .15s; }
          .vl-panel { background: #FFFFFF; } html.dark .vl-panel { background: #121215; }
          .vl { --bg: #FFFFFF; } html.dark .vl { --bg: #121215; }
          .vl-cube { color: #17112B; box-shadow: inset 0 -4px 0 rgba(23,17,43,.17), inset 0 3px 0 rgba(255,255,255,.42); } .vl-gone { border: 2px dashed #D5D5DB; } html.dark .vl-gone { border-color: #3A3A42; }
          .vl-plank { background: #6323E6; } html.dark .vl-plank { background: #4814B0; } .vl-cap { fill: #17112B; } html.dark .vl-cap { fill: #EACD2C; } .vl-glass { fill: #DEDEE4; } html.dark .vl-glass { fill: #3A3A44; }
          .vl-rows { grid-template-columns: repeat(10, 1fr); } @media (max-width: 1023px) and (max-height: 720px) { .vl-rows { grid-template-columns: repeat(20, 1fr); } } @media (min-width: 1024px) { .vl-rows { grid-template-columns: repeat(5, 1fr); } }
          @media (max-width: 1023px) { .vl-spot:nth-child(10n + 1) .vl-plank { border-radius: 0 4px 4px 0; } .vl-spot:nth-child(10n) .vl-plank { border-radius: 4px 0 0 4px; } .vl-rows { column-gap: 0; } } @media (min-width: 1024px) { .vl-spot:nth-child(5n + 1) .vl-plank { border-radius: 0 4px 4px 0; } .vl-spot:nth-child(5n) .vl-plank { border-radius: 4px 0 0 4px; } }
          .vl-heat { background: #F2F2F3; } html.dark .vl-heat { background: #1F1F24; }
          .vl-seg { background: #F2F2F3; } html.dark .vl-seg { background: #1F1F24; } .vl-pill { background: #6323E6; } html.dark .vl-pill { background: #EACD2C; } .vl-on { color: #FFFFFF; } html.dark .vl-on { color: #17112B; }
          .vl-range { -webkit-appearance: none; appearance: none; height: 34px; background: transparent; cursor: pointer; } .vl-range::-webkit-slider-runnable-track { height: 10px; border-radius: 9px; background: linear-gradient(#F97316, #F97316) 0/var(--v) 100% no-repeat, var(--tr); } .vl-range::-moz-range-track { height: 10px; border-radius: 9px; background: var(--tr); } .vl-range::-moz-range-progress { height: 10px; border-radius: 9px; background: #F97316; }
          .vl-range { --tr: #DADAE0; } html.dark .vl-range { --tr: #37373F; } .vl-range::-webkit-slider-thumb { -webkit-appearance: none; margin-top: -8px; height: 26px; width: 26px; border-radius: 50%; background: #FFFFFF; border: 6px solid #F97316; } .vl-range::-moz-range-thumb { height: 14px; width: 14px; border-radius: 50%; background: #FFFFFF; border: 6px solid #F97316; }
          .vl-sheet { background: #FFFFFF; } html.dark .vl-sheet { background: #17171A; } .vl-row + .vl-row { border-top: 1px solid #EDEDF0; } html.dark .vl-row + .vl-row { border-top-color: #26262B; } .vl-off { background: #F2F2F3; color: #8A8A93; } html.dark .vl-off { background: #26262B; color: #8A8A93; }
          .vl button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .vl :is(button, input):focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
        `}</style>
      </motion.div>
    </MotionConfig>,
    document.body,
  );
}

/** إيد بتمسك مكعب الصوديوم من على الرف وتوديه للكاس، وبتعيد لحد ما الطالب يجرّب بنفسه */
const Demo = memo(function Demo({ box, cv, eng }: { box: React.RefObject<HTMLDivElement | null>; cv: React.RefObject<HTMLCanvasElement | null>; eng: React.RefObject<LabEngine | null> }) {
  const [p, setP] = useState<{ a: number[]; b: number[]; m: Metal } | null>(null);
  useEffect(() => {
    const m = METALS[1], el = box.current?.querySelector<HTMLElement>(`[data-m="${m.s}"] > span`), r = cv.current?.getBoundingClientRect(), q = eng.current?.mouth;
    el?.parentElement?.parentElement?.parentElement?.scrollTo?.({ left: 0, behavior: "smooth" });
    if (!el || !r || !q) return;
    const go = () => { const c = el.getBoundingClientRect(), k = cv.current!.getBoundingClientRect(), w = eng.current!.mouth; setP({ m, a: [c.left + c.width / 2, c.top + c.height / 2], b: [k.left + w.x, k.top + w.y] }); };
    const t = setTimeout(go, 250); window.addEventListener("resize", go);
    return () => { clearTimeout(t); window.removeEventListener("resize", go); };
  }, [box, cv, eng]);
  if (!p) return null;
  const [ax, ay] = p.a, [bx, by] = p.b, mid = Math.min(ay, by) - 24, T = { duration: 3.4, repeat: Infinity, repeatDelay: 0.7, times: [0, 0.14, 0.24, 0.58, 0.7, 0.86, 1], ease: "easeInOut" as const };
  return (
    <motion.span key={`${ax}|${bx}`} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="pointer-events-none fixed left-0 top-0 z-20">
      <motion.span className="absolute left-0 top-0" initial={{ opacity: 0 }} animate={{ x: [ax, ax, ax, bx, bx, bx, bx], y: [ay, ay, ay - 6, mid > by ? by : Math.max(mid, 40), by, by + 74, by + 74], opacity: [0, 0, 1, 1, 1, 0, 0] }} transition={T}><Cube m={p.m} className="-translate-x-1/2 -translate-y-1/2" style={{ width: 50, height: 50, borderRadius: 14, fontSize: 21 }} /></motion.span>
      <motion.span className="absolute left-0 top-0" initial={{ opacity: 0 }} animate={{ x: [ax + 34, ax + 8, ax + 8, bx + 8, bx + 8, bx + 40, bx + 40], y: [ay + 50, ay + 16, ay + 10, (mid > by ? by : Math.max(mid, 40)) + 16, by + 16, by + 6, by + 6], scale: [1.12, 1.12, 0.96, 0.96, 0.96, 1.14, 1.14], opacity: [0, 1, 1, 1, 1, 1, 0] }} transition={T}><span className="relative block h-[58px] w-[58px] -translate-x-1/2"><PiHandGrabbingFill size={58} className="absolute inset-0 text-white" /><PiHandGrabbing size={58} className="absolute inset-0 text-[#17112B]" /></span></motion.span>
    </motion.span>
  );
});
