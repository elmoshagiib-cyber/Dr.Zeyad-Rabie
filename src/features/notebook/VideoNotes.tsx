/**
 * نوتة على الدقيقة جوه مشغّل الفيديو: دوسة على القلم بتوقف الفيديو، يكتب أو يختار علامة، ويكمّل من نفس اللحظة.
 * والنوت بتبان نقط على شريط الوقت، وقايمة بيرجع بيها لأي لحظة.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PiCheckBold, PiNotePencilFill, PiNotebookFill, PiPaperPlaneTiltFill, PiPencilSimpleFill, PiPlayFill, PiTrashBold, PiXBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import toast from "react-hot-toast";
import { ask, leftToday, loadQuestions, useQuestions, type Voice } from "./questions";
import { Recorder } from "./Voice";
import { addNote, clock, openBook, removeNote, TAGS, useBook, type LessonNote, type Tag } from "./store";

type P = { video: RefObject<HTMLVideoElement | null>; courseId: string; course: string; lessonId: string; lesson: string };
const EASE = [0.22, 0.8, 0.24, 1] as const;

export const useLessonNotes = (lessonId: string) => useBook().book.notes.filter((n) => n.lessonId === lessonId).sort((a, b) => a.t - b.t);
/** نقط النوت على شريط الوقت */
export function NoteMarks({ lessonId, duration, onSeek }: { lessonId: string; duration: number; onSeek: (t: number) => void }) {
  const notes = useLessonNotes(lessonId);
  if (!duration) return null;
  return <>{notes.map((n) => <button key={n.id} type="button" aria-label={`نوتة عند ${clock(n.t)}`} title={n.text || (n.tag ? TAGS[n.tag].t : "")} onClick={(e) => { e.stopPropagation(); onSeek(n.t); }} className="absolute top-1/2 z-[9] flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: `${Math.min(100, (n.t / duration) * 100)}%` }}><i className="block h-[11px] w-[11px] rounded-full bg-[#EACD2C]" /></button>)}</>;
}

export function VideoNotes({ video, courseId, course, lessonId, lesson }: P) {
  const { user } = useApp();
  const notes = useLessonNotes(lessonId);
  const [at, setAt] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [tag, setTag] = useState<Tag | null>(null);
  const [kind, setKind] = useState<"note" | "ask">("note");
  const [voice, setVoice] = useState<Voice | null>(null);
  const [busy, setBusy] = useState(false);
  const left = leftToday(useQuestions());
  const [list, setList] = useState(false);
  const [done, setDone] = useState<LessonNote | null>(null);
  const played = useRef(false), timer = useRef(0), input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (user?.studentId) { openBook(user.studentId); loadQuestions(user.studentId); } }, [user?.studentId]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = () => { const v = video.current; if (!v) return; played.current = !v.paused; v.pause(); setAt(v.currentTime); setText(""); setTag(null); setKind("note"); setVoice(null); setList(false); setDone(null); setTimeout(() => input.current?.focus(), 60); };
  const resume = () => { setAt(null); if (played.current) video.current?.play().catch(() => {}); };
  const keep = (extra: Partial<LessonNote>) => {
    const n = addNote({ courseId, course, lessonId, lesson, t: at!, dur: video.current?.duration || 0, text: text.trim(), tag, ...extra });
    setDone(n); clearTimeout(timer.current); timer.current = window.setTimeout(() => setDone(null), 6500); resume();
  };
  const save = async () => {
    if (at === null || busy) return;
    if (kind === "note") { if (text.trim() || tag) keep({}); return; }
    if ((!text.trim() && !voice) || !user?.studentId) return;
    setBusy(true);
    const r = await ask({ studentId: user.studentId, authId: user.id, courseId, course, lessonId, lesson, t: at, text, voice });
    setBusy(false);
    if (r.q) keep({ tag: "ask", q: r.q.id, text: text.trim() || "سؤال صوتي" }); else toast.error(r.error!);
  };
  // حرف N بيفتح النوتة، وEsc بيقفلها من غير ما يقفل الفيديو
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (at !== null || list)) { e.stopImmediatePropagation(); e.preventDefault(); if (at !== null) resume(); else setList(false); return; }
      if ((e.target as HTMLElement).closest?.("input, textarea")) return;
      if (at === null && (e.key === "n" || e.key === "N" || e.key === "ى")) { e.preventDefault(); start(); }
    };
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  });
  const seek = (t: number) => { const v = video.current; if (!v) return; v.currentTime = t; v.play().catch(() => {}); setList(false); };

  return (
    <div dir="rtl" className="vn contents" onClick={(e) => e.stopPropagation()}>
      {at === null && <button type="button" onClick={start} aria-label="اكتب نوتة عند اللحظة دي" title="اكتب نوتة (N)" className="absolute bottom-[92px] right-4 z-[25] flex h-[56px] w-[56px] items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B] transition-transform hover:scale-105 active:scale-95 sm:bottom-[112px] sm:right-8 sm:h-[62px] sm:w-[62px]"><PiPencilSimpleFill size={27} /></button>}
      {at === null && notes.length > 0 && <button type="button" onClick={() => setList((x) => !x)} aria-expanded={list} className="absolute left-[72px] top-4 z-[25] flex h-11 items-center gap-2 rounded-full bg-[#17112B] px-4 text-[15px] font-black text-white"><PiNotebookFill size={19} className="text-[#EACD2C]" /> نوتاتك <bdi className="tabular-nums">{notes.length}</bdi></button>}

      <AnimatePresence>
        {at !== null && (
          <motion.div key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={resume} className="absolute inset-0 z-[40] flex items-start justify-center overflow-y-auto bg-black/60 px-4 pb-4 pt-[13vh] sm:pt-[24vh]">
            <motion.form initial={{ y: 28 }} animate={{ y: 0 }} exit={{ y: 18 }} transition={{ duration: 0.32, ease: EASE }} onSubmit={(e) => { e.preventDefault(); save(); }} onClick={(e) => e.stopPropagation()} className="vn-box w-full max-w-[600px] rounded-[30px] p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[#6323E6] px-4 text-[17px] font-black leading-[2.1] tabular-nums text-white"><bdi>{clock(at)}</bdi></span>
                <span role="tablist" className="vn-k flex rounded-full p-1">{([["note", "نوتة"], ["ask", "سؤال"]] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={kind === k} type="button" onClick={() => { setKind(k); setTag(null); input.current?.focus(); }} className={`h-9 rounded-full px-5 text-[15px] font-black ${kind === k ? "bg-[#EACD2C] text-[#17112B]" : ""}`}>{t}</button>)}</span>
                <button type="button" onClick={resume} aria-label="إلغاء" className="vn-k mr-auto flex h-10 w-10 items-center justify-center rounded-full"><PiXBold size={17} /></button>
              </div>
              <textarea ref={input} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); save(); } }} rows={2} maxLength={600} placeholder={kind === "ask" ? "إيه اللي مش واضح؟" : "اكتب نوتتك"} className="mt-3 block w-full resize-none bg-transparent px-1 text-[20px] font-extrabold leading-[1.75] outline-none" />
              <div className="mt-2 flex items-end gap-3">
                <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                  {kind === "ask" ? <div className="w-full"><Recorder value={voice} onChange={setVoice} /><p className="mt-2 px-1 text-[13.5px] font-bold leading-[1.7] text-[#C9C3DB]">{left ? `بيوصل للمستر. فاضلك ${left} النهارده` : "خلّصت أسئلة النهارده"}</p></div>
                    : (["again", "exam"] as Tag[]).map((k) => { const on = tag === k; return <button key={k} type="button" aria-pressed={on} onClick={() => { setTag(on ? null : k); input.current?.focus(); }} className={`h-10 rounded-full px-4 text-[14.5px] font-black ${on ? "bg-[#EACD2C] text-[#17112B]" : "vn-k"}`}>{TAGS[k].t}</button>; })}
                </div>
                <button aria-label={kind === "ask" ? "ابعت السؤال" : "سجّل النوتة"} disabled={busy || (kind === "ask" ? !left || (!text.trim() && !voice) : !text.trim() && !tag)} className={`flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full active:scale-95 disabled:opacity-40 ${kind === "ask" ? "bg-[#6323E6] text-white" : "bg-[#EACD2C] text-[#17112B]"} ${busy ? "animate-pulse" : ""}`}>{kind === "ask" ? <PiPaperPlaneTiltFill size={24} /> : <PiCheckBold size={25} />}</button>
              </div>
            </motion.form>
          </motion.div>
        )}
        {done && at === null && (
          <motion.div key="t" role="status" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3, ease: EASE }} className="absolute inset-x-0 top-[72px] z-[26] flex justify-center px-4 sm:top-[84px]">
            <div className="flex items-center gap-2 whitespace-nowrap rounded-full bg-[#17112B] py-2 pl-2 pr-4 text-[14px] font-black text-white sm:gap-3.5 sm:pr-5 sm:text-[15px]">
              <span className="py-1.5 pl-2">{done.q ? "السؤال وصل للمستر" : "اتسجلت"} عند <bdi className="tabular-nums">{clock(done.t)}</bdi></span>
              {!done.q && <button type="button" onClick={() => { removeNote(done.id); setDone(null); }} className="h-9 rounded-full px-3 text-[#EACD2C]">تراجع</button>}
            </div>
          </motion.div>
        )}
        {list && (
          <motion.div key="l" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ duration: 0.28, ease: EASE }} className="vn-box absolute inset-y-0 right-0 z-[41] flex w-[min(360px,86%)] flex-col">
            <div className="flex items-center justify-between px-5 pb-2 pt-5"><b className="flex items-center gap-2 text-[20px] font-black"><PiNotePencilFill size={24} className="text-[#EACD2C]" /> نوتات الدرس</b><button type="button" onClick={() => setList(false)} aria-label="اقفل" className="vn-k flex h-10 w-10 items-center justify-center rounded-full"><PiXBold size={17} /></button></div>
            <ul className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
              {notes.map((n) => (
                <li key={n.id} className="vn-row py-3.5">
                  <div className="flex items-center gap-2"><button type="button" onClick={() => seek(n.t)} className="flex h-9 items-center gap-1.5 rounded-full bg-[#6323E6] px-3.5 text-[14.5px] font-black tabular-nums"><PiPlayFill size={13} /><bdi>{clock(n.t)}</bdi></button>{n.tag && <span className="rounded-full px-3 text-[13px] font-black leading-[1.95]" style={n.tag === "again" ? { background: "#FFFFFF", color: "#17112B" } : { background: TAGS[n.tag].bg, color: TAGS[n.tag].fg }}>{TAGS[n.tag].t}</span>}<button type="button" aria-label="امسح" onClick={() => removeNote(n.id)} className="mr-auto flex h-9 w-9 items-center justify-center text-[#B4B4BE]"><PiTrashBold size={18} /></button></div>
                  {n.text && <p className="mt-2 whitespace-pre-wrap text-[15.5px] font-bold leading-[1.8]">{n.text}</p>}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
      <style>{`.vn-box { background: #17112B; color: #FFFFFF; } .vn-k { background: #332B4D; color: #FFFFFF; } .vn-box textarea::placeholder { color: #A59FB8; } .vn-row + .vn-row { border-top: 1.5px solid #332B4D; } .vn button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }`}</style>
    </div>
  );
}
