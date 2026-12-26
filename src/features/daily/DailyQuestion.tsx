/**
 * «سؤال في دقيقة»: سؤال كل يوم وقدام الطالب 60 ثانية.
 * قبل: الاسم والزرار. وهو بيحل: شريط الوقت والسؤال والاختيارات. بعد: الصح وليه، وعدد الأيام اللي ورا بعض.
 * المقاسات على عرض الكارت نفسه (@container).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PiCheckBold, PiFireFill, PiPlayFill } from "react-icons/pi";
import toast from "react-hot-toast";
import { useApp } from "@/context/AppContext";
import { Chem } from "./Chem";
import { QuizArt } from "./QuizArt";
import { TaalaAfhemak } from "@/components/ui/TaalaAfhemak";
import { answerDaily, loadDaily, rate, run, start, started, today, type Daily, type Mine } from "./store";

const EASE = [0.22, 0.8, 0.24, 1] as const, FULL = 60;
const days = (n: number) => (n === 1 ? "أول يوم" : n === 2 ? "يومين ورا بعض" : `${n} ${n <= 10 ? "أيام" : "يوم"} ورا بعض`);

/** معدله في الأسئلة اللي فاتت: حلقة بتتملي على قد الصح */
const Rate = ({ r }: { r: { n: number; ok: number; p: number } }) => (
  <span className="sq-rate flex shrink-0 items-center rounded-full"><svg aria-hidden viewBox="0 0 44 44" className="sq-ring shrink-0" fill="none" strokeLinecap="round"><circle cx="22" cy="22" r="18" stroke="#6323E6" strokeWidth="6" /><motion.circle cx="22" cy="22" r="18" stroke="#EACD2C" strokeWidth="6" transform="rotate(-90 22 22)" initial={{ pathLength: 0 }} animate={{ pathLength: r.p / 100 }} transition={{ duration: 1, ease: EASE }} style={{ opacity: r.p ? 1 : 0 }} /></svg><span className="leading-[1.35]"><b dir="ltr" className="sq-pc block text-right font-black tabular-nums">{r.p}%</b><span className="sq-of block font-extrabold">معدلك، {r.ok} صح من {r.n}</span></span></span>
);

export default function DailyQuestion() {
  const { user } = useApp(), [q, setQ] = useState<Daily | null>(null), [mine, setMine] = useState<Mine | null>(null), [at, setAt] = useState<number | null>(null), [now, setNow] = useState(Date.now()), [pick, setPick] = useState<number | null>(null), busy = useRef(false), [open, setOpen] = useState(false), [fresh, setFresh] = useState(false);
  const load = useCallback(() => { loadDaily().then((x) => { setQ(x.q); setMine(x.mine); setAt(x.mine ? null : started(x.q.key)); setPick(null); }); }, []);
  useEffect(() => { load(); }, [load, user?.studentId]);
  // المنصة مفتوحة من إمبارح؟ يجيب سؤال النهارده
  useEffect(() => { const f = () => { if (!document.hidden && q && !q.key.startsWith(today())) load(); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [q, load]);
  const live = !!at && !mine, left = live ? Math.max(0, FULL - (now - at!) / 1000) : FULL;
  useEffect(() => { if (!live || pick !== null) return; setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, [live, pick]);
  const send = useCallback(async (p: number) => {
    if (!q || busy.current) return; busy.current = true; setPick(p);
    try { const m = await answerDaily(q, p); setTimeout(() => { setMine(m); setOpen(true); setFresh(true); busy.current = false; }, p ? 650 : 0); }
    catch { busy.current = false; setPick(null); if (p) toast.error("إجابتك ماتبعتتش، اتأكد من النت ودوس تاني"); else setTimeout(() => setNow(Date.now()), 3000); }
  }, [q]);
  useEffect(() => { if (live && left <= 0 && pick === null) send(0); }, [live, left, pick, send]);

  const ok = !!mine && mine.pick === mine.correct, streak = mine ? run() : 0, avg = q && !live ? rate() : null, stage = !q ? "wait" : mine ? "done" : live ? "live" : "ask";
  return (
    <div className="sq relative overflow-hidden rounded-[24px] text-white md:rounded-[34px]" data-s={stage} data-avg={avg ? 1 : undefined}>
      <div className="sq-in relative">
        {stage === "done" && !ok ? <TaalaAfhemak play={fresh} className="sq-art sq-taal overflow-visible" /> : <img src="/images/brand/minute-question.svg" alt="سؤال في دقيقة" width={1528} height={980} className="sq-art" draggable={false} />}
        <div className="sq-body min-w-0 flex-1">
          {stage === "wait" ? <div aria-hidden className="sq-row animate-pulse"><i className="block h-[62px] w-full max-w-[420px] rounded-[20px] bg-[#7A45EC]" /></div>
            : stage === "ask" ? (
              <div className="sq-row">
                <div className="sq-mid min-w-0 flex-1"><QuizArt />{avg && <Rate r={avg} />}</div>
                <button type="button" onClick={() => setAt(start(q!.key))} className="sq-go flex shrink-0 items-center justify-center gap-3 rounded-full font-black"><PiPlayFill /> ابدأ</button>
              </div>
            ) : stage === "live" ? (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                <div className="flex items-center gap-4"><span className="sq-time relative block h-3 flex-1 overflow-hidden rounded-full"><i className="absolute inset-y-0 right-0 block rounded-full transition-[width] duration-200 ease-linear" style={{ width: `${(left / FULL) * 100}%`, background: left <= 10 ? "#FF6B5E" : "#EACD2C" }} /></span><b role="timer" className={`w-[52px] text-left text-[30px] font-black leading-none tabular-nums ${left <= 10 ? "text-[#FFB4AC]" : ""}`}>{Math.ceil(left)}</b></div>
                <p className="sq-q mt-4 font-black [text-wrap:balance]"><Chem t={q!.title} /></p>
                <div className="sq-opts mt-4">{q!.choices.map((o, i) => <button key={i} type="button" disabled={pick !== null} onClick={() => send(i + 1)} className={`sq-o min-h-[50px] rounded-[16px] px-4 py-2 text-[16.5px] @min-[620px]:min-h-[58px] @min-[620px]:rounded-[20px] @min-[620px]:px-5 @min-[620px]:text-[18px] font-extrabold leading-[1.5] ${pick === i + 1 ? "sq-me" : ""}`}><Chem t={o} /></button>)}</div>
              </motion.div>
            ) : !ok ? (
              <motion.div initial={fresh ? { opacity: 0, x: -18 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, delay: fresh ? 0.9 : 0, ease: EASE }}>
                <p className="sq-by sq-tx font-bold leading-[1.75] text-white/90 [text-wrap:pretty]"><Chem t={q!.title} /></p>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1"><b className="sq-q flex items-center gap-2.5 font-black text-[#EACD2C]"><PiCheckBold size={23} className="shrink-0" /><Chem t={q!.choices[mine!.correct - 1] || ""} /></b>{mine!.pick ? <s aria-label={`إجابتك: ${q!.choices[mine!.pick - 1]}`} className="sq-tx relative font-bold no-underline"><Chem t={q!.choices[mine!.pick - 1] || ""} /><i aria-hidden className="absolute inset-x-[-4px] top-1/2 h-[2.5px] -rotate-3 rounded-full bg-[#FF9A90]" /></s> : <span className="sq-tx font-bold">الوقت خلص قبل ما تجاوب</span>}</p>
                {mine!.note && <p className="sq-tx mt-1.5 font-bold leading-[1.8] [text-wrap:pretty]"><Chem t={mine!.note} /></p>}
                <div className="mt-3 flex flex-wrap items-center gap-3">{avg && <Rate r={avg} />}<span className="text-[14.5px] font-extrabold">سؤال جديد بكرة</span></div>
              </motion.div>
            ) : (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                <div className="sq-ok">
                  <div className="sq-by flex min-w-0 flex-1 items-center gap-3"><span className="sq-tick flex shrink-0 items-center justify-center bg-[#EACD2C] text-[#17112B]"><PiCheckBold /></span>
                  <p className="min-w-0 flex-1"><b className="sq-t block font-black">صح عليك</b><span className="sq-of block font-bold leading-[1.65] text-white/90">سؤال جديد بكرة</span></p></div>
                  <div className="sq-pills">{avg && <Rate r={avg} />}{streak > 0 && <span className="sq-run flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#17112B] font-black"><PiFireFill size={20} className="shrink-0 text-[#EACD2C]" />{days(streak)}</span>}</div>
                </div>
                <AnimatePresence initial={false}>{open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
                  <div className="sq-why mt-3 rounded-[18px] p-4 md:rounded-[24px] md:p-5"><p className="sq-tx font-bold leading-[1.7] text-white/90"><Chem t={q!.title} /></p><p className="mt-1 text-[18.5px] font-black md:text-[21px] leading-[1.6] text-[#EACD2C]"><Chem t={q!.choices[mine!.correct - 1] || ""} /></p>{mine!.note && <p className="sq-tx mt-1 font-bold leading-[1.8]"><Chem t={mine!.note} /></p>}</div>
                </motion.div>}</AnimatePresence>
                <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1.5 h-10 px-1 text-[15px] font-black md:text-[16px] underline decoration-2 underline-offset-[6px]">{open ? "اخفي الشرح" : "شوف الإجابة وليه"}</button>
              </motion.div>
            )}
        </div>
      </div>
      <style>{`
        .sq { background: #6323E6; container-type: inline-size; } html.dark .sq { background: #4E18BF; } .sq-in { display: flex; flex-direction: column; align-items: stretch; gap: 12px; padding: 16px; } .sq-art { width: 132px; height: auto; margin-inline: auto; } .sq[data-s="live"] .sq-art { width: 92px; }
        .sq-tx { font-size: 15.5px; } .sq-of { font-size: 13.5px; } .sq-pc { font-size: 18px; } .sq-ring { width: 40px; height: 40px; } .sq-rate { gap: 9px; padding: 5px 5px 5px 14px; } .sq-go { height: 48px; padding-inline: 28px; font-size: 17px; } .sq-tick { width: 40px; height: 40px; border-radius: 14px; font-size: 21px; } .sq-pills { display: flex; gap: 8px; margin-top: 12px; } .sq-pills > * { flex: 1 1 auto; } .sq-run { min-height: 50px; padding-inline: 14px; font-size: 14.5px; }
        /* على الفون: التيبوجرافي والرسمة جنب بعض، والزرار تحتهم. وبعد الحل التيبوجرافي بيقف جنب النتيجة */
        @container (max-width: 619.9px) { .sq[data-s="ask"] .sq-in { display: grid; grid-template-columns: 43% minmax(0, 1fr); align-items: center; gap: 12px 14px; } .sq[data-s="ask"] :is(.sq-body, .sq-row, .sq-mid) { display: contents; } .sq[data-s="ask"] .sq-art { width: 100%; max-width: 170px; } .sq[data-s="ask"] .sq-go { grid-column: 1 / -1; } .sq[data-avg][data-s="ask"] .sq-go { grid-column: 2; } .sq[data-s="ask"] .sq-rate { justify-content: center; } .sq[data-s="ask"] .sq-rate .sq-of { font-size: 0; } .sq[data-s="ask"] .sq-rate .sq-of::after { content: "معدلك"; font-size: 13px; }
          .sq[data-s="done"] .sq-in { display: block; } .sq[data-s="done"] .sq-art { position: absolute; top: 16px; right: 16px; width: 104px; } .sq[data-s="done"] .sq-by { min-height: 70px; padding-right: 118px; } .sq[data-s="done"] .sq-ok .sq-by { flex-direction: row-reverse; } .sq[data-s="done"]:has(.sq-taal) .sq-by { min-height: 82px; display: flex; align-items: center; } }
        .sq-row { display: flex; flex-direction: column; gap: 16px; text-align: center; } .sq-t { font-size: 19px; line-height: 1.5; } .sq-q { font-size: 19px; line-height: 1.6; } .sq-opts { display: grid; gap: 9px; }
        .sq-go { background: #EACD2C; color: #17112B; transition: transform .3s cubic-bezier(.34,1.56,.64,1); } .sq-go:active { transform: scale(.96); } .sq-time { background: #4814B0; } .sq-o { background: #4814B0; color: #FFFFFF; transition: background-color .2s, color .2s, transform .15s; } .sq-o:active { transform: scale(.98); } .sq-o:disabled { opacity: .55; } .sq-o.sq-me { background: #EACD2C; color: #17112B; opacity: 1; } .sq-why { background: #4814B0; } html.dark :is(.sq-time, .sq-o:not(.sq-me), .sq-why) { background: #35108A; }
        @media (hover: hover) { .sq-o:enabled:hover { background: #FFFFFF !important; color: #35108A; } .sq-go:hover { transform: scale(1.04); } }
        .sq-rate { background: #4814B0; } html.dark .sq-rate { background: #35108A; } .sq-mid { display: flex; flex-direction: column; align-items: center; gap: 14px; } @container (min-width: 620px) { .sq-mid { flex-direction: row; justify-content: center; flex-wrap: wrap; } } @container (min-width: 1000px) { .sq-mid { flex-wrap: nowrap; justify-content: space-evenly; gap: 28px; } }
        @container (min-width: 620px) { .sq-tx { font-size: 17px; } .sq-of { font-size: 15px; } .sq-pc { font-size: 21px; } .sq-ring { width: 52px; height: 52px; } .sq-rate { gap: 12px; padding: 6px 6px 6px 20px; } .sq-go { height: 62px; padding-inline: 36px; font-size: 20px; } .sq-tick { width: 58px; height: 58px; border-radius: 20px; font-size: 29px; } .sq-ok { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; } .sq-pills { margin: 0; align-items: center; } .sq-pills > * { flex: none; } .sq-run { min-height: 46px; } .sq-in { flex-direction: row; align-items: center; gap: 34px; padding: 28px 36px; } .sq-art, .sq-art.sq-taal { width: 200px; margin: 0; flex-shrink: 0; } .sq[data-s="live"] .sq-art { width: 150px; align-self: flex-start; } .sq-row { flex-direction: row; align-items: center; text-align: right; } .sq-t { font-size: 27px; } .sq-q { font-size: 25px; } .sq-opts { grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); } }
        @container (min-width: 1000px) { .sq-in { gap: 48px; padding: 32px 48px; } .sq-art { width: 236px; } .sq-art.sq-taal { width: 250px; } .sq[data-s="live"] .sq-art { width: 190px; } }
      `}</style>
    </div>
  );
}
