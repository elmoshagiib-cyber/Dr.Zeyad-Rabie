/** أسئلتي: تذاكر النهارده، وكل سؤال وتحته رد المستر. بتشتغل كصفحة لوحدها وجوه النوتة */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { PiCaretDownBold, PiPaperPlaneTiltFill, PiPlayFill, PiPlusBold, PiQuestionBold } from "react-icons/pi";
import toast from "react-hot-toast";
import { useApp } from "@/context/AppContext";
import { TeacherFace } from "@/components/ui/TeacherFace";
import { Guide } from "./Guide";
import { Recorder, VoicePlay } from "./Voice";
import { ask, loadQuestions, markSeen, PER_DAY, useQuestions, type Question, type Voice } from "./askStore";
import { clock } from "./store";

type View = "all" | "wait" | "done";
const EASE = [0.22, 0.8, 0.24, 1] as const;
const hour = (d: number) => new Date(d).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" });
const when = (s: string) => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(s).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? `النهارده ${hour(+new Date(s))}` : d === 1 ? "امبارح" : new Date(s).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }); };

/** تذكرة سؤال: صفرا لو لسه، وفاضية لو اتصرفت */
const Ticket = ({ on, n }: { on: boolean; n: number }) => (
  <svg aria-hidden viewBox="0 0 64 44" className="h-auto w-full"><path d="M10 2H54A8 8 0 0 1 62 10V15A7 7 0 0 0 62 29V34A8 8 0 0 1 54 42H10A8 8 0 0 1 2 34V29A7 7 0 0 0 2 15V10A8 8 0 0 1 10 2Z" fill={on ? "#EACD2C" : "none"} stroke={on ? "#EACD2C" : "#9B78F2"} strokeWidth="2.5" strokeDasharray={on ? undefined : "5 4"} strokeLinejoin="round" />{on && <path d="M44 9V35" stroke="#17112B" strokeWidth="2.5" strokeDasharray="4 4.500" />}{on && <text x="25" y="30" textAnchor="middle" fontSize="21" fontWeight="900" fill="#17112B">{n}</text>}</svg>
);

function Composer({ left, onDone }: { left: number; onDone: () => void }) {
  const { user } = useApp();
  const [text, setText] = useState(""), [voice, setVoice] = useState<Voice | null>(null), [busy, setBusy] = useState(false);
  const send = async () => {
    if (!user?.studentId || busy || !left || (!text.trim() && !voice)) return;
    setBusy(true);
    const r = await ask({ studentId: user.studentId, authId: user.id, courseId: null, course: "", lessonId: null, lesson: "", t: 0, text, voice });
    setBusy(false);
    if (r.q) { toast.success("السؤال وصل للمستر"); setText(""); setVoice(null); onDone(); } else toast.error(r.error!);
  };
  return (
    <div className="nb-card rounded-[26px] p-4 sm:p-5">
      <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1000} aria-label="سؤالك" placeholder="اكتب سؤالك للمستر" className="block w-full resize-none bg-transparent px-1 text-[18px] font-extrabold leading-[1.8] outline-none" />
      <div className="mt-2 flex items-center gap-2.5"><div className="min-w-0 flex-1"><Recorder tone="soft" value={voice} onChange={setVoice} /></div><button type="button" onClick={send} aria-label="ابعت السؤال" disabled={busy || !left || (!text.trim() && !voice)} className={`flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-[#6323E6] text-white active:scale-95 disabled:opacity-40 ${busy ? "animate-pulse" : ""}`}><PiPaperPlaneTiltFill size={22} /></button></div>
    </div>
  );
}

function Item({ q, onGo }: { q: Question; onGo: (q: Question) => void }) {
  return (
    <li className="nb-card rounded-[28px] p-4 sm:p-5">
      <div className="flex items-center gap-2.5">
        {q.lesson_id ? <><button type="button" onClick={() => onGo(q)} aria-label={`افتح الدرس عند ${clock(q.at_second)}`} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#6323E6] px-3.5 text-[14.5px] font-black tabular-nums text-white"><PiPlayFill size={13} /><bdi>{clock(q.at_second)}</bdi></button><span className="min-w-0 flex-1 truncate text-[15px] font-extrabold">{q.lesson_title}</span></> : <span className="flex-1 text-[15px] font-extrabold">سؤال عام</span>}
        <span className="nb-m shrink-0 text-[13.5px] font-bold">{when(q.created_at)}</span>
      </div>
      {/* السؤال على اليمين */}
      <div className="mt-4 flex flex-col items-start gap-2 pl-9 sm:pl-14">
        {q.body && <p dir="auto" className="ak-q max-w-full whitespace-pre-wrap break-words rounded-[22px] rounded-tr-[7px] px-4 py-3 text-[17px] font-extrabold leading-[1.8]">{q.body}</p>}
        {q.audio_path ? <div className="flex w-[min(300px,100%)]"><VoicePlay path={q.audio_path} sec={q.audio_seconds} /></div> : !q.body && <p className="ak-q rounded-[22px] rounded-tr-[7px] px-4 py-3 text-[15.5px] font-bold">سؤال صوتي، التسجيل اتمسح بعد الرد</p>}
      </div>
      {/* رد المستر على الشمال ومعاه صورته */}
      {q.answered_at ? (
        <div className="mt-4 flex items-start justify-end gap-2.5">
          <div className="flex min-w-0 flex-1 flex-col items-end">
            <span className="mb-1.5 flex flex-wrap items-center justify-end gap-x-2 px-1 leading-[1.6]">{!q.seen_at && <span className="rounded-full bg-[#6323E6] px-2.5 text-[12.5px] font-black leading-[1.9] text-white">جديد</span>}<span className="nb-m text-[13px] font-bold">{when(q.answered_at)}</span><b className="text-[15px] font-black">مستر زياد</b></span>
            <div className={`max-w-full rounded-[22px] rounded-tl-[7px] bg-[#EACD2C] text-[#17112B] ${q.answer_audio_path ? "w-[min(320px,100%)] p-2" : "px-4 py-3"}`}>
              {q.answer && <p dir="auto" className={`whitespace-pre-wrap break-words text-[17px] font-extrabold leading-[1.85] ${q.answer_audio_path ? "px-2.5 pb-2 pt-1" : ""}`}>{q.answer}</p>}
              {q.answer_audio_path && <div className="ak-v flex"><VoicePlay path={q.answer_audio_path} sec={q.answer_audio_seconds} /></div>}
            </div>
          </div>
          <TeacherFace size={46} />
        </div>
      ) : <div className="mt-4 flex items-center justify-end gap-2.5"><span className="nb-m text-[15px] font-extrabold">وصل للمستر ومستني الرد</span><TeacherFace size={34} className="ak-wait" /></div>}
    </li>
  );
}

export default function Asks({ onGo, page = false }: { onGo: () => void; page?: boolean }) {
  const { user } = useApp();
  const navigate = useNavigate();
  const list = useQuestions();
  const [view, setView] = useState<View>("all"), [write, setWrite] = useState(false), [how, setHow] = useState(false), [tried, setTried] = useState(false);
  useEffect(() => {
    if (!user?.studentId) return;
    let t = 0, on = true;
    loadQuestions(user.studentId, true).then(() => { if (on) { setTried(true); t = window.setTimeout(markSeen, 2500); } });
    return () => { on = false; clearTimeout(t); };
  }, [user?.studentId]);
  const go = (q: Question) => { const to = `/courses/${q.course_id}?lesson=${q.lesson_id}&t=${q.at_second}`; onGo(); if (location.pathname === `/courses/${q.course_id}`) location.assign(to); else navigate(to); };
  const today = useMemo(() => (list || []).map((q) => +new Date(q.created_at)).filter((d) => Date.now() - d < 864e5).sort((a, b) => a - b), [list]);
  const left = Math.max(0, PER_DAY - today.length);
  const wait = (list || []).filter((q) => !q.answered_at).length, all = list?.length || 0;
  const shown = (list || []).filter((q) => (view === "all" ? true : view === "wait" ? !q.answered_at : !!q.answered_at));
  const wrap = page ? "" : "h-full overflow-y-auto overscroll-contain px-5 pb-10 pt-5 lg:px-8";

  if (!list) return <div className={wrap}>{tried ? <div className="py-16 text-center"><p className="text-[18px] font-black">الأسئلة ماحمّلتش</p><button type="button" onClick={() => user?.studentId && loadQuestions(user.studentId, true)} className="mt-4 h-12 rounded-full bg-[#6323E6] px-8 text-[16px] font-black text-white">جرّب تاني</button></div> : <div className="space-y-3.5">{[150, 190, 150].map((h, i) => <div key={i} className="nb-card animate-pulse rounded-[28px]" style={{ height: h }} />)}</div>}</div>;
  return (
    <div className={wrap}>
      {/* تذاكر النهارده */}
      <section className="ak-top rounded-[30px] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="min-w-[200px] flex-1"><b className="block text-[clamp(21px,5.8vw,28px)] font-black leading-[1.5]">{left ? <>فاضلك {left === 1 ? "سؤال واحد" : left === 2 ? "سؤالين" : `${left} أسئلة`} النهارده</> : "خلّصت أسئلة النهارده"}</b><span className="block text-[14.5px] font-bold leading-[1.7]">{today.length ? `أول تذكرة بترجعلك ${new Date(today[0] + 864e5).getDate() === new Date().getDate() ? "النهارده" : "بكرة"} ${hour(today[0] + 864e5)}` : "كل سؤال بتذكرة، وبيرد عليك مستر زياد"}</span></div>
          <div className="grid w-full max-w-[330px] grid-cols-5 gap-2 sm:w-[330px]">{Array.from({ length: PER_DAY }, (_, i) => <Ticket key={i} n={i + 1} on={i < left} />)}</div>
        </div>
        {left > 0 && <button type="button" aria-expanded={write} onClick={() => setWrite((x) => !x)} className="mt-4 flex h-[50px] items-center gap-2.5 rounded-full bg-white px-6 text-[16px] font-black text-[#17112B]"><PiPlusBold size={18} className={`transition-transform duration-300 ${write ? "rotate-45" : ""}`} /> {write ? "إلغاء" : "اسأل سؤال"}</button>}
      </section>
      <AnimatePresence initial={false}>{write && left > 0 && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: EASE }} className="overflow-hidden"><div className="pt-3.5"><Composer left={left} onDone={() => { setWrite(false); setView("all"); }} /></div></motion.div>}</AnimatePresence>

      {!all ? <div className="mt-7"><Guide first onGo={onGo} only="ask" /></div> : (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {([["all", "الكل", all], ["wait", "مستني الرد", wait], ["done", "اترد عليه", all - wait]] as [View, string, number][]).map(([k, t, c]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={`h-10 rounded-full px-4 text-[14.5px] font-black ${view === k ? "nb-on" : "nb-key"}`}>{t} <bdi className="tabular-nums">{c}</bdi></button>)}
            <button type="button" aria-expanded={how} onClick={() => setHow((x) => !x)} className="nb-h mr-auto flex h-10 items-center gap-1.5 text-[14.5px] font-black"><PiQuestionBold size={17} /> أسأل من الدرس إزاي؟ <PiCaretDownBold size={14} className={`transition-transform duration-300 ${how ? "rotate-180" : ""}`} /></button>
          </div>
          <AnimatePresence initial={false}>{how && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden"><div className="pt-4"><Guide first={false} onGo={onGo} only="ask" /></div></motion.div>}</AnimatePresence>
          {shown.length ? <ul className="mt-4 grid grid-cols-1 items-start gap-3.5 xl:grid-cols-2">{shown.map((q) => <Item key={q.id} q={q} onGo={go} />)}</ul> : <p className="nb-m py-14 text-center text-[16.5px] font-bold">{view === "wait" ? "المستر رد على كل أسئلتك" : "لسه مفيش ردود"}</p>}
        </>
      )}
      <style>{`.ak-top { background: #6323E6; } html.dark .ak-top { background: #4E18BF; } .ak-q { background: #FFFFFF; } html.dark .ak-q { background: #2A2A30; } .ak-wait { filter: grayscale(1); opacity: .75; } .ak-v .vo-box { background: #17112B !important; color: #FFFFFF !important; max-width: none; } .ak-v .vo-line { background: #4A4167 !important; } .ak-v .vo-fill, .ak-v .vo-go { background: #EACD2C !important; } .ak-v .vo-go { color: #17112B !important; }`}</style>
    </div>
  );
}
