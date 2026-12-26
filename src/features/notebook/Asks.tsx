/** أسئلة الدروس جوه النوتة: تذاكر النهارده، وكل سؤال وتحته رد المستر. السؤال العام ليه صفحة «أسئلتي» */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { PiCaretDownBold, PiCameraFill, PiPlayFill, PiQuestionBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { TeacherFace } from "@/components/ui/TeacherFace";
import { Guide } from "./Guide";
import { VoicePlay } from "./Voice";
import { hour, Ticket, when } from "@/features/asks/bits";
import { Shots } from "@/features/asks/Shots";
import { isKind, loadQuestions, markSeen, PER_DAY, useQuestions, type Question } from "./askStore";
import { clock } from "./store";

type View = "all" | "wait" | "done";
const EASE = [0.22, 0.8, 0.24, 1] as const;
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
              <Shots paths={q.answer_photos} className={q.answer ? "mt-2" : ""} />{q.answer_audio_path && <div className="ak-v flex"><VoicePlay path={q.answer_audio_path} sec={q.answer_audio_seconds} /></div>}
            </div>
          </div>
          <TeacherFace size={46} />
        </div>
      ) : <div className="mt-4 flex items-center justify-end gap-2.5"><span className="nb-m text-[15px] font-extrabold">وصل للمستر ومستني الرد</span><TeacherFace size={34} className="ak-wait" /></div>}
    </li>
  );
}

export default function Asks({ onGo }: { onGo: () => void }) {
  const { user } = useApp();
  const navigate = useNavigate();
  const list = useQuestions();
  const [view, setView] = useState<View>("all"), [how, setHow] = useState(false), [tried, setTried] = useState(false);
  useEffect(() => {
    if (!user?.studentId) return;
    let t = 0, on = true;
    loadQuestions(user.studentId, true).then(() => { if (on) { setTried(true); t = window.setTimeout(() => markSeen("lesson"), 2500); } });
    return () => { on = false; clearTimeout(t); };
  }, [user?.studentId]);
  const go = (q: Question) => { const to = `/courses/${q.course_id}?lesson=${q.lesson_id}&t=${q.at_second}`; onGo(); if (location.pathname === `/courses/${q.course_id}`) location.assign(to); else navigate(to); };
  const today = useMemo(() => (list || []).map((q) => +new Date(q.created_at)).filter((d) => Date.now() - d < 864e5).sort((a, b) => a - b), [list]);
  const left = Math.max(0, PER_DAY - today.length);
  const mine = (list || []).filter((q) => isKind(q, "lesson")), wait = mine.filter((q) => !q.answered_at).length, all = mine.length;
  const shown = mine.filter((q) => (view === "all" ? true : view === "wait" ? !q.answered_at : !!q.answered_at));
  const wrap = "h-full overflow-y-auto overscroll-contain px-5 pb-10 pt-5 lg:px-8";

  if (!list) return <div className={wrap}>{tried ? <div className="py-16 text-center"><p className="text-[18px] font-black">الأسئلة ماحمّلتش</p><button type="button" onClick={() => user?.studentId && loadQuestions(user.studentId, true)} className="mt-4 h-12 rounded-full bg-[#6323E6] px-8 text-[16px] font-black text-white">جرّب تاني</button></div> : <div className="space-y-3.5">{[150, 190, 150].map((h, i) => <div key={i} className="nb-card animate-pulse rounded-[28px]" style={{ height: h }} />)}</div>}</div>;
  return (
    <div className={wrap}>
      {/* تذاكر النهارده */}
      <section className="ak-top rounded-[30px] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="min-w-[200px] flex-1"><b className="block text-[clamp(21px,5.8vw,28px)] font-black leading-[1.5]">{left ? <>فاضلك {left === 1 ? "سؤال واحد" : left === 2 ? "سؤالين" : `${left} أسئلة`} النهارده</> : "خلّصت أسئلة النهارده"}</b><span className="block text-[14.5px] font-bold leading-[1.7]">{today.length ? `أول تذكرة بترجعلك ${new Date(today[0] + 864e5).getDate() === new Date().getDate() ? "النهارده" : "بكرة"} ${hour(today[0] + 864e5)}` : "كل سؤال بتذكرة، وبيرد عليك مستر زياد"}</span></div>
          <div className="grid w-full max-w-[330px] grid-cols-5 gap-2 sm:w-[330px]">{Array.from({ length: PER_DAY }, (_, i) => <Ticket key={i} n={i + 1} on={i < left} />)}</div>
        </div>
        <button type="button" onClick={() => { onGo(); navigate("/dashboard/questions"); }} className="mt-4 flex h-[50px] items-center gap-2.5 rounded-full bg-white px-6 text-[16px] font-black text-[#17112B]"><PiCameraFill size={20} className="text-[#6323E6]" /> سؤال من برّه الدروس</button>
      </section>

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
