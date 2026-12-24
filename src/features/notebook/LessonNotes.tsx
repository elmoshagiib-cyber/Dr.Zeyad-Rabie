/** نوت الحصص: متجمعة بالكورس والدرس، وفوقها خط الفيديو والنوت في أماكنها. الدوسة على الوقت بترجّعه للّحظة نفسها */
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PiMagnifyingGlassBold, PiPencilSimpleBold, PiPlayFill, PiTrashBold, PiWhatsappLogoFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { askLink, clock, editNote, removeNote, TAGS, useBook, type LessonNote, type Tag } from "./store";

export const jump = (n: LessonNote) => `/courses/${n.courseId}?lesson=${n.lessonId}&t=${Math.floor(n.t)}`;
export const TagChip = ({ tag }: { tag: Tag | null }) => (tag ? <span className={`rounded-full px-3 text-[13px] font-black leading-[1.95] ${tag === "again" ? "bg-[#17112B] text-white dark:bg-[#F5F5F7] dark:text-[#17112B]" : ""}`} style={tag === "again" ? undefined : { background: TAGS[tag].bg, color: TAGS[tag].fg }}>{TAGS[tag].t}</span> : null);

export default function LessonNotes({ onGo }: { onGo: () => void }) {
  const { book } = useBook();
  const navigate = useNavigate();
  const [f, setF] = useState<Tag | "all">("all");
  const [q, setQ] = useState("");
  const [ed, setEd] = useState<{ id: string; text: string } | null>(null);
  const go = (n: LessonNote) => { onGo(); if (location.pathname === `/courses/${n.courseId}`) location.assign(jump(n)); else navigate(jump(n)); };
  const list = book.notes.filter((n) => (f === "all" || n.tag === f) && (!q.trim() || `${n.text} ${n.lesson} ${n.course}`.includes(q.trim())));
  const groups = useMemo(() => {
    const m = new Map<string, { course: string; lessons: Map<string, LessonNote[]> }>();
    [...list].sort((a, b) => b.at - a.at).forEach((n) => { const c = m.get(n.courseId) || { course: n.course, lessons: new Map() }; c.lessons.set(n.lessonId, [...(c.lessons.get(n.lessonId) || []), n]); m.set(n.courseId, c); });
    return [...m.values()];
  }, [list]);

  if (!book.notes.length) return (
    <div className="flex h-full flex-col items-center justify-center overflow-y-auto px-7 text-center">
      {/* خط الفيديو والنوت عليه: نفس اللي هيشوفه بعد أول نوتة */}
      <svg aria-hidden viewBox="0 0 300 150" className="w-[min(300px,82%)]" fill="none"><rect x="20" y="6" width="260" height="138" rx="24" fill="#17112B" /><path d="M128 48L172 72L128 96Z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="8" strokeLinejoin="round" /><path d="M44 124H256" stroke="#4A4459" strokeWidth="6" strokeLinecap="round" /><path d="M44 124H140" stroke="#6323E6" strokeWidth="6" strokeLinecap="round" /><circle cx="88" cy="124" r="8" fill="#EACD2C" /><circle cx="140" cy="124" r="8" fill="#EACD2C" /><g transform="rotate(8 248 40)"><rect x="216" y="14" width="66" height="62" rx="14" fill="#EACD2C" /><path d="M230 34H268M230 48H268M242 62H268" stroke="#17112B" strokeWidth="5" strokeLinecap="round" /></g></svg>
      <h3 className="mt-6 text-[23px] font-black leading-[1.5]">نوتة على كل {kashida("لحظة مهمة", 2)}</h3>
      <p className="nb-m mt-1 max-w-[360px] text-[15.5px] font-bold leading-[1.85]">وانت بتتفرج على الدرس دوس على القلم الأصفر. الفيديو هيقف، تكتب نوتتك، وترجعلها هنا بالدقيقة.</p>
    </div>
  );
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-5 pb-8 pt-4">
      <label className="nb-in flex h-12 items-center gap-2.5 rounded-[16px] px-4"><PiMagnifyingGlassBold size={18} className="nb-m shrink-0" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر في نوتاتك" className="h-full min-w-0 flex-1 bg-transparent text-[16px] font-bold outline-none" /></label>
      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
        {([["all", "الكل"], ["exam", TAGS.exam.t], ["again", TAGS.again.t], ["ask", TAGS.ask.t]] as [Tag | "all", string][]).map(([k, t]) => { const c = k === "all" ? book.notes.length : book.notes.filter((n) => n.tag === k).length; return <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={`h-10 shrink-0 rounded-full px-4 text-[14.5px] font-black ${f === k ? "nb-on" : "nb-key"}`}>{t} <bdi className="tabular-nums">{c}</bdi></button>; })}
      </div>
      {!groups.length && <p className="nb-m py-14 text-center text-[16px] font-bold">مفيش نوت هنا</p>}
      {groups.map((g) => (
        <section key={g.course} className="mt-7">
          <h3 className="nb-h text-[21px] font-black leading-[1.5]">{kashida(g.course, 2)}</h3>
          {[...g.lessons.values()].map((ns) => {
            const s = [...ns].sort((a, b) => a.t - b.t), dur = Math.max(...s.map((n) => n.dur || 0), s[s.length - 1].t * 1.15, 60);
            return (
              <div key={s[0].lessonId} className="mt-4">
                <b className="block text-[16.5px] font-black leading-[1.6]">{s[0].lesson}</b>
                {/* خط الفيديو من الشمال لليمين زي المشغّل */}
                <div dir="ltr" className="relative mx-2 mt-4 h-9">
                  <i className="nb-track absolute inset-x-0 top-[15px] block h-[6px] rounded-full" />
                  {s.map((n) => <button key={n.id} type="button" onClick={() => go(n)} aria-label={`افتح الدرس عند ${clock(n.t)}`} className="absolute top-0 flex h-9 w-9 -translate-x-1/2 items-center justify-center" style={{ left: `${Math.min(100, (n.t / dur) * 100)}%` }}><i className="nb-dot block h-[18px] w-[18px] rounded-full" style={{ background: n.tag ? (n.tag === "again" ? "var(--ink)" : TAGS[n.tag].bg) : "#A1A1AA" }} /></button>)}
                </div>
                <ul className="mt-2 space-y-2.5">
                  {s.map((n) => (
                    <li key={n.id} className="nb-card rounded-[22px] p-4">
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => go(n)} className="flex h-9 items-center gap-1.5 rounded-full bg-[#6323E6] px-3.5 text-[14.5px] font-black tabular-nums text-white"><PiPlayFill size={13} /><bdi>{clock(n.t)}</bdi></button><TagChip tag={n.tag} />
                        <span className="nb-m mr-auto flex"><button type="button" aria-label="عدّل" onClick={() => setEd({ id: n.id, text: n.text })} className="flex h-9 w-9 items-center justify-center"><PiPencilSimpleBold size={18} /></button><button type="button" aria-label="امسح" onClick={() => removeNote(n.id)} className="flex h-9 w-9 items-center justify-center"><PiTrashBold size={18} /></button></span>
                      </div>
                      {ed?.id === n.id ? (
                        <form onSubmit={(e) => { e.preventDefault(); editNote(n.id, { text: ed.text.trim() }); setEd(null); }} className="mt-2.5"><textarea autoFocus rows={3} value={ed.text} onChange={(e) => setEd({ ...ed, text: e.target.value })} className="nb-in block w-full resize-none rounded-[16px] p-3.5 text-[16px] font-bold leading-[1.75] outline-none" /><button className="mt-2 h-10 rounded-[13px] bg-[#EACD2C] px-6 text-[14.5px] font-black text-[#17112B]">احفظ</button></form>
                      ) : n.text && <p className="mt-2.5 whitespace-pre-wrap text-[16px] font-bold leading-[1.8]">{n.text}</p>}
                      {n.tag === "ask" && n.text && ed?.id !== n.id && <a href={askLink(n)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 text-[14.5px] font-black text-[#15803D] dark:text-[#4ADE80]"><PiWhatsappLogoFill size={20} /> ابعت السؤال على واتساب</a>}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
