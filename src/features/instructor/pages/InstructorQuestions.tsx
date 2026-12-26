/** أسئلة الطلاب: عامة (بصور وفيديو) أو من جوه الدروس. المستر يرد كتابة أو صوت أو يعلّم على صورة الطالب ويرجّعها */
import { pushDone } from "@/features/live/store";
import { useCallback, useEffect, useRef, useState } from "react";
import { PiCheckBold, PiImageFill, PiPaperPlaneTiltFill, PiPencilSimpleBold, PiTrashBold } from "react-icons/pi";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { ask, Bar, Chips, Empty, Fail, few, Page, Search } from "@/features/instructor/ui/kit";
import { supabase } from "@/lib/supabase";
import { shortGrade } from "@/lib/grade";
import { Recorder, VoicePlay } from "@/features/notebook/Voice";
import { uploadVoice, VOICE, type Question, type Voice } from "@/features/notebook/askStore";
import { clock } from "@/features/notebook/store";
import { refreshOpenQuestions } from "@/features/instructor/layout/openQuestions";
import { checkMedia, MAX_PHOTOS, MEDIA, mediaUrl, shrink, uploadMedia, useMedia } from "@/features/asks/media";
import { Draft } from "@/features/asks/bits";
import { ClipPlay, Shots } from "@/features/asks/Shots";
import { PhotoMark } from "@/features/asks/PhotoMark";

type Row = Question & { students: { full_name: string; grade: string | null; phone: string | null; auth_id: string | null } | null };
type View = "open" | "done"; type From = "all" | "general" | "lesson";
const PAGE = 30, CAP = 300 * 1024 * 1024, CAP_MEDIA = 350 * 1024 * 1024, KEEP_DAYS = 30;
const ago = (s: string) => { const m = Math.floor((Date.now() - +new Date(s)) / 6e4); return m < 1 ? "دلوقتي" : m < 60 ? `من ${m} دقيقة` : m < 1440 ? `من ${Math.floor(m / 60)} ساعة` : m < 2880 ? "امبارح" : `من ${Math.floor(m / 1440)} يوم`; };

/** التسجيلات اللي اترد عليها من شهر بتتمسح لوحدها، والكلام المكتوب بيفضل. كده المساحة المجانية بتكفي */
async function sweep() {
  const { data } = await supabase.from("lesson_questions").select("id, audio_path, answer_audio_path, answer").lt("answered_at", new Date(Date.now() - KEEP_DAYS * 864e5).toISOString()).or("audio_path.not.is.null,answer_audio_path.not.is.null").limit(100);
  // رد المستر الصوتي بيفضل لو مفيش غيره، عشان الطالب مايخسرش الإجابة
  const rows = (data || []).filter((r) => r.audio_path || (r.answer_audio_path && r.answer));
  const files = rows.flatMap((r) => [r.audio_path, r.answer ? r.answer_audio_path : null]).filter(Boolean) as string[];
  if (!files.length) return;
  const { error } = await supabase.storage.from(VOICE).remove(files);
  if (error) return;
  await Promise.all(rows.map((r) => supabase.from("lesson_questions").update({ audio_path: null, ...(r.answer ? { answer_audio_path: null } : {}) }).eq("id", r.id)));
}

/** الفيديو بيتمسح بعد الرد بشهر، وصور الطالب بعد 3 شهور. صور رد المستر بتفضل */
async function sweepMedia() {
  const old = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
  const [v, p] = await Promise.all([supabase.from("lesson_questions").select("id, video_path").lt("answered_at", old(KEEP_DAYS)).not("video_path", "is", null).limit(50), supabase.from("lesson_questions").select("id, photos").lt("answered_at", old(90)).neq("photos", "{}").limit(50)]);
  const wipe = async (ids: number[], files: string[], patch: object) => { if (!files.length) return; const { error } = await supabase.storage.from(MEDIA).remove(files); if (!error) await supabase.from("lesson_questions").update(patch).in("id", ids); };
  await wipe((v.data || []).map((r) => r.id), (v.data || []).map((r) => r.video_path as string), { video_path: null });
  await wipe((p.data || []).map((r) => r.id), (p.data || []).flatMap((r) => r.photos as string[]), { photos: [] });
}

function Card({ q, onDone, onDelete }: { q: Row; onDone: (r: Partial<Row>) => void; onDelete: () => void }) {
  const [text, setText] = useState(q.answer || ""), [voice, setVoice] = useState<Voice | null>(null), [busy, setBusy] = useState(false), [edit, setEdit] = useState(!q.answered_at);
  const media = useMedia(), pick = useRef<HTMLInputElement>(null), [pics, setPics] = useState<Blob[]>([]), [mark, setMark] = useState<{ b: Blob; i: number } | null>(null), owner = q.students?.auth_id;
  const room = MAX_PHOTOS - pics.length;
  /** صورة الطالب نفسها بتفتح للتعليم، والنتيجة بتنزل في الرد */
  const markOn = async (path: string) => { if (room < 1) return void toast.error(`${MAX_PHOTOS} صور بالكتير في الرد`); try { const b = await (await fetch(await mediaUrl(path))).blob(); setEdit(true); setMark({ b, i: -1 }); } catch { toast.error("الصورة مافتحتش"); } };
  const add = async (l: File[]) => { try { const s = await Promise.all(l.slice(0, room).map(shrink)); setPics((p) => [...p, ...s].slice(0, MAX_PHOTOS)); } catch { toast.error("الصورة دي مافتحتش"); } };
  const send = async () => {
    if (!text.trim() && !voice && !pics.length) return;
    setBusy(true);
    try {
      const path = voice && q.students?.auth_id ? await uploadVoice(voice, q.students.auth_id, "a") : null, shots = pics.length && owner ? await Promise.all(pics.map((b) => uploadMedia(b, owner, "a"))) : [];
      const patch = { answer: text.trim() || null, ...(path ? { answer_audio_path: path, answer_audio_seconds: Math.max(1, Math.round(voice!.sec)) } : {}), ...(shots.length ? { answer_photos: shots } : {}), answered_at: new Date().toISOString(), seen_at: null };
      const { error } = await supabase.from("lesson_questions").update(patch).eq("id", q.id);
      if (error) throw error;
      if (path && q.answer_audio_path) supabase.storage.from(VOICE).remove([q.answer_audio_path]);
      if (shots.length && q.answer_photos?.length) supabase.storage.from(MEDIA).remove(q.answer_photos);
      pushDone("answer", q.id); toast.success("الرد وصل للطالب"); setVoice(null); setPics([]); setEdit(false); onDone(patch);
    } catch (e) { toast.error((e as Error).message === "voice" ? "التسجيل ماترفعش، اكتب الرد أو جرّب تاني" : (e as Error).message === "media" ? "الصورة ماترفعتش، جرّب تاني" : "الرد ماتبعتش، جرّب تاني"); }
    setBusy(false);
  };
  return (
    <li className="iq-card rounded-[26px] p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#6323E6] text-[17px] font-black text-white">{(q.students?.full_name || "ط").trim()[0]}</span>
        <div className="min-w-0 flex-1"><b className="block truncate text-[16.5px] font-black leading-[1.6]">{q.students?.full_name || "طالب"}</b><span className="iq-m block text-[13.5px] font-bold leading-[1.6]">{[shortGrade(q.students?.grade), ago(q.created_at)].filter(Boolean).join("، ")}</span></div>
        <button type="button" aria-label="امسح السؤال" onClick={onDelete} className="iq-m flex h-10 w-10 shrink-0 items-center justify-center"><PiTrashBold size={19} /></button>
      </div>
      <p className="mt-3 flex items-center gap-2.5 text-[14.5px] font-extrabold leading-[1.7]">{!q.lesson_id ? <span className="iq-gen rounded-full px-3.5 leading-[1.9]">سؤال عام</span> : <><span className="rounded-full bg-[#EACD2C] px-3 tabular-nums text-[#17112B]"><bdi>{clock(q.at_second)}</bdi></span><span className="min-w-0 flex-1 truncate">{q.lesson_title}<span className="iq-m font-bold">{q.course_title ? `، ${q.course_title}` : ""}</span></span></>}</p>
      {q.body && <p dir="auto" className="mt-3 whitespace-pre-wrap text-[18px] font-extrabold leading-[1.85]">{q.body}</p>}
      <Shots paths={q.photos} onMark={media && owner ? markOn : undefined} className="mt-3" />{q.video_path && <div className="mt-3"><ClipPlay path={q.video_path} sec={q.video_seconds} /></div>}
      {q.audio_path ? <div className="mt-3 flex"><VoicePlay path={q.audio_path} sec={q.audio_seconds} /></div> : !q.body && !q.photos?.length && !q.video_path && <p className="iq-m mt-3 text-[14.5px] font-bold">المرفقات اتمسحت بعد الرد</p>}
      {edit ? (
        <div className="iq-in mt-4 rounded-[20px] p-3">
          {pics.length > 0 && <div className="mb-3 flex flex-wrap gap-3.5 pt-2">{pics.map((b, i) => <Draft key={i} blob={b} onMark={() => setMark({ b, i })} onDrop={() => setPics((p) => p.filter((_, x) => x !== i))} />)}</div>}
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={4000} placeholder="اكتب ردك" aria-label="الرد" className="block w-full resize-y bg-transparent px-1.5 text-[16.5px] font-bold leading-[1.8] outline-none" />
          <div className="mt-2 flex flex-wrap items-center gap-2">{media && owner && <button type="button" disabled={room < 1} onClick={() => pick.current?.click()} className="iq-pic flex h-[46px] items-center gap-2 rounded-full px-4 text-[14.5px] font-black disabled:opacity-40"><PiImageFill size={20} /> صورة</button>}<div className="min-w-0 flex-1"><Recorder tone="soft" value={voice} onChange={setVoice} label="رد بصوتك" /></div><button type="button" onClick={send} disabled={busy || (!text.trim() && !voice && !pics.length)} className="flex h-[46px] items-center gap-2 rounded-full bg-[#6323E6] px-6 text-[15px] font-black text-white disabled:opacity-40">{busy ? <Loader2 size={18} className="animate-spin" /> : <PiPaperPlaneTiltFill size={18} />} ابعت الرد</button></div>
        </div>
      ) : (
        <div className="iq-in mt-4 rounded-[20px] p-4">
          <div className="flex items-center gap-2 text-[14px] font-black text-[#15803D] dark:text-[#4ADE80]"><PiCheckBold size={17} /> {q.seen_at ? "الطالب شاف الرد" : "اترد عليه"}<button type="button" onClick={() => { setText(q.answer || ""); setEdit(true); }} className="iq-m mr-auto flex h-9 items-center gap-1.5 text-[13.5px] font-extrabold"><PiPencilSimpleBold size={16} /> عدّل</button></div>
          {q.answer && <p dir="auto" className="mt-1 whitespace-pre-wrap text-[16px] font-bold leading-[1.85]">{q.answer}</p>}
          <Shots paths={q.answer_photos} className="mt-2.5" />{q.answer_audio_path && <div className="mt-2 flex"><VoicePlay path={q.answer_audio_path} sec={q.answer_audio_seconds} /></div>}
        </div>
      )}
      <input ref={pick} type="file" accept="image/*" multiple hidden onChange={(e) => { add([...(e.target.files || [])]); e.target.value = ""; }} />
      {mark && <PhotoMark src={mark.b} title="علّم على صورة الطالب" onClose={() => setMark(null)} onDone={(b) => { setPics((p) => (mark.i < 0 ? [...p, b] : p.map((x, i) => (i === mark.i ? b : x)))); setMark(null); }} />}
    </li>
  );
}

export function InstructorQuestions() {
  const [view, setView] = useState<View>("open"), [from, setFrom] = useState<From>("all"), [find, setFind] = useState(""), [term, setTerm] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null), [more, setMore] = useState(false), [open, setOpen] = useState<number | null>(null), [bytes, setBytes] = useState(0), [shots, setShots] = useState(0), [bad, setBad] = useState(false);
  const run = useRef(0);
  useEffect(() => { const t = setTimeout(() => setTerm(find.trim()), 350); return () => clearTimeout(t); }, [find]);
  const load = useCallback(async (at = 0) => {
    const id = ++run.current; if (!at) setRows(null); setBad(false);
    let q = supabase.from("lesson_questions").select(`*, students!inner(full_name, grade, phone, auth_id)`);
    q = view === "open" ? q.is("answered_at", null).order("created_at", { ascending: true }) : q.not("answered_at", "is", null).order("answered_at", { ascending: false });
    if (from !== "all") q = from === "general" ? q.is("lesson_id", null) : q.not("lesson_id", "is", null);
    if (term) q = q.ilike("students.full_name", `%${term.replace(/[%_,()]/g, " ")}%`);
    const { data, error } = await q.range(at, at + PAGE - 1);
    if (id !== run.current) return;
    if (error) { setBad(true); setRows((r) => r || []); return; }
    const l = (data || []) as unknown as Row[];
    setRows((r) => (at ? [...(r || []), ...l] : l)); setMore(l.length === PAGE);
  }, [view, term, from]);
  useEffect(() => { load(); }, [load]);
  const count = useCallback(() => refreshOpenQuestions().then(setOpen), []);
  useEffect(() => { count(); checkMedia(); sweep().catch(() => {}).then(() => supabase.rpc("question_voice_bytes")).then((r) => setBytes(Number(r?.data) || 0)); }, [count]);
  const media = useMedia();
  useEffect(() => { if (media) sweepMedia().catch(() => {}).then(() => supabase.rpc("question_media_bytes")).then((r) => setShots(Number(r?.data) || 0)); }, [media]);
  const remove = async (q: Row) => {
    if (!(await ask({ t: "تمسح السؤال؟", s: "هيتمسح من عند الطالب كمان، ومعاه الرد.", yes: "امسحه", bad: true }))) return;
    const files = [q.audio_path, q.answer_audio_path].filter(Boolean) as string[];
    const { error } = await supabase.from("lesson_questions").delete().eq("id", q.id);
    if (error) return void toast.error("ماتمسحش، جرّب تاني");
    if (files.length) supabase.storage.from(VOICE).remove(files);
    const pics = [...(q.photos || []), ...(q.answer_photos || []), q.video_path].filter(Boolean) as string[]; if (pics.length) supabase.storage.from(MEDIA).remove(pics);
    setRows((r) => (r || []).filter((x) => x.id !== q.id)); count();
  };
  const pct = Math.min(100, Math.max(bytes / CAP, shots / CAP_MEDIA) * 100);

  return (
    <Page title="أسئلة الطلاب" sub={open === null ? undefined : open ? few(open, "سؤال واحد مستني ردك", "سؤالين مستنيين ردك", "أسئلة مستنية ردك", "سؤال مستني ردك") : "رديت على كل الأسئلة"} side={pct > 50 ? <span className="block w-[230px]"><span className="flex justify-between text-[14.500px] font-extrabold"><span>مساحة المرفقات</span><bdi className="tabular-nums">{Math.round(pct)}%</bdi></span><span className="mt-1.5 block"><Bar v={pct} tone={pct > 85 ? "bad" : undefined} /></span></span> : undefined}>
      <div dir="rtl" className="iq">
        <div>
          <div className="flex flex-wrap items-center gap-2.5"><Chips value={view} onChange={(v) => setView(v as View)} items={[["open", "مستنية رد", open || undefined], ["done", "رديت عليها"]]} /><Chips value={from} onChange={(v) => setFrom(v as From)} items={[["all", "الكل"], ["general", "عامة"], ["lesson", "من الدروس"]]} /><Search value={find} onChange={setFind} ph="اسم الطالب" className="min-w-[200px] flex-1 sm:max-w-[320px] sm:mr-auto" /></div>
          {!rows ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#6323E6]" /></div>
            : bad ? <Fail again={() => load()} />
            : !rows.length ? <Empty t={term ? "مفيش طالب بالاسم ده هنا" : view === "open" ? "مفيش أسئلة مستنية" : "لسه مارديتش على أسئلة"} s={!term && view === "open" ? "أي سؤال من صفحة أسئلتي أو من جوه الدرس هيظهر هنا" : undefined} />
            : <><ul className="mt-5 grid items-start gap-4 xl:grid-cols-2">{rows.map((q) => <Card key={q.id} q={q} onDelete={() => remove(q)} onDone={(p) => { setRows((r) => (r || []).map((x) => (x.id === q.id ? { ...x, ...p } : x))); count(); }} />)}</ul>{more && <button type="button" onClick={() => load(rows.length)} className="iq-in mx-auto mt-6 block h-12 rounded-full px-8 text-[15px] font-black">هات كمان</button>}</>}
        </div>
      </div>
      <style>{`.iq .iq-gen { background: #6323E6; color: #FFFFFF; } .iq .iq-pic { background: #E9E9EC; } .iq .iq-pic svg { color: #6323E6; } html.dark .iq .iq-pic { background: #35353C; } html.dark .iq .iq-pic svg { color: #EACD2C; } .iq { color: #17112B; } html.dark .iq { color: #F4F4F7; } .iq .iq-m { color: #65656E; } html.dark .iq .iq-m { color: #A3A3AD; } .iq .iq-card { background: #F4F4F5; } html.dark .iq .iq-card { background: #151518; } .iq .iq-in { background: #FFFFFF; }  .iq .iq-card .iq-in { background: #FFFFFF !important; } html.dark .iq .iq-in { background: #1F1F24 !important; } html.dark .iq .iq-card .iq-in { background: #232329 !important; }`}</style>
    </Page>
  );
}
