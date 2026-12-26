/**
 * أسئلتي: سؤال عام للمستر (حاجة وقفت معاه في المذكرة مثلًا) بالكلام أو صورة يعلّم عليها أو فيديو أو صوت.
 * أسئلة الدروس مكانها النوتة، والاتنين بيتحسبوا من نفس الخمس تذاكر.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PiCameraFill, PiCaretLeftBold, PiImageFill, PiNotebookFill, PiPaperPlaneTiltFill, PiVideoCameraFill, PiXBold } from "react-icons/pi";
import toast from "react-hot-toast";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { Quiet } from "@/components/ui/Quiet";
import { TeacherFace } from "@/components/ui/TeacherFace";
import { Recorder, VoicePlay } from "@/features/notebook/Voice";
import { ask, isKind, loadQuestions, markSeen, PER_DAY, unseen, useQuestions, type Question, type Voice } from "@/features/notebook/askStore";
import { openNotebook } from "@/features/notebook/open";
import { backAt, Draft, Ticket, useBlobUrl, when } from "./bits";
import { checkMedia, MAX_CLIP, MAX_PHOTOS, shrink, shrinkClip, useMedia, type Clip } from "./media";
import { PhotoMark } from "./PhotoMark";
import { ClipPlay, Shots } from "./Shots";

const EASE = [0.22, 0.8, 0.24, 1] as const;

function Composer({ left, back }: { left: number; back: string }) {
  const { user } = useApp(), media = useMedia();
  const [text, setText] = useState(""), [voice, setVoice] = useState<Voice | null>(null), [photos, setPhotos] = useState<Blob[]>([]), [clip, setClip] = useState<Clip | null>(null), [pack, setPack] = useState<number | null>(null), [mark, setMark] = useState<{ b: Blob; i: number } | null>(null), [busy, setBusy] = useState(false);
  const pic = useRef<HTMLInputElement>(null), cam = useRef<HTMLInputElement>(null), vid = useRef<HTMLInputElement>(null), stop = useRef({ off: false }), clipUrl = useBlobUrl(clip?.blob);
  useEffect(() => () => { stop.current.off = true; }, []);
  const addPhotos = async (files: File[]) => {
    const room = MAX_PHOTOS - photos.length, l = files.filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name)); if (!l.length) return;
    if (l.length > room) toast(`${MAX_PHOTOS} صور بالكتير في السؤال`);
    try { const small = await Promise.all(l.slice(0, room).map(shrink)); setPhotos((p) => [...p, ...small].slice(0, MAX_PHOTOS)); if (small.length === 1 && room > 0) setMark({ b: small[0], i: photos.length }); } catch { toast.error("الصورة دي مافتحتش، جرّب صورة تانية"); }
  };
  const addClip = async (f?: File | null) => {
    if (!f || pack !== null) return; const s = { off: false }; stop.current = s; setPack(0);
    try { setClip(await shrinkClip(f, setPack, s)); } catch (e) { if (!s.off) toast.error((e as Error).message === "big" ? `الفيديو كبير، صوّر أقل من ${MAX_CLIP} ثانية` : "الفيديو ده مافتحش، جرّب واحد تاني"); }
    setPack(null);
  };
  const empty = !text.trim() && !voice && !photos.length && !clip;
  const send = async () => {
    if (!user?.studentId || busy || empty || !left || pack !== null) return; setBusy(true);
    const r = await ask({ studentId: user.studentId, authId: user.id, courseId: null, course: "", lessonId: null, lesson: "", t: 0, text, voice, photos, clip });
    setBusy(false);
    if (r.q) { toast.success("السؤال وصل للمستر"); setText(""); setVoice(null); setPhotos([]); setClip(null); } else toast.error(r.error!);
  };
  if (!left) return <div className="ga-in rounded-[28px] px-6 py-9 text-center md:rounded-[34px]"><b className="block text-[21px] font-black leading-[1.6] md:text-[25px]">خلّصت أسئلة النهارده</b><p className="ga-m text-[16.5px] font-bold">أول تذكرة بترجعلك {back}</p></div>;
  const tool = "ga-t flex h-[52px] shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full px-5 text-[16px] font-black disabled:opacity-40 max-md:flex-1 max-md:gap-2 max-md:px-2";
  return (
    <div className="ga-in rounded-[28px] p-4 md:rounded-[34px] md:p-6" onDragOver={(e) => media && e.preventDefault()} onDrop={(e) => { if (!media) return; e.preventDefault(); addPhotos([...e.dataTransfer.files]); }}>
      {(photos.length > 0 || clip || pack !== null) && <div className="mb-4 flex flex-wrap gap-4 pt-2">
        {photos.map((b, i) => <Draft key={i} blob={b} onMark={() => setMark({ b, i })} onDrop={() => setPhotos((p) => p.filter((_, x) => x !== i))} />)}
        {pack !== null && <span className="ga-t flex h-[104px] w-[210px] flex-col justify-center gap-2 rounded-[20px] px-4 md:h-[124px]"><b className="text-[15.5px] font-black">بنجهّز الفيديو</b><span className="block h-2 overflow-hidden rounded-full bg-[#CFCFD6] dark:bg-[#44444D]"><i className="ga-f block h-full rounded-full" style={{ width: `${Math.max(6, pack * 100)}%` }} /></span><button type="button" onClick={() => { stop.current.off = true; }} className="ga-m cursor-pointer text-right text-[14.5px] font-extrabold">إلغاء</button></span>}
        {clip && <span className="relative block"><video src={clipUrl} controls playsInline className="h-[104px] w-[186px] rounded-[20px] bg-black object-contain md:h-[124px] md:w-[220px]" /><button type="button" onClick={() => setClip(null)} aria-label="شيل الفيديو" className="absolute -right-2 -top-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#17112B] text-white shadow-[0_0_0_3px_#FFFFFF] dark:bg-white dark:text-[#17112B] dark:shadow-[0_0_0_3px_#1C1C20]"><PiXBold size={15} /></button></span>}
      </div>}
      <textarea dir="auto" value={text} onChange={(e) => setText(e.target.value)} onPaste={(e) => { const f = [...e.clipboardData.files]; if (media && f.length) { e.preventDefault(); addPhotos(f); } }} rows={photos.length ? 2 : 3} maxLength={1000} aria-label="سؤالك" placeholder={photos.length ? "إيه اللي مش فاهمه في الصورة؟" : media ? "اكتب سؤالك، أو صوّر الحتة اللي وقفت معاك" : "اكتب سؤالك"} className="block w-full resize-none bg-transparent px-1 text-right text-[18.5px] font-extrabold leading-[1.8] outline-none md:text-[21px]" />
      <div className={`mt-3 flex flex-wrap items-center gap-2.5 ${media ? "ga-bar" : ""}`}>
        {media && <><button type="button" disabled={photos.length >= MAX_PHOTOS} onClick={() => cam.current?.click()} className={`${tool} ga-cam`}><PiCameraFill size={23} /> صوّر</button><button type="button" disabled={photos.length >= MAX_PHOTOS} onClick={() => pic.current?.click()} className={tool}><PiImageFill size={23} /> صورة</button><button type="button" disabled={!!clip || pack !== null} onClick={() => vid.current?.click()} className={tool}><PiVideoCameraFill size={23} /> فيديو</button></>}
        <div className="ga-v min-w-0 max-md:flex-1 max-md:has-[.vo-rec]:basis-full max-md:has-[.vo-go]:basis-full"><Recorder tone="soft" value={voice} onChange={setVoice} label="صوت" /></div>
        <button type="button" onClick={send} disabled={empty || busy || pack !== null} className={`ga-go mr-auto flex h-[56px] cursor-pointer items-center justify-center gap-2.5 rounded-full px-8 text-[17.5px] font-black disabled:cursor-default max-md:mt-1 max-md:w-full ${busy ? "animate-pulse" : ""}`}><PiPaperPlaneTiltFill size={21} /> {busy ? "بيتبعت" : "ابعت للمستر"}</button>
      </div>
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addPhotos([...(e.target.files || [])]); e.target.value = ""; }} /><input ref={pic} type="file" accept="image/*" multiple hidden onChange={(e) => { addPhotos([...(e.target.files || [])]); e.target.value = ""; }} /><input ref={vid} type="file" accept="video/*" hidden onChange={(e) => { addClip(e.target.files?.[0]); e.target.value = ""; }} />
      {mark && <PhotoMark src={mark.b} title="علّم على اللي مش فاهمه" onClose={() => setMark(null)} onDone={(b) => { setPhotos((p) => p.map((x, i) => (i === mark.i ? b : x))); setMark(null); }} />}
    </div>
  );
}

/** السؤال كبطاقة: سؤاله فوق، ورد المستر تحته بالأصفر */
function Thread({ q }: { q: Question }) {
  const media = !!q.photos?.length || !!q.video_path;
  return (
    <motion.li layout="position" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="ga-c flex flex-col overflow-hidden rounded-[30px] md:rounded-[36px]">
      <div className="flex-1 p-4 md:p-6">
        {media && <div className="mb-3.5 grid gap-2"><Shots paths={q.photos} />{q.video_path && <ClipPlay path={q.video_path} sec={q.video_seconds} />}</div>}
        {q.body && <p dir="auto" className="whitespace-pre-wrap text-right text-[18px] font-black leading-[1.75] [overflow-wrap:anywhere] md:text-[20px]">{q.body}</p>}
        {q.audio_path ? <div className="mt-2.5 flex"><VoicePlay path={q.audio_path} sec={q.audio_seconds} /></div> : !q.body && !media && <p className="ga-m text-[16px] font-bold">المرفقات اتمسحت بعد الرد</p>}
        <span className="ga-m mt-2 block text-[14.5px] font-bold">{when(q.created_at)}</span>
      </div>
      {q.answered_at ? <div className="bg-[#EACD2C] p-4 text-[#17112B] md:p-6"><div className="flex items-start gap-3.5"><TeacherFace size={48} /><div className="min-w-0 flex-1"><span className="flex items-center gap-2.5 text-[15.5px] font-black">رد المستر{!q.seen_at && <i className="rounded-full bg-[#6323E6] px-3 text-[13px] not-italic leading-[1.9] text-white">جديد</i>}<bdi className="mr-auto text-[14px] font-bold">{when(q.answered_at)}</bdi></span>{q.answer && <p dir="auto" className="mt-1 whitespace-pre-wrap text-right text-[17.5px] font-extrabold leading-[1.85] [overflow-wrap:anywhere]">{q.answer}</p>}</div></div>
        <Shots paths={q.answer_photos} className="mt-3" />{q.answer_audio_path && <div className="ga-a mt-3 flex"><VoicePlay path={q.answer_audio_path} sec={q.answer_audio_seconds} /></div>}</div>
        : <div className="ga-w flex items-center gap-3 px-4 py-3.5 text-[15.5px] font-extrabold md:px-6"><TeacherFace size={34} className="grayscale" /> وصل للمستر ومستني الرد</div>}
    </motion.li>
  );
}

export default function GeneralAsks() {
  const { user } = useApp(), list = useQuestions(), media = useMedia(), [tried, setTried] = useState(false);
  useEffect(() => {
    if (!user?.studentId) return; checkMedia(); let t = 0, on = true;
    loadQuestions(user.studentId, true).then(() => { if (on) { setTried(true); t = window.setTimeout(() => markSeen("general"), 2500); } });
    // إشعار الرد على سؤال من درس بيفتح النوتة على طول
    if (new URLSearchParams(location.search).get("from") === "lesson") window.setTimeout(() => openNotebook("asks"), 500);
    return () => { on = false; clearTimeout(t); };
  }, [user?.studentId]);
  const today = useMemo(() => (list || []).map((q) => +new Date(q.created_at)).filter((d) => Date.now() - d < 864e5).sort((a, b) => a - b), [list]);
  const left = Math.max(0, PER_DAY - today.length), mine = (list || []).filter((q) => isKind(q, "general")), lessons = (list || []).filter((q) => isKind(q, "lesson")).length, fresh = unseen(list, "lesson");
  return (
    <div className="ga">
      <section className="ga-top rounded-[34px] p-2.5 text-white md:rounded-[44px] md:p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 px-4 pb-5 pt-4 md:px-7 md:pb-6 md:pt-5">
          <div className="min-w-0"><h2 className="text-[clamp(28px,3.7vw,50px)] font-black leading-[1.45]">إيه اللي {kashida("وقف", 1)} معاك؟</h2><p className="text-[16px] font-bold leading-[1.75] md:text-[18.5px]">{media ? "صوّره وعلّم عليه، ومستر زياد يرد عليك" : "اكتبه أو سجّله بصوتك، ومستر زياد يرد عليك"}</p></div>
          <div className="max-md:w-full"><div className="grid w-[250px] shrink-0 grid-cols-5 gap-1.5 md:w-[310px] md:gap-2" role="img" aria-label={`فاضلك ${left} من ${PER_DAY} أسئلة`}>{Array.from({ length: PER_DAY }, (_, i) => <Ticket key={i} n={i + 1} on={i < left} />)}</div><span className="block text-[14.5px] font-extrabold leading-[1.6] mt-1.5 md:text-center md:text-[16px]">{left ? <>فاضلك {left === 1 ? "سؤال" : left === 2 ? "سؤالين" : `${left} أسئلة`} النهارده</> : "التذاكر خلصت"}</span></div>
        </div>
        {!list && !tried ? <div className="ga-in h-[210px] animate-pulse rounded-[28px] md:rounded-[34px]" /> : <Composer left={left} back={today.length ? backAt(today[0]) : ""} />}
      </section>
      {lessons > 0 && <button type="button" onClick={() => openNotebook("asks")} className="ga-c mt-4 flex w-full cursor-pointer items-center gap-4 rounded-[26px] px-5 py-4 text-right md:rounded-[30px] md:px-7"><PiNotebookFill size={30} className="ga-p shrink-0" /><span className="min-w-0 flex-1 text-[17px] font-black leading-[1.6] md:text-[18.5px]">أسئلتك من جوه الدروس<span className="ga-m mr-2.5 font-bold">{lessons}</span></span>{fresh > 0 && <i className="rounded-full bg-[#E5484D] px-3 text-[14px] font-black not-italic leading-[1.9] text-white">{fresh} رد جديد</i>}<PiCaretLeftBold size={19} className="ga-p shrink-0" /></button>}
      {list ? mine.length ? <section className="mt-9 md:mt-12"><h2 className="ga-h mb-4 text-[25px] font-black leading-[1.5] md:text-[31px]">{kashida("أسئلتك", 1)}</h2><ul className="grid items-start gap-4 md:grid-cols-2 md:gap-5"><AnimatePresence initial={false}>{mine.map((q) => <Thread key={q.id} q={q} />)}</AnimatePresence></ul></section> : <Quiet small cup title="لسه ماسألتش حاجة" text="أول سؤال تبعته هتلاقيه هنا، وتحته رد المستر" />
        : tried ? <Quiet small title="أسئلتك القديمة ماحمّلتش" text="اتأكد من النت وافتح الصفحة تاني" /> : null}
      <style>{`
        .ga { color: #17112B; } html.dark .ga { color: #F5F5F7; } .ga-top { background: #6323E6; } html.dark .ga-top { background: #2E0F7A; } .ga-in { background: #FFFFFF; color: #17112B; } html.dark .ga-in { background: #1C1C20; color: #F5F5F7; } .ga-in textarea::placeholder { color: #77777F; } html.dark .ga-in textarea::placeholder { color: #93939D; }
        .ga-m { color: #63636B; } html.dark .ga-m { color: #A6A6B0; } .ga-h { color: #6323E6; } html.dark .ga-h { color: #FFFFFF; } .ga-p { color: #6323E6; } html.dark .ga-p { color: #EACD2C; } .ga-c { background: #F4F4F5; } html.dark .ga-c { background: #17171B; } .ga-w { background: #E9E9EC; } html.dark .ga-w { background: #232328; }
        .ga-t, .ga-v .vo-box { background: #EFEFF1; color: #17112B; } html.dark .ga-t, html.dark .ga-v .vo-box { background: #2C2C33; color: #F5F5F7; } .ga-v button.vo-box { height: 52px; padding-inline: 20px; font-size: 16px; } @media (max-width: 767px) { .ga-v button.vo-box { width: 100%; justify-content: center; padding-inline: 8px; } } .ga-t svg, .ga-v button.vo-box svg { color: #6323E6; } html.dark .ga-t svg, html.dark .ga-v button.vo-box svg { color: #EACD2C; } .ga-f { background: #6323E6; } html.dark .ga-f { background: #EACD2C; }
        .ga-go { background: #6323E6; color: #FFFFFF; transition: background-color .2s, opacity .2s; } html.dark .ga-go { background: #EACD2C; color: #17112B; } .ga-go:disabled { opacity: .4; }
        .ga-cam { display: none; } @media (pointer: coarse) { .ga-cam { display: flex; } } @media (max-width: 767px) { .ga-bar { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .ga-bar .ga-go, .ga-bar .ga-v:has(.vo-rec, .vo-go) { grid-column: 1 / -1; } .ga-bar .ga-t, .ga-v button.vo-box { height: 48px; } } @media (max-width: 767px) and (pointer: fine) { .ga-bar { grid-template-columns: repeat(3, 1fr); } }
        .ga-a .vo-box { background: #17112B !important; color: #FFFFFF !important; max-width: none; } .ga-a .vo-line { background: #4A4167 !important; } .ga-a :is(.vo-fill, .vo-go) { background: #EACD2C !important; } .ga-a .vo-go { color: #17112B !important; }
        .ga :is(button, video):focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; } @media (hover: hover) { button.ga-t:enabled:hover, .ga-v button.vo-box:hover { background: #E2E2E6; } html.dark button.ga-t:enabled:hover, html.dark .ga-v button.vo-box:hover { background: #3A3A42; } }
      `}</style>
    </div>
  );
}
