/** النوتة في الرئيسية: الغلاف طالع من اللوح وبيفتحها، وآخر نوت الحصص على ورق بيرجّعك لنفس الدقيقة */
import { useEffect, useId } from "react";
import { useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiChatCircleTextFill, PiPlayFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { BarPattern } from "@/components/layout/BarArt";
import { clock, openBook, useBook } from "./store";
import { COVERS } from "./covers";
import { openNotebook } from "./open";
import { unseen, useQuestions } from "./askStore";

export function NotesPeek() {
  const { user } = useApp();
  const navigate = useNavigate();
  const { book } = useBook();
  const id = useId(), fresh = unseen(useQuestions());
  useEffect(() => { if (user?.studentId) openBook(user.studentId); }, [user?.studentId]);
  const c = COVERS[book.cover] || COVERS[0];
  const last = [...book.notes].sort((a, b) => b.at - a.at).slice(0, 2);
  return (
    <section className="mt-9 px-4">
      <div className="np-w relative mt-7 rounded-[32px] text-white md:rounded-[40px]">
        <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[inherit]"><svg className="h-full w-full"><defs><BarPattern id={id} /></defs><rect width="100%" height="100%" fill={`url(#${id})`} opacity=".5" /></svg></span>
        <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 px-5 pb-5 md:gap-x-9 md:px-9 md:pb-7 lg:gap-x-12 lg:px-12">
          {/* النوتة نفسها */}
          <button type="button" onClick={() => openNotebook()} aria-label="افتح النوتة" className="np relative -mt-7 block h-[142px] w-[110px] shrink-0 md:row-span-2 md:h-[238px] md:w-[184px] lg:h-[262px] lg:w-[202px]">
            <span className="np-in np-3 absolute inset-0 rounded-[16px] md:rounded-[22px]" /><span className="np-in np-2 absolute inset-0 rounded-[16px] md:rounded-[22px]" />
            <span className="np-cv absolute inset-0 flex items-center justify-center overflow-hidden rounded-[16px] md:rounded-[22px]" style={{ background: c.bg }}>
              {c.small ? <img src={c.small} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <svg aria-hidden viewBox="0 0 94 121" className="absolute inset-0 h-full w-full" fill="none" stroke={c.line} strokeWidth="4" strokeLinejoin="round"><path d="M20 8L44 22V50L20 64L-4 50V22ZM68 -6L92 8V36L68 50L44 36V8ZM68 50V82L92 96" /></svg>}
              {!c.small && <span className="relative text-[25px] font-black leading-[1.6] md:text-[42px]" style={{ color: c.ink }}>{kashida("نوتتي", 2)}</span>}
            </span>
            <span aria-hidden className="np-rs absolute inset-x-[11%] -top-[8px] flex justify-between md:-top-[11px]">{[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} className="np-r block h-[18px] w-[5px] rounded-full md:h-[25px] md:w-[7px]" />)}</span>
          </button>
          <div className="min-w-0 pt-4 md:flex md:items-center md:justify-between md:gap-5 md:self-end md:pt-7">
            <h2 className="text-[30px] font-black leading-[1.45] md:text-[clamp(38px,4vw,54px)]">{last.length ? <>آخر {kashida("نوتاتك", 1)}</> : <>نوتتك {kashida("معاك", 1)}</>}</h2>
            <button type="button" onClick={() => openNotebook()} className="np-b mt-1.5 inline-flex h-[46px] items-center gap-2.5 rounded-full bg-[#EACD2C] px-5 text-[16px] font-black text-[#17112B] md:mt-0 md:h-[56px] md:shrink-0 md:px-7 md:text-[18px]">افتح النوتة <PiArrowLeftBold size={16} /></button>
          </div>
          <div className="min-w-0 max-md:col-span-2 max-md:mt-5 md:mt-3 md:self-start">
            {last.length ? (
              <div className="np-pp overflow-hidden rounded-[22px] text-[#17112B] md:rounded-[26px]">
                {last.map((n) => (
                  <button key={n.id} type="button" onClick={() => navigate(`/courses/${n.courseId}?lesson=${n.lessonId}&t=${Math.floor(n.t)}`)} className="np-l flex w-full items-center gap-3 px-4 py-3 text-right md:gap-4 md:px-5 md:py-3.5">
                    <span className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#6323E6] px-3 text-[14px] font-black tabular-nums text-white md:h-10 md:px-3.5 md:text-[15.5px]"><PiPlayFill size={12} /><bdi>{clock(n.t)}</bdi></span>
                    <span className="min-w-0 flex-1 truncate text-[16px] font-extrabold leading-[1.8] md:text-[18.5px]">{n.text || n.lesson}</span>
                  </button>
                ))}
              </div>
            ) : <p className="text-[16.5px] font-bold leading-[1.85] md:text-[20px]">اكتب معادلاتك بإيدك، وسجّل نوتة على أي دقيقة في الدرس وارجع لها بدوسة.</p>}
            {fresh > 0 && <button type="button" onClick={() => navigate("/dashboard/questions")} className="mt-3 flex min-h-[44px] items-center gap-2.5 text-[16px] font-black text-[#EACD2C] md:text-[17.5px]"><PiChatCircleTextFill size={23} />{fresh === 1 ? "المستر رد على سؤالك" : `المستر رد على ${fresh} من أسئلتك`} <PiArrowLeftBold size={14} /></button>}
          </div>
        </div>
      </div>
      <style>{`
        .np-w { background: #6323E6; } html.dark .np-w { background: #4814B0; } .np-w button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .np-w button:focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; }
        .np-in { background: #FFFFFF; box-shadow: inset 0 0 0 1px #D5D5DB; } .np-2 { transform: rotate(-2.500deg) translate(-3px, 2px); } .np-3 { transform: rotate(-5deg) translate(-6px, 4px); background: #EFEFF1; }
        .np-r { background: linear-gradient(90deg, #9A9AA2, #F4F4F6 45%, #85858D); } .np-pp { background: #FFFFFF; } .np-l + .np-l { border-top: 1.5px solid #E4E4E8; } .np-l { transition: background-color .2s; }
        .np, .np-cv, .np-in, .np-b { transition: transform .5s cubic-bezier(.34,1.4,.64,1); } .np-b:active, .np:active { transform: scale(.96); }
        @media (hover: hover) { .np:hover { transform: translateY(-8px); } .np:hover .np-cv { transform: rotate(2deg); } .np:hover .np-2 { transform: rotate(-5deg) translate(-7px, 3px); } .np:hover .np-3 { transform: rotate(-10deg) translate(-14px, 6px); } .np-l:hover { background: #F3F3F5; } .np-b:hover { transform: scale(1.04); } }
      `}</style>
    </section>
  );
}
