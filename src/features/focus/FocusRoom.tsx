/** شاشة التركيز: دورق كبير بيتملي مع الوقت، وصوت هادي، والشاشة مابتطفيش. ولما يخلّص يكسب عناصر من الجدول الدوري */
import { useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, MotionConfig } from "framer-motion";
import { PiCloudRainFill, PiCornersInBold, PiFireFill, PiGridNineFill, PiMoonStarsFill, PiPauseFill, PiPlayFill, PiSpeakerSlashFill, PiWavesBold, PiXBold } from "react-icons/pi";
import { PrayArt, RestArt } from "@/features/calm/Art";
import { usePrayer } from "@/features/calm/usePrayer";
import { hour } from "@/features/prayer/times";
import { CATEGORY_INFO, type Elem } from "@/features/student/lab/elements";
import { begin, chime, closeWin, getVol, hold, leftOf, LIST, name, out, setSound, setVol, stop, useFocus } from "./store";

export const clock = (ms: number) => { const t = Math.ceil(ms / 1000); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
const FONT = "'Geist Variable', Arial, sans-serif";
/** خانة من الجدول الدوري */
export const Cell = ({ e, size, tone = "y" }: { e: Elem; size: number; tone?: "y" | "p" | "off" }) => (
  <span dir="ltr" className="relative block text-center" style={{ width: size, height: size * 1.12, borderRadius: size * 0.24, background: tone === "y" ? "#EACD2C" : tone === "p" ? "#6323E6" : "var(--fr-soft, #332B4D)", color: tone === "y" ? "#17112B" : tone === "p" ? "#FFFFFF" : "var(--fr-m, #FFFFFF)", fontFamily: FONT }}>
    <i className="absolute not-italic font-bold leading-none" style={{ left: size * 0.13, top: size * 0.12, fontSize: size * 0.17 }}>{e.number}</i>
    <b className="absolute inset-x-0 font-extrabold leading-none" style={{ top: size * 0.33, fontSize: size * 0.42 }}>{e.symbol}</b>
    <span dir="rtl" className="absolute inset-x-0 truncate px-1 font-black leading-[1.5]" style={{ bottom: size * 0.07, fontSize: size * 0.155, fontFamily: "'Thmanyah Sans', sans-serif" }}>{e.name}</span>
  </span>
);
const Full = ({ children, label, z = 200 }: { children: ReactNode; label: string; z?: number }) => {
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = o; }; }, []);
  return createPortal(<MotionConfig reducedMotion="user"><motion.div dir="rtl" role="dialog" aria-modal="true" aria-label={label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="fr fixed inset-0 overflow-y-auto" style={{ zIndex: z }}>{children}<style>{`
    .fr { --fr-bg: #FFFFFF; --fr-t: #17112B; --fr-m: #5F5F67; --fr-soft: #F2F2F3; --fr-hov: #E6E6EA; --fr-glass: #F4F4F5; --fr-h: #6323E6; background-color: var(--fr-bg); background-image: var(--dd-page-light); background-size: 300px 300px; color: var(--fr-t); font-family: "Thmanyah Sans", sans-serif; } html.dark .fr { --fr-bg: #000000; --fr-t: #F5F5F7; --fr-m: #A9A9B2; --fr-soft: #1D1D21; --fr-hov: #2A2A30; --fr-glass: #141417; --fr-h: #FFFFFF; background-image: var(--dd-page-dark); } .fr-m { color: var(--fr-m); } .fr-h { color: var(--fr-h); } .fr-vol { accent-color: #6323E6; } html.dark .fr-vol { accent-color: #EACD2C; } .fr button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .fr button:focus-visible, .fr input:focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; } .fr-b { background: var(--fr-soft); transition: background-color .2s, transform .2s; } .fr-b:active { transform: scale(.95); } @media (hover: hover) { .fr-b:hover { background: var(--fr-hov); } } .fr-off { background: var(--fr-soft); color: var(--fr-m); } .fr-on { background: #EACD2C !important; color: #17112B; }
    @media (prefers-reduced-motion: no-preference) { .fr-w1 { animation: fr-w 5s linear infinite; } .fr-w2 { animation: fr-w 7.5s linear infinite reverse; } .fr-bub { animation: fr-up linear infinite; } .fr[data-off] :is(.fr-w1, .fr-w2, .fr-bub) { animation-play-state: paused; } } @keyframes fr-w { to { transform: translateX(-120px); } } @keyframes fr-up { from { transform: none; opacity: 0; } 15% { opacity: .8; } 85% { opacity: .5; } to { transform: translateY(-190px); opacity: 0; } }
  `}</style></motion.div></MotionConfig>, document.body);
};

const GLASS = "M96 14V92L26 226A30 30 0 0 0 53 270H187A30 30 0 0 0 214 226L144 92V14Z";
function Flask({ p, on }: { p: number; on: boolean }) {
  const id = useId(), y = 262 - p * 190;
  return (
    <svg aria-hidden viewBox="0 0 240 284" className="h-full w-auto" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <defs><clipPath id={id}><path d={GLASS} /></clipPath></defs><path d={GLASS} fill="var(--fr-glass)" />
      <g clipPath={`url(#${id})`}><motion.g initial={false} animate={{ y }} transition={{ duration: 0.8 }}>
        <path className="fr-w2" d="M-10 2Q20 -9 50 2T110 2T170 2T230 2T290 2T350 2T410 2V300H-10Z" fill="#8A55FF" /><path className="fr-w1" d="M-10 8Q20 -2 50 8T110 8T170 8T230 8T290 8T350 8T410 8V300H-10Z" fill="#6323E6" /></motion.g>
        {on && [[70, 5, 5], [104, 8, 6.5], [132, 4, 4.2], [160, 6, 5.6], [118, 3.5, 7.4]].map(([x, r, t], i) => <circle key={i} className="fr-bub" cx={x} cy={262} r={r} fill="#EACD2C" style={{ animationDuration: `${t}s`, animationDelay: `-${i * 1.3}s` }} />)}</g>
      <path d={GLASS} stroke="currentColor" strokeWidth="8" /><path d="M82 14H158" stroke="currentColor" strokeWidth="12" /><path d="M172 206L186 233" stroke="currentColor" strokeWidth="7" opacity=".3" />
    </svg>
  );
}

export function FocusRoom({ onClose, onTable }: { onClose: () => void; onTable: () => void }) {
  const s = useFocus(), r = s.run, snd = s.snd, [what, setWhat] = useState(r?.what || ""), [sure, setSure] = useState(false), [rest, setRest] = useState<number | null>(null), [vol, volume] = useState(getVol), { p: pray, seen } = usePrayer(!s.win), [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); }, []);
  // الشاشة تفضل منوّرة طول الجلسة
  useEffect(() => {
    if (!r || r.paused) return; let lock: { release: () => Promise<void> } | null = null, dead = false;
    const get = () => { if (!document.hidden) (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").then((l) => { if (dead) l.release(); else lock = l; }).catch(() => {}); };
    get(); document.addEventListener("visibilitychange", get); return () => { dead = true; document.removeEventListener("visibilitychange", get); lock?.release().catch(() => {}); };
  }, [!r, !!r?.paused]); // eslint-disable-line react-hooks/exhaustive-deps
  // ساب المنصة أكتر من 8 ثواني؟ بتتحسب مرة
  useEffect(() => { let at = 0; const f = () => { if (document.hidden) at = Date.now(); else if (at && Date.now() - at > 8000) out(); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  useEffect(() => { if (s.win) { chime(); navigator.vibrate?.([200, 100, 200]); } }, [s.win]);
  useEffect(() => { if (rest && rest <= Date.now()) { chime(); setRest(null); closeWin(); onClose(); } });
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") { closeWin(); onClose(); } }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onClose]);

  if (s.win) {
    const w = s.win, end = () => { closeWin(); onClose(); };
    return <Full label="خلّصت الجلسة"><div className="mx-auto flex min-h-full max-w-[720px] flex-col items-center justify-center px-5 py-10 text-center">
      {!rest && <>
      <p className="text-[clamp(32px,6vw,54px)] font-black leading-[1.4]">{w.min} دقيقة تركيز</p><p className="text-[19px] font-bold leading-[1.8] fr-m">{w.outs ? `سبت المنصة ${w.outs === 1 ? "مرة" : w.outs === 2 ? "مرتين" : `${w.outs} مرات`}، المرة الجاية أقل` : "من غير ما تسيب المنصة ولا مرة، عاش"}</p>
      <div className="my-8 flex flex-wrap justify-center gap-4">{w.got.map((e, i) => <motion.div key={e.number} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: [-6, 4, -3][i] || 0 }} transition={{ type: "spring", stiffness: 170, damping: 13, delay: 0.35 + i * 0.2 }}><Cell e={e} size={w.got.length > 2 ? 118 : 146} /><span className="mt-3 block text-[16px] font-extrabold">{CATEGORY_INFO[e.category].label.replace(" آخر", "")}</span></motion.div>)}</div>
      </>}
      {rest ? <><RestArt p={1 - (rest - Date.now()) / 3e5} className="w-[min(78vw,400px)]" /><b dir="ltr" className="mt-3 text-[60px] font-black leading-[1.3] tabular-nums">{clock(Math.max(0, rest - Date.now()))}</b><button type="button" onClick={() => { setRest(null); closeWin(); onClose(); }} className="fr-b mt-3 h-[56px] rounded-full px-9 text-[18px] font-black">كفاية راحة</button></>
        : <div className="flex w-full max-w-[460px] flex-wrap justify-center gap-3"><button type="button" onClick={() => setRest(Date.now() + 3e5)} className="fr-on h-[62px] flex-1 basis-[200px] rounded-full text-[19px] font-black">راحة 5 دقايق</button><button type="button" onClick={() => begin(w.min)} className="fr-b h-[62px] flex-1 basis-[200px] rounded-full text-[19px] font-black">جلسة كمان</button><button type="button" onClick={() => { end(); onTable(); }} className="h-12 px-5 text-[17px] font-black underline decoration-2 underline-offset-[6px]">شوف اللي جمعته</button><button type="button" onClick={end} className="h-12 px-5 text-[17px] font-black underline decoration-2 underline-offset-[6px]">خلاص كده</button></div>}
    </div></Full>;
  }
  if (!r) return null;
  const left = leftOf(r), p = 1 - left / (r.min * 6e4), next = LIST[s.got];
  return (
    <Full label="جلسة تركيز">
      <div data-off={r.paused ? "" : undefined} className="fr mx-auto flex min-h-full max-w-[1180px] flex-col px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-[calc(18px+env(safe-area-inset-top))] md:px-10 md:pt-8">
        <div className="flex items-center justify-between gap-3"><button type="button" onClick={onClose} className="fr-b flex h-12 items-center gap-2.5 rounded-full px-5 text-[16.500px] font-black"><PiCornersInBold size={20} /> صغّرها</button>
<div className="fr-b flex items-center rounded-full p-1"><div role="group" aria-label="صوت الخلفية" className="flex">{([["off", PiSpeakerSlashFill, "من غير صوت"], ["rain", PiCloudRainFill, "مطر"], ["river", PiWavesBold, "نهر"], ["fire", PiFireFill, "دفاية"], ["night", PiMoonStarsFill, "ليل"]] as const).map(([k, I, t]) => <button key={k} type="button" aria-pressed={snd === k} aria-label={t} title={t} onClick={() => setSound(k)} className={`flex h-10 items-center justify-center gap-2 rounded-full px-2.5 text-[15.500px] font-black min-[400px]:px-3 ${snd === k ? "fr-on" : ""}`}><I size={20} />{k !== "off" && <span className="max-lg:hidden">{t}</span>}</button>)}</div>
            {snd !== "off" && <input type="range" min={0.1} max={1} step={0.05} value={vol} onChange={(e) => { const v = +e.target.value; volume(v); setVol(v); }} aria-label="مستوى الصوت" dir="ltr" className="fr-vol mx-3 h-6 w-[96px] max-md:hidden" />}</div></div>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-5 lg:flex-row lg:gap-20 [@media(max-height:560px)]:flex-row">
          {pray || r.paused ? <div key={pray ? "p" : "r"} className={`shrink-0 ${pray ? "w-[clamp(200px,40vh,330px)] lg:w-[clamp(300px,52vh,470px)]" : "w-[clamp(210px,42vh,350px)] lg:w-[clamp(320px,56vh,500px)]"} [@media(max-height:560px)]:w-[34vw]`}>{pray ? <PrayArt /> : <RestArt />}</div>
            : <div className="h-[clamp(190px,38vh,300px)] shrink-0 md:h-[38vh] lg:h-[clamp(260px,56vh,480px)] [@media(max-height:560px)]:h-[52vh]"><Flask p={p} on={!r.paused} /></div>}
          <div className="w-full max-w-[460px] text-center lg:text-right">
            <b dir="ltr" role="timer" className="block text-[clamp(76px,15vw,148px)] font-black leading-[1.15] tabular-nums lg:text-right">{clock(left)}</b>
            <input value={what} maxLength={60} onChange={(e) => setWhat(e.target.value)} onBlur={() => name(what)} placeholder="هتذاكر إيه دلوقتي؟" aria-label="هتذاكر إيه" className="h-[58px] w-full rounded-[20px] fr-b px-5 text-center text-[19px] font-black outline-none placeholder:text-[color:var(--fr-m)] lg:text-right" />
            {pray ? <p className="mt-4 text-[19px] font-black leading-[1.7]">دخل وقت {pray.name === "الجمعة" ? "صلاة الجمعة" : `صلاة ${pray.name}`} <span className="fr-m font-bold">{hour(pray.at)}</span></p>
              : next && <p className="fr-m mt-4 flex items-center justify-center gap-3.5 text-[17px] font-bold leading-[1.7] lg:justify-start"><Cell e={next} size={52} /> كمّل للآخر وتكسب {next.name}</p>}
            <div className="mt-6 flex gap-3"><button type="button" onClick={() => { if (pray && r.paused) seen(); hold(); }} className="fr-on flex h-[62px] flex-1 items-center justify-center gap-3 rounded-full text-[19px] font-black">{r.paused ? <><PiPlayFill size={21} /> كمّل</> : <><PiPauseFill size={21} /> {pray ? "وقّف وصلّي" : "وقّف شوية"}</>}</button>{pray && !r.paused ? <button type="button" onClick={seen} className="fr-b h-[62px] rounded-full px-6 text-[17.500px] font-black">بعد شوية</button> : <button type="button" onClick={() => { if (sure) { stop(); onClose(); } else { setSure(true); setTimeout(() => setSure(false), 3500); } }} className="fr-b h-[62px] rounded-full px-7 text-[17.500px] font-black">{sure ? "متأكد؟ العنصر هيضيع" : "أنهيها"}</button>}</div>
          </div>
        </div>
      </div>
    </Full>
  );
}

/** الجدول الدوري بتاعه: اللي كسبه منوّر */
export function Table({ got, total, onClose }: { got: number; total: number; onClose: () => void }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onClose]);
  const h = Math.floor(total / 60), last = Math.max(...LIST.map((e) => e.row));
  return (
    <Full label="العناصر اللي جمعتها" z={210}><div className="mx-auto max-w-[1240px] px-4 py-6 md:px-8 md:py-10">
      <div className="mb-6 flex items-start justify-between gap-4"><div><h2 className="flex items-center gap-3 text-[clamp(27px,4vw,44px)] font-black leading-[1.45] fr-h"><PiGridNineFill /> جدولك الدوري</h2><p className="text-[17px] font-bold leading-[1.8] fr-m">{got ? `جمعت ${got} من ${LIST.length}` : "كل جلسة تركيز بتكسّبك عنصر"}{total >= 60 ? `، وذاكرت ${h === 1 ? "ساعة" : h === 2 ? "ساعتين" : h <= 10 ? `${h} ساعات` : `${h} ساعة`}` : ""}</p></div><button type="button" onClick={onClose} aria-label="اقفل" className="fr-b flex h-12 w-12 shrink-0 items-center justify-center rounded-full"><PiXBold size={19} /></button></div>
      <div className="hidden lg:block"><div dir="ltr" className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(18, minmax(0, 1fr))", gridTemplateRows: `repeat(${last}, auto)` }}>{LIST.map((e) => { const on = e.number <= got, nx = e.number === got + 1; return <span key={e.number} title={e.name} className={`relative flex aspect-square flex-col items-center justify-center rounded-[13px] ${on ? "bg-[#EACD2C] text-[#17112B]" : nx ? "bg-[#6323E6] text-white" : "fr-off"}`} style={{ gridColumn: e.col, gridRow: e.row, fontFamily: FONT }}><i className="absolute left-1.5 top-1 text-[10.500px] font-bold not-italic leading-none">{e.number}</i><b className="text-[21px] font-extrabold leading-none">{e.symbol}</b></span>; })}</div></div>
      <div className="grid grid-cols-4 justify-items-center gap-2.5 min-[430px]:grid-cols-5 md:grid-cols-8 lg:hidden">{LIST.slice(0, Math.max(24, got + 12)).map((e) => <Cell key={e.number} e={e} size={68} tone={e.number <= got ? "y" : e.number === got + 1 ? "p" : "off"} />)}</div>
    </div></Full>
  );
}
