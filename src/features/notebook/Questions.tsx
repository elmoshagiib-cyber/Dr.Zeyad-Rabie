/** أسئلتي: كل سؤال اتبعت للمستر والرد عليه */
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { PiChalkboardTeacherFill, PiHourglassMediumBold, PiPlayFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { Guide } from "./Guide";
import { VoicePlay } from "./Voice";
import { leftToday, loadQuestions, markSeen, useQuestions, type Question } from "./questions";
import { clock } from "./store";

const when = (s: string) => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(s).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? "النهارده" : d === 1 ? "امبارح" : new Date(s).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }); };
export default function Questions({ onGo }: { onGo: () => void }) {
  const { user } = useApp();
  const navigate = useNavigate();
  const list = useQuestions();
  useEffect(() => { if (user?.studentId) loadQuestions(user.studentId, true).then(() => setTimeout(markSeen, 1500)); }, [user?.studentId]);
  const go = (q: Question) => { const to = `/courses/${q.course_id}?lesson=${q.lesson_id}&t=${q.at_second}`; onGo(); if (location.pathname === `/courses/${q.course_id}`) location.assign(to); else navigate(to); };
  if (!list) return null;
  const left = leftToday(list);
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-5 pb-10 pt-5 lg:px-8">
      {!list.length ? <Guide first onGo={onGo} only="ask" /> : (
        <>
          <p className="nb-m text-[15px] font-bold leading-[1.7]">{left ? `فاضلك ${left === 1 ? "سؤال واحد" : left === 2 ? "سؤالين" : `${left} أسئلة`} النهارده` : "خلّصت أسئلة النهارده، بكرة ليك 5 جداد"}</p>
          <ul className="mt-4 grid items-start gap-3.5 xl:grid-cols-2">
            {list.map((q) => (
              <li key={q.id} className="nb-card rounded-[26px] p-4 sm:p-5">
                <div className="flex items-center gap-2.5"><button type="button" onClick={() => go(q)} aria-label={`افتح الدرس عند ${clock(q.at_second)}`} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#6323E6] px-3.5 text-[14.5px] font-black tabular-nums text-white"><PiPlayFill size={13} /><bdi>{clock(q.at_second)}</bdi></button><span className="min-w-0 flex-1 truncate text-[14.5px] font-bold">{q.lesson_title}</span><span className="nb-m shrink-0 text-[13.5px] font-bold">{when(q.created_at)}</span></div>
                {q.body && <p dir="auto" className="mt-3 whitespace-pre-wrap text-[17px] font-extrabold leading-[1.8]">{q.body}</p>}
                {q.audio_path && <div className="mt-3 flex"><VoicePlay path={q.audio_path} sec={q.audio_seconds} /></div>}
                {!q.body && !q.audio_path && <p className="nb-m mt-3 text-[15px] font-bold">سؤال صوتي، التسجيل اتمسح بعد الرد</p>}
                {q.answered_at ? (
                  <div className="nb-ans mt-4 rounded-[20px] p-4">
                    <b className="flex items-center gap-2 text-[14.5px] font-black"><PiChalkboardTeacherFill size={21} /> مستر زياد{!q.seen_at && <span className="rounded-full bg-[#6323E6] px-2.5 text-[12.5px] leading-[1.9] text-white">جديد</span>}</b>
                    {q.answer && <p dir="auto" className="mt-1.5 whitespace-pre-wrap text-[16.5px] font-bold leading-[1.85]">{q.answer}</p>}
                    {q.answer_audio_path && <div className="mt-2.5 flex"><VoicePlay path={q.answer_audio_path} sec={q.answer_audio_seconds} /></div>}
                  </div>
                ) : <p className="nb-m mt-3 flex items-center gap-2 text-[14.5px] font-extrabold"><PiHourglassMediumBold size={18} /> وصل للمستر ومستني الرد</p>}
              </li>
            ))}
          </ul>
        </>
      )}
      <style>{`.nb-ans { background: #EACD2C; color: #17112B; }`}</style>
    </div>
  );
}
