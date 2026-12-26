/** قطع البث المباشر المشتركة بين الطالب والمستر: الغلاف، العد التنازلي، التعليقات، التصويت، والتفاعلات الطايرة */
import { TEACHER_FACE } from "@/components/ui/TeacherFace";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PiArrowDownBold, PiCheckBold, PiPushPinFill, PiXBold } from "react-icons/pi";
import ski from "@/assets/teacher-ski.webp";
import { pic, REACTS, useNow, type Note, type Poll, type State } from "./store";

export const EASE = [0.22, 0.8, 0.24, 1] as const;
export const OnAir = ({ big }: { big?: boolean }) => <span className={`lv-air inline-flex shrink-0 items-center gap-2 rounded-full bg-[#E0312A] font-black text-white ${big ? "h-10 px-4 text-[16px]" : "h-[30px] px-3 text-[13.500px]"}`}><span className="relative flex h-2.5 w-2.5"><i className="lv-ping absolute inset-0 rounded-full bg-[#FFFFFF]" /><i className="relative h-2.5 w-2.5 rounded-full bg-[#FFFFFF]" /></span><bdi dir="ltr" className="tracking-[.06em]">LIVE</bdi></span>;

/** مقاس الصورة بيتحفظ جنب اسمها (#2.34)، فمكانها بيتحجز مظبوط قبل ما تحمّل ومفيش حاجة بتتقص */
const ratio = (s?: string | null) => { const m = s?.match(/#(\d+(?:\.\d+)?)$/); return m ? Number(m[1]) : 0; };
/** الغلاف: الصورة كاملة لو موجودة، ومن غيرها صورة المستر على دايرة صفرا */
export function Cover({ src, className = "", children }: { src?: string | null; className?: string; children?: ReactNode }) {
  const [bad, setBad] = useState(""), [seen, setSeen] = useState(0), u = pic(src), on = !!u && bad !== u, real = ratio(src) || seen || 16 / 9, r = on ? Math.min(2.6, Math.max(1.6, real)) : 2.34;
  return <span className={`lv-cover relative block overflow-hidden ${on && Math.abs(real - r) < 0.02 ? `lv-fit ${r < 2.19 ? "lv-pad" : ""}` : ""} ${className}`} style={{ ["--r" as string]: r, ["--rw" as string]: Math.max(r, 2.2) }}>
    {on ? <img src={u} alt="" onLoad={(e) => { const i = e.currentTarget; if (!ratio(src) && i.naturalHeight) setSeen(i.naturalWidth / i.naturalHeight); }} onError={() => setBad(u)} className="absolute inset-0 h-full w-full object-contain" /> : <><i className="absolute left-1/2 top-[14%] block aspect-square h-[82%] -translate-x-1/2 rounded-full bg-[#EACD2C]" /><img src={ski} alt="" className="absolute bottom-0 left-1/2 h-[94%] w-auto max-w-none -translate-x-1/2" /></>}{children}
  </span>;
}
/** دورق بيبث: علامة البث المباشر بتاعت المنصة */
export const Tower = ({ className = "" }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 160 130" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <g stroke="#EACD2C" strokeWidth="7"><path className="lv-w lv-w1" d="M58 44A26 26 0 0 1 58 10" /><path className="lv-w lv-w1" d="M102 44A26 26 0 0 0 102 10" /><path className="lv-w lv-w2" d="M42 56A46 46 0 0 1 42 -2" /><path className="lv-w lv-w2" d="M118 56A46 46 0 0 0 118 -2" /></g><circle cx="80" cy="27" r="8" fill="#EACD2C" />
    <path d="M58 106Q69 99 80 106T102 106L106 113A8 8 0 0 1 99 125H61A8 8 0 0 1 54 113Z" fill="#EACD2C" /><path d="M71 48V72L51 110A10 10 0 0 0 60 125H100A10 10 0 0 0 109 110L89 72V48M65 48H95" stroke="#FFFFFF" strokeWidth="7" />
  </svg>
);

/** عد تنازلي بأنابيب: كل وحدة رقم كبير واسمها */
export function Countdown({ to, small, slim }: { to: string; small?: boolean; slim?: boolean }) {
  const left = Math.max(0, Math.floor((+new Date(to) - useNow()) / 1000)), d = Math.floor(left / 86400), h = Math.floor((left % 86400) / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
  const all: [number, string][] = d ? [[d, d === 1 ? "يوم" : d === 2 ? "يومين" : d <= 10 ? "أيام" : "يوم"], [h, "ساعة"], [m, "دقيقة"]] : h ? [[h, "ساعة"], [m, "دقيقة"], [s, "ثانية"]] : [[m, "دقيقة"], [s, "ثانية"]];
  return <span role="timer" aria-label={`فاضل ${all.map(([n, t]) => `${n} ${t}`).join(" و")}`} className="flex gap-2">{all.map(([n, t], i) => <span key={i} aria-hidden className={`lv-cell flex flex-col items-center justify-center rounded-[18px] ${slim ? "lv-slim" : small ? "h-[62px] w-[62px]" : "h-[74px] w-[74px] md:h-[84px] md:w-[84px] md:rounded-[22px]"}`}><b className={`font-black leading-none tabular-nums ${slim ? "" : small ? "text-[25px]" : "text-[30px] md:text-[36px]"}`}>{String(n).padStart(2, "0")}</b><span className="mt-1.5 text-[13px] font-extrabold leading-none">{t}</span></span>)}</span>;
}

export const Face = ({ n, p, size = 38, boss }: { n: string; p?: string | null; size?: number; boss?: boolean }) => { if (boss) p ||= TEACHER_FACE; const [bad, setBad] = useState(false); return <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-black ${boss ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#6323E6] text-white"}`} style={{ width: size, height: size, fontSize: size * 0.42 }}>{p && !bad ? <img src={p} alt="" loading="lazy" onError={() => setBad(true)} className="h-full w-full object-cover" /> : (n || "ط").trim()[0]}</span>; };

/* ───────── التعليقات ───────── */
export function Notes({ list, me, empty, menu, teacher }: { list: Note[]; me?: number; empty: ReactNode; menu?: (n: Note) => ReactNode; teacher?: boolean }) {
  const box = useRef<HTMLDivElement>(null), stick = useRef(true), seen = useRef(0), [fresh, setFresh] = useState(0);
  const down = (smooth = true) => { const b = box.current; if (b) b.scrollTo({ top: b.scrollHeight, behavior: smooth ? "smooth" : "auto" }); };
  const last = list[list.length - 1]?.id || 0;
  useLayoutEffect(() => {
    const mine = me !== undefined && list[list.length - 1]?.s === me;
    if (stick.current || mine) { down(seen.current > 0 && list.length - 1 < 200); stick.current = true; setFresh(0); } else if (seen.current) setFresh((f) => f + list.filter((n) => n.id > seen.current).length);
    seen.current = last;
  }, [last]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const b = box.current; if (!b) return; const ro = new ResizeObserver(() => stick.current && down(false)); ro.observe(b); return () => ro.disconnect(); }, []);
  return (
    <div className="relative min-h-0 flex-1">
      <div ref={box} role="log" aria-label="التعليقات" aria-live="off" onScroll={(e) => { const b = e.currentTarget; stick.current = b.scrollHeight - b.scrollTop - b.clientHeight < 70; if (stick.current && fresh) setFresh(0); }} className="lv-notes h-full overflow-y-auto overscroll-contain px-4 py-3">
        {!list.length ? <div className="flex h-full flex-col items-center justify-center pb-6 text-center">{empty}</div> : <ul className="flex min-h-full flex-col justify-end gap-3.5">{list.map((n) => { const boss = !n.s, mine = n.s === me && me !== undefined; return (
          <li key={n.id} className="lv-note flex items-start gap-2.5"><Face n={n.n} p={n.p} boss={boss} />
            <div className="min-w-0 flex-1"><span className="flex items-center gap-2 leading-[1.5]"><b className={`truncate text-[14.500px] font-black ${boss ? "" : mine ? "lv-p" : "lv-m"}`}>{mine && !teacher ? "أنت" : n.n}</b>{boss && <i className="shrink-0 rounded-full bg-[#EACD2C] px-2 text-[12px] font-black not-italic leading-[1.7] text-[#17112B]">المستر</i>}</span>
              {n.rb && <span className="lv-q mt-1 mb-1 block rounded-[12px] px-3 py-1.5 text-[14px] font-bold leading-[1.6]"><b className="font-black">{n.rn}: </b><span className="line-clamp-2 inline">{n.rb}</span></span>}
              <p dir="auto" className={`text-right text-[16px] leading-[1.65] [overflow-wrap:anywhere] ${boss ? "font-black" : "font-bold"}`}>{n.b}</p></div>
            {menu?.(n)}</li>); })}</ul>}
      </div>
      <AnimatePresence>{fresh > 0 && <motion.button type="button" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }} onClick={() => { stick.current = true; setFresh(0); down(); }} className="absolute inset-x-0 bottom-3 mx-auto flex h-11 w-fit items-center gap-2 rounded-full bg-[#6323E6] px-5 text-[15px] font-black text-white"><PiArrowDownBold size={16} /> {fresh > 1 ? `${Math.min(fresh, 99)} تعليق جديد` : "تعليق جديد"}</motion.button>}</AnimatePresence>
    </div>
  );
}
export const Pin = ({ p, onOff }: { p: State["pin"]; onOff?: () => void }) => <AnimatePresence initial={false}>{p && <motion.div key={p.id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="shrink-0 overflow-hidden"><div className="mx-3 mt-3 flex items-start gap-2.5 rounded-[20px] bg-[#EACD2C] p-3 pr-3.5 text-[#17112B]"><PiPushPinFill size={19} className="mt-1 shrink-0" /><p className="min-w-0 flex-1 text-[15.500px] font-black leading-[1.6] [overflow-wrap:anywhere]"><span className="block text-[13px] font-extrabold">{p.name}</span>{p.body}</p>{onOff && <button type="button" onClick={onOff} aria-label="شيل التثبيت" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"><PiXBold size={15} /></button>}</div></motion.div>}</AnimatePresence>;

/* ───────── التصويت ───────── */
export function PollCard({ p, mine, vote, busy }: { p: Poll; mine?: number; vote?: (i: number) => void; busy?: boolean }) {
  const sum = (p.counts || []).reduce((a, b) => a + b, 0), can = p.open && !mine && !!vote;
  return (
    <section aria-label="سؤال من المستر" className="lv-pollc rounded-[26px] p-4 text-white md:p-5">
      <span className="flex items-center justify-between gap-3 text-[14.500px] font-extrabold"><span>{p.open ? "سؤال من المستر" : "السؤال قفل"}</span>{p.shown && <span className="tabular-nums">{sum} جاوبوا</span>}</span>
      <h3 dir="auto" className="mt-1 text-right text-[19px] font-black leading-[1.6] [overflow-wrap:anywhere]">{p.q}</h3>
      <ul className="mt-3 space-y-2">{p.choices.map((c, i) => { const n = p.counts?.[i] || 0, v = sum ? Math.round((n / sum) * 100) : 0, me = mine === i + 1, right = p.correct === i + 1; return (
        <li key={i}><button type="button" disabled={!can || busy} onClick={() => vote?.(i + 1)} className={`lv-ch relative flex min-h-[50px] w-full items-center gap-3 overflow-hidden rounded-[17px] px-4 py-2 text-right text-[16.500px] font-black ${me ? "lv-ch--me" : ""} ${can ? "lv-ch--go" : ""}`}>{p.shown && <motion.i aria-hidden initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.8, ease: EASE }} className={`absolute inset-y-0 right-0 block ${right ? "bg-[#1E9A64]" : "lv-fill"}`} />}<span dir="auto" className="relative min-w-0 flex-1 text-right leading-[1.5] [overflow-wrap:anywhere]">{c}</span>{right || (me && !p.correct) ? <PiCheckBold size={18} className="relative shrink-0" /> : me && <PiXBold size={17} className="relative shrink-0" />}{p.shown && <bdi className="relative shrink-0 tabular-nums">{v}%</bdi>}</button></li>); })}</ul>
      {vote && <p className="mt-2.5 text-[14.500px] font-bold leading-[1.6]">{mine ? (p.shown ? (p.correct ? (p.correct === mine ? "إجابتك صح" : <>الصح: <bdi dir="auto">{p.choices[p.correct - 1]}</bdi></>) : "شكرًا على رأيك") : "إجابتك وصلت، استنى النتيجة") : p.open ? "اختار إجابة واحدة، ومش هينفع تغيّرها" : "الوقت خلص قبل ما تجاوب"}</p>}
    </section>
  );
}

/* ───────── التفاعلات الطايرة: جنب التعليقات، مش فوق الفيديو ───────── */
type Fly = { id: number; e: string; x: number; r: number };
export function useFlies(sum: Record<string, number>) {
  const [list, set] = useState<Fly[]>([]), old = useRef<Record<string, number> | null>(null), id = useRef(0), mine = useRef(0);
  const add = (k: string, n = 1) => { const e = REACTS.find((r) => r[0] === k)?.[1]; if (!e) return; const f = Array.from({ length: n }, () => ({ id: ++id.current, e, x: Math.random() * 100, r: Math.random() * 40 - 20 })); set((l) => [...l, ...f].slice(-24)); f.forEach((x) => setTimeout(() => set((l) => l.filter((y) => y.id !== x.id)), 2600)); };
  useEffect(() => {
    const was = old.current; old.current = sum; if (!was) return;
    for (const [k, n] of Object.entries(sum)) { let d = n - (was[k] || 0); const m = Math.min(d, mine.current); d -= m; mine.current -= m; if (d > 0) { const c = Math.min(6, Math.ceil(d / 3)); for (let i = 0; i < c; i++) setTimeout(() => add(k), i * 220); } }
  }, [sum]);
  return { list, tap: (k: string) => { mine.current++; add(k); } };
}
export const Flies = ({ list }: { list: Fly[] }) => <span aria-hidden className="pointer-events-none absolute bottom-full left-4 h-[210px] w-[74px]">{list.map((f) => <i key={f.id} className="lv-fly absolute bottom-0 text-[27px] not-italic leading-none" style={{ left: `${f.x * 0.6}%`, ["--r" as string]: `${f.r}deg` }}>{f.e}</i>)}</span>;

export const Blank = ({ t, s }: { t: string; s?: string }) => useMemo(() => <><svg aria-hidden viewBox="0 0 120 100" className="lv-p h-[76px] w-[92px]" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"><path d="M18 14H102A10 10 0 0 1 112 24V62A10 10 0 0 1 102 72H52L30 90V72H18A10 10 0 0 1 8 62V24A10 10 0 0 1 18 14Z" /><g fill="#EACD2C" stroke="none"><circle cx="38" cy="43" r="6" /><circle cx="60" cy="43" r="6" /><circle cx="82" cy="43" r="6" /></g></svg><b className="mt-3 text-[18px] font-black leading-[1.6]">{t}</b>{s && <span className="lv-m max-w-[260px] text-[15.500px] font-bold leading-[1.7]">{s}</span>}</>, [t, s]);

export const LiveStyle = () => <style>{`
  .lv { --lc: #F4F4F5; --li: #FFFFFF; --lt: #14101F; --lm: #5F5F67; --ll: #E2E2E6; color: var(--lt); } html.dark .lv { --lc: #17171B; --li: #232328; --lt: #F5F5F7; --lm: #A0A0AA; --ll: #2B2B31; }
  .lv-card { background: var(--lc); } .lv-in { background: var(--li); } .lv-m { color: var(--lm); } .lv-p { color: #6323E6; } html.dark .lv-p { color: #EACD2C; } .lv-h { color: #6323E6; } html.dark .lv-h { color: #FFFFFF; } .lv-line { border-color: var(--ll); }
  .lv-cover { aspect-ratio: var(--r); background: #6323E6; } html.dark .lv-cover { background: #2E0F7A; } .lv-fit { background: var(--lc, transparent) !important; } .lv-cover.lv-169 { aspect-ratio: 16 / 9; } .lv-169 > img[src]:not([class*="bottom-0"]) { object-fit: cover; } @container (min-width: 640px) { .lv-big { aspect-ratio: var(--rw); } .lv-big.lv-pad { background: #17112B !important; } }
  .lv-slim { width: 52px; height: 54px; border-radius: 17px; } .lv-slim b { font-size: 21px; } .lv-slim span { font-size: 12px; margin-top: 5px; } @container (min-width: 640px) { .lv-slim { width: 62px; height: 62px; } .lv-slim b { font-size: 25px; } .lv-slim span { font-size: 13px; } }
  .lv-panel { background: #6323E6; } html.dark .lv-panel { background: #4E18BF; } .lv-cell { background: #4814B0; color: #FFFFFF; } html.dark .lv-cell { background: #35108A; } .lv-q { background: var(--li); color: var(--lm); border-right: 3px solid #EACD2C; } .lv-card .lv-q { background: var(--li); }
  .lv-pollc { background: #17112B; } html.dark .lv-pollc { background: #35108A; } .lv-ch { background: rgba(255,255,255,.14); transition: background-color .2s, transform .2s; } .lv-ch--me { box-shadow: inset 0 0 0 2.5px #EACD2C; } .lv-fill { background: #6323E6; } @media (hover: hover) { .lv-ch--go:hover { background: rgba(255,255,255,.26); } } .lv-ch--go:active { transform: scale(.98); }
  .lv button, .lv a { cursor: pointer; -webkit-tap-highlight-color: transparent; } .lv button:disabled { cursor: default; } .lv :is(button, a, input, textarea):focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; } .lv-press { transition: transform .3s cubic-bezier(.34,1.56,.64,1); } .lv-press:active { transform: scale(.96); }
  .lv-notes { scrollbar-width: thin; scrollbar-color: var(--ll) transparent; } .lv-w { opacity: .95; }
  @media (prefers-reduced-motion: no-preference) {
    .lv-ping { animation: lv-ping 1.8s cubic-bezier(0,0,.2,1) infinite; } .lv-w1 { animation: lv-w 2.4s ease-in-out infinite; } .lv-w2 { animation: lv-w 2.4s .35s ease-in-out infinite; } .lv-note { animation: lv-note .32s cubic-bezier(.22,.8,.24,1) backwards; } .lv-fly { animation: lv-fly 2.5s ease-out forwards; }
  }
  .lv-fly { opacity: 0; } @keyframes lv-ping { 70%, 100% { transform: scale(2.4); opacity: 0; } } @keyframes lv-w { 0%, 100% { opacity: 1; } 50% { opacity: .3; } } @keyframes lv-note { from { opacity: 0; transform: translateY(12px); } } @keyframes lv-fly { 0% { opacity: 0; transform: translateY(10px) scale(.5); } 12% { opacity: 1; transform: none; } 70% { opacity: 1; } 100% { opacity: 0; transform: translateY(-190px) rotate(var(--r)); } }
`}</style>;
