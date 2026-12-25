/** نوت الحصص: كل درس بشريط الفيديو بتاعه والنوت في أماكنها عليه. الدوسة على الوقت بترجّعه للّحظة نفسها */
import { TeacherFace } from "@/components/ui/TeacherFace";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiMagnifyingGlassBold, PiPaperPlaneTiltFill, PiPencilSimpleBold, PiPlayFill, PiTrashBold } from "react-icons/pi";
import toast from "react-hot-toast";
import { kashida } from "@/components/ui/KTitle";
import { useApp } from "@/context/AppContext";
import { Guide } from "./Guide";
import { ask, useQuestions } from "./askStore";
import { clock, editNote, removeNote, TAGS, useBook, type LessonNote, type Tag } from "./store";

export const jump = (n: LessonNote) => `/courses/${n.courseId}?lesson=${n.lessonId}&t=${Math.floor(n.t)}`;
const dot = (t: Tag | null) => (t === "ask" ? "#8B5CF6" : t === "exam" ? "#EACD2C" : "#FFFFFF");
export const TagChip = ({ tag }: { tag: Tag | null }) => (tag ? <span className={`rounded-full px-3 text-[13px] font-black leading-[1.95] ${tag === "again" ? "bg-[#17112B] text-white dark:bg-[#F5F5F7] dark:text-[#17112B]" : ""}`} style={tag === "again" ? undefined : { background: TAGS[tag].bg, color: TAGS[tag].fg }}>{TAGS[tag].t}</span> : null);

/** slot: العمود اللي على اليمين في الشاشات العريضة، بيتحط فيه البحث والتصنيف */
export default function LessonNotes({ onGo, onAsks, slot, page = false }: { onGo: () => void; onAsks: () => void; slot?: HTMLElement | null; page?: boolean }) {
  const { user } = useApp();
  const { book } = useBook();
  const asks = useQuestions();
  const navigate = useNavigate();
  const side = slot !== undefined;
  const [f, setF] = useState<Tag | "all">("all");
  const [q, setQ] = useState("");
  const [ed, setEd] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState("");
  const open = (n: LessonNote, to: string) => { onGo(); if (location.pathname === `/courses/${n.courseId}`) location.assign(to); else navigate(to); };
  const go = (n: LessonNote) => open(n, jump(n));
  const send = async (n: LessonNote) => {
    if (!user?.studentId || !n.text.trim()) return;
    setBusy(n.id);
    const r = await ask({ studentId: user.studentId, authId: user.id, courseId: n.courseId, course: n.course, lessonId: n.lessonId, lesson: n.lesson, t: n.t, text: n.text, voice: null });
    setBusy("");
    if (r.q) { editNote(n.id, { q: r.q.id, tag: "ask" }); toast.success("السؤال وصل للمستر"); } else toast.error(r.error!);
  };
  const list = useMemo(() => book.notes.filter((n) => (f === "all" || n.tag === f) && (!q.trim() || `${n.text} ${n.lesson} ${n.course}`.includes(q.trim()))), [book.notes, f, q]);
  const lessons = useMemo(() => {
    const m = new Map<string, LessonNote[]>();
    [...list].sort((a, b) => b.at - a.at).forEach((n) => m.set(n.lessonId, [...(m.get(n.lessonId) || []), n]));
    return [...m.values()];
  }, [list]);

  if (!book.notes.length) return <div className={page ? "" : "h-full overflow-y-auto overscroll-contain px-5 pb-10 pt-5 lg:px-8 lg:pt-8"}><Guide first onGo={onGo} /></div>;
  const filters = ([["all", "الكل"], ["exam", TAGS.exam.t], ["again", TAGS.again.t], ["ask", TAGS.ask.t]] as [Tag | "all", string][]).map(([k, t]) => [k, t, k === "all" ? book.notes.length : book.notes.filter((n) => n.tag === k).length] as const).filter(([k, , c]) => c || k === "all" || k === f);
  const tools = (
    <>
      <label className="nb-in flex h-[50px] items-center gap-2.5 rounded-[17px] px-4"><PiMagnifyingGlassBold size={18} className="nb-m shrink-0" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر في نوتاتك" className="h-full min-w-0 flex-1 bg-transparent text-[16px] font-bold outline-none" /></label>
      <div className={side ? "mt-3 space-y-1.5" : "no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5"}>
        {filters.map(([k, t, c]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={side ? `flex h-[50px] w-full items-center gap-3 rounded-[17px] px-4 text-[16px] font-black ${f === k ? "nb-on" : "nb-row2"}` : `h-10 shrink-0 rounded-full px-4 text-[14.5px] font-black ${f === k ? "nb-on" : "nb-key"}`}>{side && k !== "all" && <i className="block h-3 w-3 rounded-full" style={{ background: k === "again" ? "currentColor" : dot(k) }} />}{t} <bdi className={`tabular-nums ${side ? "mr-auto" : ""}`}>{c}</bdi></button>)}
      </div>
    </>
  );
  return (
    <div className={page ? "" : "h-full overflow-y-auto overscroll-contain px-5 pb-10 pt-4 lg:px-8 lg:pt-6"}>
      {side ? slot && createPortal(tools, slot) : page ? <div className="lg:flex lg:items-center lg:gap-4 lg:[&>div]:mt-0 lg:[&>div]:mx-0 lg:[&>div]:px-0 lg:[&>label]:flex-1">{tools}</div> : tools}
      {!lessons.length && <p className="nb-m py-14 text-center text-[16px] font-bold">مفيش نوت هنا</p>}
      {lessons.map((ns, g) => {
        const s = [...ns].sort((a, b) => a.t - b.t), dur = Math.max(...s.map((n) => n.dur || 0), s[s.length - 1].t * 1.15, 60), top = s[0];
        return (
          <section key={top.lessonId} className={g ? "mt-7" : side ? "" : "mt-5"}>
            {/* شريط الدرس: زي شريط المشغّل، من الشمال لليمين */}
            <div className="nb-strip rounded-[28px] p-5 text-white sm:p-6">
              <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1"><b className="block truncate text-[clamp(18px,4.9vw,23px)] font-black leading-[1.6]">{kashida(top.lesson, 1)}</b><span className="block truncate text-[14.5px] font-bold leading-[1.6] text-[#C9C3DB]">{top.course}</span></div>
                <button type="button" onClick={() => open(top, `/courses/${top.courseId}?lesson=${top.lessonId}`)} className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#EACD2C] px-4 text-[14.5px] font-black text-[#17112B]">الدرس <PiArrowLeftBold size={15} /></button>
              </div>
              <div dir="ltr" className="mt-5 flex items-center gap-3 text-[13px] font-extrabold tabular-nums text-[#C9C3DB]"><span>00:00</span>
                <div className="relative h-10 flex-1"><i className="absolute inset-x-0 top-[17px] block h-[6px] rounded-full bg-[#443A63]" />
                  {s.map((n) => <button key={n.id} type="button" onClick={() => go(n)} title={n.text || clock(n.t)} aria-label={`افتح الدرس عند ${clock(n.t)}`} className="nb-mk absolute top-0 flex h-10 w-10 -translate-x-1/2 items-center justify-center" style={{ left: `${Math.min(100, (n.t / dur) * 100)}%` }}><i className="block h-[20px] w-[20px] rounded-full" style={{ background: dot(n.tag) }} /></button>)}
                </div><span>{clock(dur)}</span></div>
            </div>
            <ul className="mt-3 grid items-start gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {s.map((n) => {
                const a = n.q ? asks?.find((x) => x.id === n.q) : undefined;
                return (
                  <li key={n.id} className="nb-card rounded-[24px] p-4 sm:p-5">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => go(n)} className="flex h-9 items-center gap-1.5 rounded-full bg-[#6323E6] px-3.5 text-[14.5px] font-black tabular-nums text-white"><PiPlayFill size={13} /><bdi>{clock(n.t)}</bdi></button><TagChip tag={n.tag} />
                      <span className="nb-m mr-auto flex">{!n.q && <button type="button" aria-label="عدّل" onClick={() => setEd({ id: n.id, text: n.text })} className="flex h-9 w-9 items-center justify-center"><PiPencilSimpleBold size={18} /></button>}<button type="button" aria-label="امسح" onClick={() => removeNote(n.id)} className="flex h-9 w-9 items-center justify-center"><PiTrashBold size={18} /></button></span>
                    </div>
                    {ed?.id === n.id ? (
                      <form onSubmit={(e) => { e.preventDefault(); editNote(n.id, { text: ed.text.trim() }); setEd(null); }} className="mt-3"><textarea autoFocus rows={3} maxLength={600} value={ed.text} onChange={(e) => setEd({ ...ed, text: e.target.value })} className="nb-ed block w-full resize-none rounded-[17px] p-3.5 text-[16px] font-bold leading-[1.75] outline-none" /><button className="mt-2 h-11 rounded-full bg-[#EACD2C] px-7 text-[15px] font-black text-[#17112B]">احفظ</button></form>
                    ) : n.text ? <p dir="auto" className="mt-3 whitespace-pre-wrap text-[16.5px] font-bold leading-[1.8]">{n.text}</p>
                      : !n.q && <button type="button" onClick={() => setEd({ id: n.id, text: "" })} className="nb-m mt-2 text-[15px] font-bold">{n.tag === "ask" ? "اكتب إيه اللي مش واضح" : "زوّد كلمة تفكّرك"}</button>}
                    {n.q ? <button type="button" onClick={onAsks} className="nb-h mt-3 flex items-center gap-2 text-[15px] font-black"><TeacherFace size={28} /> {a?.answered_at ? "المستر رد، شوف الرد" : "وصل للمستر"}</button>
                      : n.tag === "ask" && n.text && ed?.id !== n.id && <button type="button" disabled={!!busy} onClick={() => send(n)} className="nb-h mt-3 flex items-center gap-2 text-[15px] font-black disabled:opacity-50"><PiPaperPlaneTiltFill size={19} /> {busy === n.id ? "بيتبعت" : "ابعته للمستر"}</button>}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {book.notes.length < 6 && !q && f === "all" && <Guide first={false} onGo={onGo} />}
      <style>{`.nb-strip { background: #17112B; } html.dark .nb-strip { background: #1B1530; } .nb-mk i { box-shadow: 0 0 0 4px #17112B; transition: transform .2s; } html.dark .nb-mk i { box-shadow: 0 0 0 4px #1B1530; } .nb-mk:hover i { transform: scale(1.25); } .nb-ed { background: #FFFFFF; } html.dark .nb-ed { background: #26262B; } .nb-row2 { background: transparent; } @media (hover: hover) { .nb-row2:hover { background: #F2F2F3; } html.dark .nb-row2:hover { background: #1F1F24; } } .nb-sep { border-top: 1.5px solid #E4E4E8; } html.dark .nb-sep { border-top-color: #26262B; }`}</style>
    </div>
  );
}
