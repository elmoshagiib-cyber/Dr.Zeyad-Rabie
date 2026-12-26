/**
 * محتوى الكورس: الأجزاء ودروسها يمين، وجنبها كارت النوتة والسؤال. على الموبايل الكارت بينزل تحت الدروس.
 * كل درس سطر واحد فيه كل اللي يهم الطالب: نوعه ومدته واتفرج على قد إيه ودرجته، والدوسة بتفتحه على طول.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PiArrowLeftBold, PiCaretDownBold, PiCheckBold, PiExamFill, PiFilePdfFill, PiLinkBold, PiLockSimpleFill, PiNotePencilFill, PiPencilSimpleFill, PiPlayFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { AskScene, NoteScene, SceneStyle } from "@/features/notebook/Guide";
import { MAX_SEC, PER_DAY } from "@/features/notebook/askStore";

const EASE = [0.22, 0.8, 0.24, 1] as const;
export type Lesson = { id: string; title: string; type: string; description?: string | null; duration?: number | string | null };
export type Unit = { id: string; title: string; description?: string | null; lessons: Lesson[] };
type Vid = { watchedSeconds: number; progressPercent: number };
type Exam = { duration: number; questionsCount: number; minScore: number; avgScore: number; maxScore: number; attemptsCount: number; completedCount: number; description: string };

const count = (n: number, one: string, two: string, few: string, many = one) => (n === 1 ? `${one} واحد` : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`);
const mins = (m: number) => { const h = Math.floor(m / 60), r = m % 60, a = r ? count(r, "دقيقة", "دقيقتين", "دقايق").replace("دقيقة واحد", "دقيقة") : ""; return !h ? a || "أقل من دقيقة" : `${h === 1 ? "ساعة" : h === 2 ? "ساعتين" : `${h} ساعات`}${a ? ` و${a}` : ""}`; };
const KIND: Record<string, { I: typeof PiPlayFill; t: string; go: string; c: string }> = {
  video: { I: PiPlayFill, t: "فيديو", go: "شاهد", c: "cc-v" },
  quiz: { I: PiExamFill, t: "امتحان", go: "ابدأ", c: "cc-q" },
  homework: { I: PiNotePencilFill, t: "واجب", go: "حلّ", c: "cc-w" },
  pdf: { I: PiFilePdfFill, t: "ملف", go: "افتح", c: "cc-f" },
  link: { I: PiLinkBold, t: "لينك", go: "افتح", c: "cc-f" },
};

function Row({ l, v, x, done, locked, mine, open }: { l: Lesson; v?: Vid; x?: Exam; done: boolean; locked: boolean; mine: boolean; open: () => void }) {
  const k = KIND[l.type] || KIND.link, p = Math.round(v?.progressPercent || 0), sec = Number(l.duration) || 0, note = (x?.description || l.description || "").trim();
  const info = [k.t, l.type === "video" && sec > 0 && mins(Math.max(1, Math.round(sec / 60))), l.type === "quiz" && x && x.questionsCount > 0 && count(x.questionsCount, "سؤال", "سؤالين", "أسئلة"), l.type === "quiz" && (x?.duration || sec || 30) > 0 && mins(Number(x?.duration || sec || 30))].filter(Boolean) as string[];
  const mid = l.type === "video" && p > 0 && !done;
  return (
    <button type="button" onClick={open} aria-disabled={locked || undefined} className={`cc-r group flex w-full items-center gap-3.5 rounded-[24px] p-2.5 text-right md:gap-5 md:p-3.5 ${locked ? "cc-lock" : ""}`}>
      <span className={`cc-i relative flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-[18px] md:h-[64px] md:w-[64px] md:rounded-[21px] ${k.c}`}><k.I size={26} className={l.type === "video" ? "-mr-0.5" : ""} />{done && <i className="cc-ok absolute -bottom-1.5 -left-1.5 flex h-7 w-7 items-center justify-center rounded-full"><PiCheckBold size={14} /></i>}</span>
      <span className="min-w-0 flex-1">
        <b className="cc-t line-clamp-2 text-[17px] font-black leading-[1.55] md:text-[20px]">{l.title}</b>
        <span className="cc-m block text-[15px] font-bold leading-[1.65] md:text-[16px]">{info.join("، ")}{locked ? "، كمّل اللي قبله الأول" : ""}</span>
        {note && <span className="cc-m line-clamp-2 text-[15px] font-bold leading-[1.7] md:text-[16px]">{note}</span>}
        {mid && <span className="mt-1.5 flex max-w-[420px] items-center gap-3"><span className="cc-bar relative block h-2 flex-1 overflow-hidden rounded-full"><motion.i initial={{ width: 0 }} animate={{ width: `${Math.max(4, p)}%` }} transition={{ duration: 0.8, ease: EASE }} className="absolute inset-y-0 right-0 block rounded-full bg-[#EACD2C]" /></span><span className="cc-t shrink-0 text-[14.500px] font-extrabold">{v && v.watchedSeconds >= 60 ? `اتفرجت ${mins(Math.floor(v.watchedSeconds / 60))}` : `${p}%`}</span></span>}
        {x && x.completedCount > 0 && <span className="mt-1.5 flex flex-wrap gap-1.5 text-[14.500px] font-extrabold"><span className="cc-chip cc-best">أعلى درجة {x.maxScore}%</span>{x.completedCount > 1 && <><span className="cc-chip max-md:hidden">المتوسط {x.avgScore}%</span><span className="cc-chip max-md:hidden">أقل درجة {x.minScore}%</span></>}<span className="cc-chip">خلّصته {x.completedCount === 1 ? "مرة" : x.completedCount === 2 ? "مرتين" : `${x.completedCount} مرات`}{x.attemptsCount > x.completedCount ? ` من ${x.attemptsCount}` : ""}</span></span>}
        {x && x.completedCount > 1 && <span className="cc-m mt-1 block text-[14.500px] font-bold leading-[1.65] md:hidden">المتوسط {x.avgScore}%، وأقل درجة {x.minScore}%</span>}
      </span>
      {locked || !mine ? <span className="cc-no flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full" aria-label="مقفول"><PiLockSimpleFill size={20} /></span>
        : <span className="cc-go flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-full px-5 text-[16px] font-black max-md:w-[46px] max-md:px-0 md:h-[52px] md:min-w-[128px] md:text-[17px]"><span className="max-md:hidden">{mid ? "كمّل" : l.type === "quiz" && x?.completedCount ? "افتح" : k.go}</span><PiArrowLeftBold size={17} /></span>}
    </button>
  );
}

/** كارت النوتة والسؤال: مشهد واحد صغير، وزرارين يبدّلوا بينهم */
function HintCard({ onTry }: { onTry?: () => void }) {
  const [ask, setAsk] = useState(false), touched = useRef(false);
  useEffect(() => { const t = setInterval(() => { if (!touched.current && !document.hidden) setAsk((a) => !a); }, 9000); return () => clearInterval(t); }, []);
  return (
    <section aria-label="النوتة والسؤال" className="cc-hint overflow-hidden rounded-[34px] p-4 text-white md:p-5">
      <div role="group" aria-label="اختار" className="cc-seg relative grid grid-cols-2 rounded-full p-1.5">
        {["نوتة", "سؤال"].map((t, i) => <button key={t} type="button" aria-pressed={ask === !!i} onClick={() => { touched.current = true; setAsk(!!i); }} className={`relative h-[46px] rounded-full text-[17px] font-black ${ask === !!i ? "text-[#17112B]" : ""}`}>{ask === !!i && <motion.i layoutId="cc-seg" transition={{ type: "spring", stiffness: 380, damping: 34 }} className="absolute inset-0 rounded-full bg-[#EACD2C]" />}<span className="relative">{t}</span></button>)}
      </div>
      <div className="cc-scene mt-3.5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={ask ? "a" : "n"} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.24 }}>
            {ask ? <AskScene /> : <NoteScene />}
            <h3 className="mt-4 text-[22px] font-black leading-[1.5]">{ask ? "اسأل المستر وإنت بتتفرج" : "علّم على الدقيقة المهمة"}</h3>
            <p className="mt-0.5 text-[16px] font-bold leading-[1.8] text-white/90 md:min-h-[87px]">{ask ? `اكتب سؤالك أو سجّله لحد ${MAX_SEC} ثانية، والرد بيوصلك في «أسئلتي». ليك ${PER_DAY} أسئلة كل يوم.` : "دوس القلم الأصفر، الفيديو يقف وتكتب. وترجع لنفس الدقيقة من «نوت الحصص»."}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      {onTry && <button type="button" onClick={onTry} className="cc-try mt-4 flex h-[56px] w-full items-center justify-center gap-2.5 rounded-full bg-white text-[17.500px] font-black text-[#35108A]"><PiPencilSimpleFill size={20} /> جرّبها في أول فيديو</button>}
      <SceneStyle />
    </section>
  );
}

/** الساعة الرملية: نفس ستايل رسومات «سؤال في دقيقة»، الرمل بينزل وبعدين بتتقلب */
const Hourglass = () => (
  <svg aria-hidden viewBox="0 0 320 300" className="block h-auto w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <g className="hg-f" style={{ animationDelay: "-1s" }}><path d="M52 96L58 78L64 96L82 102L64 108L58 126L52 108L34 102Z" fill="#FFFFFF" stroke="#17112B" strokeWidth="6" /></g>
    <g className="hg-f" style={{ animationDelay: "-2.4s" }}><path d="M268 62C262 50 244 53 246 67C247 78 260 85 268 92C276 85 289 78 290 67C292 53 274 50 268 62Z" fill="#6323E6" stroke="#17112B" strokeWidth="6" /></g>
    <g className="hg-f" style={{ animationDelay: "-3.6s" }}><circle cx="276" cy="196" r="15" fill="#FFFFFF" stroke="#17112B" strokeWidth="6" /><path d="M276 188V197L282 201" stroke="#17112B" strokeWidth="4.500" /></g>
    <g className="hg-f" style={{ animationDelay: "-.4s" }}><circle cx="52" cy="206" r="9" fill="#6323E6" stroke="#17112B" strokeWidth="6" /></g>
    <ellipse cx="164" cy="284" rx="84" ry="9" fill="#17112B" opacity=".16" />
    <g className="hg-t">
      {/* ضل صلب ناحية تحت يمين */}
      <g transform="translate(9 9)" fill="#17112B" stroke="#17112B" strokeWidth="8"><rect x="96" y="28" width="128" height="27" rx="12" /><rect x="96" y="243" width="128" height="27" rx="12" /><path d="M113 55V88C113 118 146 130 146 149C146 168 113 180 113 210V243H207V210C207 180 174 168 174 149C174 130 207 118 207 88V55Z" /></g>
      <path d="M113 55V88C113 118 146 130 146 149C146 168 113 180 113 210V243H207V210C207 180 174 168 174 149C174 130 207 118 207 88V55Z" fill="#FFFFFF" stroke="#17112B" strokeWidth="8" />
      <clipPath id="hg-a"><path d="M118 55V88C118 114 151 128 151 149H169C169 128 202 114 202 88V55Z" /></clipPath><clipPath id="hg-b"><path d="M118 243V210C118 184 151 170 151 149H169C169 170 202 184 202 210V243Z" /></clipPath>
      <g clipPath="url(#hg-a)"><rect className="hg-up" x="110" y="76" width="100" height="74" fill="#6323E6" /></g>
      <g clipPath="url(#hg-b)"><path className="hg-dn" d="M104 246V214C128 210 146 198 160 184C174 198 192 210 216 214V246Z" fill="#6323E6" /></g>
      <path className="hg-s" d="M160 146V238" stroke="#6323E6" strokeWidth="6" strokeDasharray="3 10" />
      <path d="M129 70V88C129 96 132 102 137 107" stroke="#DCD6F2" strokeWidth="7" />
      <rect x="96" y="28" width="128" height="27" rx="12" fill="#6323E6" stroke="#17112B" strokeWidth="8" /><rect x="96" y="243" width="128" height="27" rx="12" fill="#6323E6" stroke="#17112B" strokeWidth="8" /><path d="M112 41H150M112 256H150" stroke="#A884F5" strokeWidth="6" />
    </g>
    <style>{`@media (prefers-reduced-motion: no-preference) { .hg-t { transform-origin: 160px 149px; animation: hg-t 7s cubic-bezier(.6,0,.3,1) infinite; } .hg-up { transform-origin: 0 150px; animation: hg-up 7s linear infinite; } .hg-dn { transform-origin: 0 246px; animation: hg-dn 7s linear infinite; } .hg-s { animation: hg-s .5s linear infinite, hg-o 7s linear infinite; } .hg-f { animation: hg-f 4.8s ease-in-out infinite; } }
      @keyframes hg-t { 0%, 84% { transform: none; } 97%, 100% { transform: rotate(180deg); } } @keyframes hg-up { 0% { transform: none; } 80%, 100% { transform: scaleY(0); } } @keyframes hg-dn { 0% { transform: scaleY(0); } 80%, 100% { transform: none; } } @keyframes hg-s { to { stroke-dashoffset: -13; } } @keyframes hg-o { 0%, 77% { opacity: 1; } 80%, 100% { opacity: 0; } } @keyframes hg-f { 50% { transform: translateY(-9px); } }`}</style>
  </svg>
);
const Soon = () => (
  <motion.section initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6, ease: EASE }} className="cc-soon flex flex-col items-center gap-2 rounded-[36px] px-5 pb-9 pt-7 text-center text-[#17112B] md:flex-row md:justify-center md:gap-14 md:rounded-[48px] md:px-14 md:py-10 md:text-right">
    <div className="w-[210px] shrink-0 md:w-[290px]"><Hourglass /></div>
    <div><h3 className="text-[clamp(32px,4.600vw,62px)] font-black leading-[1.35]">المحتوى نازل<br />{kashida("قريب أوي", 2)}</h3><p className="mt-2 text-[clamp(18px,1.700vw,23px)] font-extrabold leading-[1.8]">متستعجلش، هتلاقيه هنا أول ما ينزل</p></div>
  </motion.section>
);

export function CourseContent({ ready, units, mine, videos, exams, isDone, isLocked, onOpen, onTry, bones }: { ready: boolean; units: Unit[]; mine: boolean; videos: Record<string, Vid>; exams: Record<string, Exam>; isDone: (l: Lesson) => boolean; isLocked: (l: Lesson) => boolean; onOpen: (l: Lesson) => void; onTry?: () => void; bones: ReactNode }) {
  const [open, setOpen] = useState<Record<string, boolean>>({}), first = useRef("");
  const total = units.reduce((n, u) => n + u.lessons.length, 0), did = (l: Lesson) => mine && (l.type === "video" || l.type === "quiz") && isDone(l);
  // بيفتح لوحده على الجزء اللي الطالب واقف فيه
  useEffect(() => {
    const u = units.find((x) => x.lessons.some((l) => (l.type === "video" || l.type === "quiz") && !did(l))) || units.find((x) => x.lessons.length) || units[0];
    if (u && first.current !== u.id && (!first.current || Object.keys(open).length < 2)) { first.current = u.id; setOpen({ [u.id]: true }); }
  }, [units, videos, exams]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section id="course-content" className="cc scroll-mt-24 px-4 pb-8 pt-8 md:px-5 md:pb-10 md:pt-14">
      <div className="mx-auto max-w-[1320px]">
        <div className="mb-4 flex flex-wrap items-baseline gap-x-4 px-1 md:mb-7"><h2 className="cc-h text-[26px] font-black leading-[1.5] md:text-[clamp(34px,3.2vw,46px)]">{kashida("محتوى الكورس", 2)}</h2>{ready && total > 0 && <span className="cc-m text-[16px] font-extrabold md:text-[19px]">{count(units.length, "جزء", "جزئين", "أجزاء")}، {count(total, "درس", "درسين", "دروس")}</span>}</div>
        {!ready ? bones : !total ? <Soon /> : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_372px] lg:gap-6">
            <div className="grid min-w-0 gap-3 md:gap-4">
              {units.map((u, i) => {
                const on = !!open[u.id], track = u.lessons.filter((l) => l.type === "video" || l.type === "quiz"), n = track.filter(did).length;
                const watch = u.lessons.reduce((s, l) => s + (l.type === "video" ? Number(l.duration) || 0 : 0), 0);
                return (
                  <article key={u.id} className="cc-u rounded-[32px] md:rounded-[40px]">
                    <button type="button" aria-expanded={on} onClick={() => setOpen({ ...open, [u.id]: !on })} className="cc-top flex w-full items-center gap-4 rounded-[32px] p-3.5 text-right md:gap-5 md:rounded-[40px] md:p-5">
                      <span className={`flex h-[62px] w-[58px] shrink-0 items-center justify-center rounded-[20px] text-[30px] font-black leading-none tabular-nums md:h-[80px] md:w-[74px] md:rounded-[24px] md:text-[40px] ${n && n === track.length ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#6323E6] text-white"}`}>{i + 1}</span>
                      <span className="min-w-0 flex-1"><b className="cc-t line-clamp-2 text-[20px] font-black leading-[1.5] md:text-[27px]">{u.title}</b><span className="cc-m block text-[15px] font-bold leading-[1.65] md:text-[17px]">{u.lessons.length ? [count(u.lessons.length, "درس", "درسين", "دروس"), watch > 0 && `${mins(Math.max(1, Math.round(watch / 60)))} شرح`, mine && n > 0 && (n === track.length ? "خلّصته كله" : `خلّصت ${n} من ${track.length}`)].filter(Boolean).join("، ") : "الدروس هتنزل قريب"}</span></span>
                      <span aria-hidden className="cc-c flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full md:h-[54px] md:w-[54px]"><PiCaretDownBold size={20} className={`transition-transform duration-300 ${on ? "rotate-180" : ""}`} /></span>
                    </button>
                    <AnimatePresence initial={false}>{on && u.lessons.length > 0 && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.38, ease: EASE }} className="overflow-hidden">
                        <div className="grid gap-1.5 px-2 pb-2 md:gap-2 md:px-3 md:pb-3">{u.lessons.map((l) => <Row key={l.id} l={l} v={videos[l.id]} x={exams[l.id]} mine={mine} done={did(l)} locked={mine && isLocked(l)} open={() => onOpen(l)} />)}</div>
                      </motion.div>)}</AnimatePresence>
                  </article>
                );
              })}
            </div>
            <div className="lg:sticky lg:top-[100px]"><HintCard onTry={onTry} /></div>
          </div>
        )}
      </div>
      <style>{`
        .cc-h { color: #6323E6; } html.dark .cc-h { color: #FFFFFF; } .cc-t { color: #14101F; } html.dark .cc-t { color: #F5F5F7; } .cc-m { color: #5F5F67; } html.dark .cc-m { color: #A9A9B2; }
        .cc-u { background: #F4F4F5; } html.dark .cc-u { background: #17171B; } .cc-c { background: #FFFFFF; color: #6323E6; transition: background-color .2s, color .2s; } html.dark .cc-c { background: #2A2A30; color: #EACD2C; }
        .cc-r { background: #FFFFFF; transition: background-color .2s; } html.dark .cc-r { background: #222227; } .cc-i { transition: transform .3s cubic-bezier(.34,1.56,.64,1); } .cc-v { background: #6323E6; color: #FFFFFF; } .cc-q { background: #17112B; color: #EACD2C; } html.dark .cc-q { background: #3A3A42; } .cc-w { background: #EACD2C; color: #17112B; } .cc-f { background: #E9E2FB; color: #4814B0; } html.dark .cc-f { background: #35108A; color: #FFFFFF; }
        .cc-ok { background: #15803D; color: #FFFFFF; box-shadow: 0 0 0 3px #FFFFFF; } html.dark .cc-ok { box-shadow: 0 0 0 3px #222227; } .cc-bar { background: #E4E4E8; } html.dark .cc-bar { background: #3A3A42; } .cc-chip { background: #F0F0F2; color: #45454D; border-radius: 999px; padding: 3px 12px; } html.dark .cc-chip { background: #33333A; color: #D8D8DE; } :is(.cc-chip.cc-best, html.dark .cc-chip.cc-best) { background: #EACD2C; color: #17112B; }
        .cc-go { background: #F0F0F2; color: #6323E6; transition: background-color .2s, color .2s; } html.dark .cc-go { background: #33333A; color: #F5F5F7; } .cc-no { color: #73737C; background: #F0F0F2; } html.dark .cc-no { background: #33333A; color: #A9A9B2; } .cc-lock .cc-i { opacity: .5; } .cc button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .cc button:focus-visible { outline: 3px solid #EACD2C; outline-offset: -3px; } .cc-r:active { opacity: .8; }
        @media (hover: hover) { .cc-r:hover .cc-i { transform: scale(1.06) rotate(-3deg); } .cc-r:hover .cc-go { background: #6323E6; color: #FFFFFF; } .cc-top:hover .cc-c { background: #6323E6; color: #FFFFFF; } .cc-try:hover { background: #EACD2C; color: #17112B; } }
        .cc-hint { background: #6323E6; } html.dark .cc-hint { background: #4E18BF; } .cc-seg { background: #4814B0; } html.dark .cc-seg { background: #35108A; } .cc-hint .gd-v { background: #17112B; height: 128px; border-radius: 24px; } .cc-soon { background: #EACD2C; }
      `}</style>
    </section>
  );
}
