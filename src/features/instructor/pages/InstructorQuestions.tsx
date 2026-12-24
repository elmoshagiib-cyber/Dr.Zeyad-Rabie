/** أسئلة الطلاب من جوه الدروس: المستر يقرا أو يسمع، ويرد كتابة أو صوت */
import { useCallback, useEffect, useRef, useState } from "react";
import { PiCheckBold, PiPaperPlaneTiltFill, PiPencilSimpleBold, PiTrashBold } from "react-icons/pi";
import { Loader2, MessageCircleQuestion, Search } from "lucide-react";
import toast from "react-hot-toast";
import { HeaderDoodles } from "@/components/ui/ChemDoodles";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import { supabase } from "@/lib/supabase";
import { shortGrade } from "@/lib/grade";
import { Recorder, VoicePlay } from "@/features/notebook/Voice";
import { uploadVoice, VOICE, type Question, type Voice } from "@/features/notebook/questions";
import { clock } from "@/features/notebook/store";
import { refreshOpenQuestions } from "@/features/instructor/layout/openQuestions";

type Row = Question & { students: { full_name: string; grade: string | null; phone: string | null; auth_id: string | null } | null };
type View = "open" | "done";
const PAGE = 30, CAP = 300 * 1024 * 1024, KEEP_DAYS = 30;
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

function Card({ q, onDone, onDelete }: { q: Row; onDone: (r: Partial<Row>) => void; onDelete: () => void }) {
  const [text, setText] = useState(q.answer || ""), [voice, setVoice] = useState<Voice | null>(null), [busy, setBusy] = useState(false), [edit, setEdit] = useState(!q.answered_at);
  const send = async () => {
    if (!text.trim() && !voice) return;
    setBusy(true);
    try {
      const path = voice && q.students?.auth_id ? await uploadVoice(voice, q.students.auth_id, "a") : null;
      const patch = { answer: text.trim() || null, ...(path ? { answer_audio_path: path, answer_audio_seconds: Math.max(1, Math.round(voice!.sec)) } : {}), answered_at: new Date().toISOString(), seen_at: null };
      const { error } = await supabase.from("lesson_questions").update(patch).eq("id", q.id);
      if (error) throw error;
      if (path && q.answer_audio_path) supabase.storage.from(VOICE).remove([q.answer_audio_path]);
      toast.success("الرد وصل للطالب"); setVoice(null); setEdit(false); onDone(patch);
    } catch (e) { toast.error((e as Error).message === "voice" ? "التسجيل ماترفعش، اكتب الرد أو جرّب تاني" : "الرد ماتبعتش، جرّب تاني"); }
    setBusy(false);
  };
  return (
    <li className="iq-card rounded-[26px] p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#6323E6] text-[17px] font-black text-white">{(q.students?.full_name || "ط").trim()[0]}</span>
        <div className="min-w-0 flex-1"><b className="block truncate text-[16.5px] font-black leading-[1.6]">{q.students?.full_name || "طالب"}</b><span className="iq-m block text-[13.5px] font-bold leading-[1.6]">{[shortGrade(q.students?.grade), ago(q.created_at)].filter(Boolean).join("، ")}</span></div>
        <button type="button" aria-label="امسح السؤال" onClick={onDelete} className="iq-m flex h-10 w-10 shrink-0 items-center justify-center"><PiTrashBold size={19} /></button>
      </div>
      <p className="mt-3 flex items-center gap-2.5 text-[14.5px] font-extrabold leading-[1.7]"><span className="rounded-full bg-[#EACD2C] px-3 tabular-nums text-[#17112B]"><bdi>{clock(q.at_second)}</bdi></span><span className="min-w-0 flex-1 truncate">{q.lesson_title}<span className="iq-m font-bold">{q.course_title ? `، ${q.course_title}` : ""}</span></span></p>
      {q.body && <p dir="auto" className="mt-3 whitespace-pre-wrap text-[18px] font-extrabold leading-[1.85]">{q.body}</p>}
      {q.audio_path ? <div className="mt-3 flex"><VoicePlay path={q.audio_path} sec={q.audio_seconds} /></div> : !q.body && <p className="iq-m mt-3 text-[14.5px] font-bold">سؤال صوتي، التسجيل اتمسح</p>}
      {edit ? (
        <div className="iq-in mt-4 rounded-[20px] p-3">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={4000} placeholder="اكتب ردك" aria-label="الرد" className="block w-full resize-y bg-transparent px-1.5 text-[16.5px] font-bold leading-[1.8] outline-none" />
          <div className="mt-2 flex flex-wrap items-center gap-2"><div className="min-w-0 flex-1"><Recorder tone="soft" value={voice} onChange={setVoice} label="رد بصوتك" /></div><button type="button" onClick={send} disabled={busy || (!text.trim() && !voice)} className="flex h-[46px] items-center gap-2 rounded-full bg-[#6323E6] px-6 text-[15px] font-black text-white disabled:opacity-40">{busy ? <Loader2 size={18} className="animate-spin" /> : <PiPaperPlaneTiltFill size={18} />} ابعت الرد</button></div>
        </div>
      ) : (
        <div className="iq-in mt-4 rounded-[20px] p-4">
          <div className="flex items-center gap-2 text-[14px] font-black text-[#15803D] dark:text-[#4ADE80]"><PiCheckBold size={17} /> {q.seen_at ? "الطالب شاف الرد" : "اترد عليه"}<button type="button" onClick={() => { setText(q.answer || ""); setEdit(true); }} className="iq-m mr-auto flex h-9 items-center gap-1.5 text-[13.5px] font-extrabold"><PiPencilSimpleBold size={16} /> عدّل</button></div>
          {q.answer && <p dir="auto" className="mt-1 whitespace-pre-wrap text-[16px] font-bold leading-[1.85]">{q.answer}</p>}
          {q.answer_audio_path && <div className="mt-2 flex"><VoicePlay path={q.answer_audio_path} sec={q.answer_audio_seconds} /></div>}
        </div>
      )}
    </li>
  );
}

export function InstructorQuestions() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [view, setView] = useState<View>("open"), [find, setFind] = useState(""), [term, setTerm] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null), [more, setMore] = useState(false), [open, setOpen] = useState<number | null>(null), [bytes, setBytes] = useState(0), [bad, setBad] = useState(false);
  const run = useRef(0);
  useEffect(() => { const t = setTimeout(() => setTerm(find.trim()), 350); return () => clearTimeout(t); }, [find]);
  const load = useCallback(async (from = 0) => {
    const id = ++run.current; if (!from) setRows(null); setBad(false);
    let q = supabase.from("lesson_questions").select(`*, students!inner(full_name, grade, phone, auth_id)`);
    q = view === "open" ? q.is("answered_at", null).order("created_at", { ascending: true }) : q.not("answered_at", "is", null).order("answered_at", { ascending: false });
    if (term) q = q.ilike("students.full_name", `%${term.replace(/[%_,()]/g, " ")}%`);
    const { data, error } = await q.range(from, from + PAGE - 1);
    if (id !== run.current) return;
    if (error) { setBad(true); setRows((r) => r || []); return; }
    const l = (data || []) as unknown as Row[];
    setRows((r) => (from ? [...(r || []), ...l] : l)); setMore(l.length === PAGE);
  }, [view, term]);
  useEffect(() => { load(); }, [load]);
  const count = useCallback(() => refreshOpenQuestions().then(setOpen), []);
  useEffect(() => { count(); sweep().catch(() => {}).then(() => supabase.rpc("question_voice_bytes")).then((r) => setBytes(Number(r?.data) || 0)); }, [count]);
  const remove = async (q: Row) => {
    if (!window.confirm("تمسح السؤال ده نهائي؟")) return;
    const files = [q.audio_path, q.answer_audio_path].filter(Boolean) as string[];
    const { error } = await supabase.from("lesson_questions").delete().eq("id", q.id);
    if (error) return void toast.error("ماتمسحش، جرّب تاني");
    if (files.length) supabase.storage.from(VOICE).remove(files);
    setRows((r) => (r || []).filter((x) => x.id !== q.id)); count();
  };
  const pct = Math.min(100, (bytes / CAP) * 100);

  return (
    <DashboardLayout type="instructor" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}>
      <div dir="rtl" className="iq min-h-screen bg-white pb-16 dark:bg-[#09090B]">
        <div className="relative mx-4 mt-4 overflow-hidden rounded-[24px] bg-[#6323E6] px-4 py-5 text-white dark:bg-[#4E18BF] sm:mx-6 sm:mt-6 sm:rounded-[28px] sm:px-7 sm:py-6">
          <HeaderDoodles />
          <div className="relative z-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <div className="flex min-w-0 flex-1 items-center gap-3.5"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[17px] bg-[#EACD2C] text-[#17112B]"><MessageCircleQuestion size={25} /></span><div><h1 className="text-[clamp(22px,5.4vw,30px)] font-black leading-[1.45]">أسئلة الطلاب</h1><p className="text-[14px] font-bold leading-[1.7]">{open === null ? "بنعد الأسئلة" : open ? (open === 1 ? "سؤال واحد مستني ردك" : open === 2 ? "سؤالين مستنيين ردك" : `${open} ${open <= 10 ? "أسئلة مستنية" : "سؤال مستني"} ردك`) : "رديت على كل الأسئلة"}</p></div></div>
            <div className="w-full sm:w-[250px]"><span className="flex justify-between text-[13px] font-extrabold"><span>مساحة التسجيلات</span><bdi className="tabular-nums">{(bytes / 1048576).toFixed(1)} / 300 MB</bdi></span><span className="mt-1.5 block h-[8px] overflow-hidden rounded-full bg-[#4814B0] dark:bg-[#2E0A75]"><i className="block h-full rounded-full bg-[#EACD2C]" style={{ width: `${Math.max(bytes ? 2 : 0, pct)}%` }} /></span></div>
          </div>
        </div>
        <div className="mx-4 mt-5 sm:mx-6">
          <div className="flex flex-wrap items-center gap-2.5">
            {([["open", "مستنية رد"], ["done", "اترد عليها"]] as [View, string][]).map(([k, t]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={`h-11 rounded-full px-5 text-[14.5px] font-black ${view === k ? "bg-[#6323E6] text-white" : "iq-in"}`}>{t}{k === "open" && open ? <bdi className="mr-2 tabular-nums">{open}</bdi> : null}</button>)}
            <label className="iq-in flex h-11 min-w-[200px] flex-1 items-center gap-2.5 rounded-full px-4 sm:max-w-[320px] sm:mr-auto"><Search size={17} className="iq-m shrink-0" /><input value={find} onChange={(e) => setFind(e.target.value)} placeholder="دوّر باسم الطالب" className="h-full min-w-0 flex-1 bg-transparent text-[15px] font-bold outline-none" /></label>
          </div>
          {!rows ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#6323E6]" /></div>
            : bad ? <div className="py-16 text-center"><p className="text-[17px] font-black">الأسئلة ماحمّلتش</p><button type="button" onClick={() => load()} className="mt-4 h-11 rounded-full bg-[#6323E6] px-7 text-[15px] font-black text-white">جرّب تاني</button></div>
            : !rows.length ? <div className="py-16 text-center"><p className="text-[19px] font-black">{term ? "مفيش طالب بالاسم ده هنا" : view === "open" ? "مفيش أسئلة مستنية" : "لسه مارديتش على أسئلة"}</p><p className="iq-m mt-1 text-[14.5px] font-bold">{!term && view === "open" ? "أي سؤال يتبعت من جوه الدرس هيظهر هنا" : ""}</p></div>
            : <><ul className="mt-5 grid items-start gap-4 xl:grid-cols-2">{rows.map((q) => <Card key={q.id} q={q} onDelete={() => remove(q)} onDone={(p) => { setRows((r) => (r || []).map((x) => (x.id === q.id ? { ...x, ...p } : x))); count(); }} />)}</ul>{more && <button type="button" onClick={() => load(rows.length)} className="iq-in mx-auto mt-6 block h-12 rounded-full px-8 text-[15px] font-black">هات كمان</button>}</>}
        </div>
      </div>
      <style>{`.iq { color: #17112B; } html.dark .iq { color: #F4F4F7; } .iq .iq-m { color: #65656E; } html.dark .iq .iq-m { color: #A3A3AD; } .iq .iq-card { background: #F6F6F7; } html.dark .iq .iq-card { background: #17171B; } .iq .iq-in { background: #FFFFFF; } .iq > div:not(.relative) > div .iq-in { background: #F2F2F3; } .iq .iq-card .iq-in { background: #FFFFFF !important; } html.dark .iq .iq-in { background: #1F1F24 !important; } html.dark .iq .iq-card .iq-in { background: #232329 !important; }`}</style>
    </DashboardLayout>
  );
}
