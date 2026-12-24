/** النوتة في الرئيسية: غلاف صغير بيفتحها، وآخر نوتتين من الحصص بيرجّعوه لنفس الدقيقة */
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { PiPlayFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { clock, openBook, useBook } from "./store";
import { COVERS } from "./covers";
import { openNotebook } from "./open";

export function NotesPeek() {
  const { user } = useApp();
  const navigate = useNavigate();
  const { book } = useBook();
  useEffect(() => { if (user?.studentId) openBook(user.studentId); }, [user?.studentId]);
  const c = COVERS[book.cover] || COVERS[0];
  const last = [...book.notes].sort((a, b) => b.at - a.at).slice(0, 2);
  return (
    <section className="mt-9 px-4">
      <div className="hx-soft flex items-center gap-5 rounded-[28px] p-4 sm:p-5">
        <button type="button" onClick={() => openNotebook()} aria-label="افتح النوتة" className="np group relative block h-[122px] w-[94px] shrink-0" style={{ perspective: 420 }}>
          <span className="np-in absolute inset-x-0 bottom-0 top-[7px] rounded-[15px]" />
          <span className="np-cv absolute inset-x-0 bottom-0 top-[7px] flex origin-top items-center justify-center overflow-hidden rounded-[15px]" style={{ background: c.bg }}>
            {c.small ? <img src={c.small} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <svg aria-hidden viewBox="0 0 94 115" className="absolute inset-0 h-full w-full" fill="none" stroke={c.line} strokeWidth="5" strokeLinejoin="round"><path d="M20 8L44 22V50L20 64L-4 50V22ZM68 -6L92 8V36L68 50L44 36V8ZM68 50V82L92 96" /></svg>}
            <span className={`relative w-[74px] ${c.small ? "mb-2 self-end" : "mt-9"} rounded-[9px] text-center text-[14px] font-black leading-[2.1]`} style={{ background: c.label, color: c.on }}>{kashida("نوتتي", 2)}</span>
          </span>
          <span aria-hidden className="absolute inset-x-3 top-0 flex justify-between">{[0, 1, 2, 3, 4].map((i) => <i key={i} className="np-r block h-[14px] w-[4px] rounded-full" />)}</span>
        </button>
        <div className="min-w-0 flex-1">
          {last.length ? (
            <>
              <h2 className="hx-t text-[18px] font-black leading-[1.6]">آخر نوتاتك</h2>
              {last.map((n) => <button key={n.id} type="button" onClick={() => navigate(`/courses/${n.courseId}?lesson=${n.lessonId}&t=${Math.floor(n.t)}`)} className="mt-1.5 flex w-full items-center gap-2.5 text-right"><span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#6323E6] px-3 text-[13.5px] font-black tabular-nums text-white"><PiPlayFill size={11} /><bdi>{clock(n.t)}</bdi></span><span className="hx-t min-w-0 flex-1 truncate text-[15px] font-bold leading-[1.8]">{n.text || n.lesson}</span></button>)}
            </>
          ) : (
            <><h2 className="hx-t text-[19px] font-black leading-[1.6]">اكتب وارسم في نوتتك</h2><p className="hx-m text-[14.5px] font-bold leading-[1.8]">معادلات بإيدك، ونوتة على أي دقيقة في الدرس.</p></>
          )}
        </div>
      </div>
      <style>{`.np-in { background: #FFFFFF; box-shadow: inset 0 0 0 1.5px #DADADF; } html.dark .np-in { background: #33333A; box-shadow: none; } .np-r { background: #A1A1AA; } .np-cv { transition: transform .45s cubic-bezier(.45,0,.15,1); } @media (hover: hover) { .np:hover .np-cv { transform: rotateX(38deg); } } .np:active .np-cv { transform: rotateX(52deg); }`}</style>
    </section>
  );
}
