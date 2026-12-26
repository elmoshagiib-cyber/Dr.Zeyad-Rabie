/**
 * صفحة الواجب: كارت بنفسجي فيه الاسم والحالة أو الدرجة، وتحته الأسئلة أو رفع الحل.
 * البيانات بتتجهّز من صفحة الواجبات، فالصفحة بتفتح من غير تحميل.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { PiArrowLeftBold, PiArrowRightBold, PiCheckBold, PiClockCountdownFill, PiFilePdfFill, PiHourglassMediumFill, PiImageFill, PiPaperPlaneTiltFill, PiUploadSimpleBold, PiXBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { safeUrl } from "@/lib/safeUrl";
import { dueLabel } from "@/lib/studentWork";
import { kashida } from "@/components/ui/KTitle";
import { Quiet, QuietGo } from "@/components/ui/Quiet";
import { TeacherFace } from "@/components/ui/TeacherFace";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { EASE, Panel } from "@/features/student/desk/kit";
import { loadHw, peekHw, type HwData, type HwQuestion } from "@/features/student/homework/load";

const when = (s?: string | null) => (s ? new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(s)) : "");
const kind = (n?: string | null): "pdf" | "image" | "file" => { const e = (n || "").toLowerCase().split(".").pop() || ""; return e === "pdf" ? "pdf" : ["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(e) ? "image" : "file"; };
const deg = (n: number) => (n === 1 ? "درجة" : n === 2 ? "درجتين" : n <= 10 ? `${n} درجات` : `${n} درجة`);
const Box = ({ title, side, children }: { title: string; side?: ReactNode; children: ReactNode }) => <section className="dk-card rounded-[30px] p-5 md:rounded-[36px] md:p-8"><div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="dk-t text-[22px] font-black leading-[1.55] md:text-[26px]">{title}</h2>{side}</div>{children}</section>;

/** ملف PDF أو صورة: معاينة وتحتها زرار الفتح */
function Paper({ url, type, name }: { url: string; type: "pdf" | "image" | "file"; name?: string }) {
  const safe = safeUrl(url), I = type === "image" ? PiImageFill : PiFilePdfFill;
  return (
    <div>
      {type === "image" ? <a href={safe} target="_blank" rel="noreferrer" className="dk-in2 block overflow-hidden rounded-[22px]"><img src={safe} alt={name || "صورة الواجب"} loading="lazy" className="mx-auto max-h-[560px] w-auto max-w-full object-contain" /></a>
        : type === "pdf" ? <iframe src={safe} title={name || "ملف الواجب"} className="dk-in2 h-[420px] w-full rounded-[22px] border-0 max-md:hidden md:h-[540px]" /> : null}
      <a href={safe} target="_blank" rel="noreferrer" className="dk-in2 mt-3 flex min-h-[62px] items-center gap-3.5 rounded-[20px] px-4 py-2.5"><I size={30} className="dk-p shrink-0" /><span dir="auto" className="dk-t min-w-0 flex-1 truncate text-right text-[16.5px] font-extrabold">{name || (type === "image" ? "صورة الواجب" : "ملف الواجب")}</span><span className="dk-p shrink-0 text-[16px] font-black">افتحه</span></a>
    </div>
  );
}

/** سؤال واحد. done: بعد التسليم بيبان الصح والغلط */
function Ask({ q, i, pick, text, done, onPick, onText }: { q: HwQuestion; i: number; pick?: number; text?: string; done?: boolean; onPick?: (c: number) => void; onText?: (t: string) => void }) {
  const essay = q.type === "essay", right = pick === q.correct_answer;
  return (
    <li id={`hq-${q.id}`} className="dk-card scroll-mt-28 rounded-[30px] p-5 md:rounded-[36px] md:p-8">
      <p className="dk-m flex items-center gap-3 text-[15.5px] font-extrabold"><span>سؤال {i + 1}</span><span>{deg(Number(q.points) || 1)}</span>{done && !essay && <b className={`mr-auto flex items-center gap-1.5 font-black ${right ? "dk-good" : "dk-low"}`}>{right ? <PiCheckBold size={17} /> : <PiXBold size={16} />}{right ? "صح" : pick == null ? "ماجاوبتش" : "غلط"}</b>}</p>
      <h3 dir="auto" className="dk-t mt-1.5 whitespace-pre-wrap text-right text-[19.5px] font-black leading-[1.75] [overflow-wrap:anywhere] md:text-[23px]">{q.title}</h3>
      {q.image_url && <img src={q.image_url} alt="صورة السؤال" loading="lazy" className="mt-3 max-h-[340px] w-full rounded-[20px] bg-white object-contain" />}
      {!essay ? <div role={done ? undefined : "radiogroup"} aria-label={`اختيارات سؤال ${i + 1}`} className="mt-4 grid gap-2.5 md:grid-cols-2">
        {q.choices.map((c, k) => { const on = pick === k, ok = done && k === q.correct_answer, no = done && on && !ok; return (
          <button key={c.id} type="button" role={done ? undefined : "radio"} aria-checked={done ? undefined : on} disabled={done} onClick={() => onPick?.(k)} className={`hw-c flex min-h-[60px] items-center gap-3 rounded-[20px] px-4 py-2.5 text-right text-[17px] font-extrabold leading-[1.6] ${ok ? "hw-ok" : no ? "hw-no" : on ? "hw-on" : ""}`}>
            <span dir="auto" className="min-w-0 flex-1 text-right [overflow-wrap:anywhere]">{c.text}</span>{ok || (on && !done) ? <PiCheckBold size={21} className="shrink-0" /> : no ? <PiXBold size={20} className="shrink-0" /> : null}
          </button>); })}
      </div> : done ? <p dir="auto" className="dk-in2 dk-t mt-4 whitespace-pre-wrap rounded-[20px] px-5 py-4 text-right text-[17px] font-bold leading-[1.85]">{text?.trim() || "ماكتبتش إجابة"}</p>
        : <textarea dir="auto" value={text || ""} onChange={(e) => onText?.(e.target.value)} rows={5} aria-label={`إجابة سؤال ${i + 1}`} placeholder="اكتب إجابتك هنا" className="dk-in2 dk-t mt-4 block w-full resize-y rounded-[20px] px-5 py-4 text-right text-[17px] font-bold leading-[1.85] outline-none" />}
      {done && q.explanation && <p dir="auto" className="dk-m mt-4 whitespace-pre-wrap text-right text-[16.5px] font-bold leading-[1.85]">{q.explanation}</p>}
    </li>
  );
}

export function HomeworkDetailsPage() {
  const { id } = useParams(), navigate = useNavigate(), { user } = useApp(), sid = user?.studentId;
  const seed = (useLocation().state as { hw?: { title?: string; course?: string } } | null)?.hw;
  const [data, setData] = useState<HwData | null | undefined>(() => peekHw(id, sid)), [bad, setBad] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({}), [essays, setEssays] = useState<Record<number, string>>({});
  const [sure, setSure] = useState(false), [sending, setSending] = useState(false), [up, setUp] = useState(false), [say, setSay] = useState<{ ok: boolean; t: string } | null>(null), [over, setOver] = useState(false);
  const pdf = useRef<HTMLInputElement>(null), pic = useRef<HTMLInputElement>(null);

  // الإجابات المحفوظة من قبل كده بترجع مكانها
  const show = useCallback((d: HwData | null) => {
    setData(d);
    if (!d?.sub?.answers) return;
    const mc: Record<number, number> = {}, es: Record<number, string> = {};
    Object.entries(d.sub.answers as Record<string, any>).forEach(([k, v]) => { if (v && typeof v === "object") { if ("choiceIndex" in v && v.choiceIndex != null) mc[Number(k)] = v.choiceIndex; if ("text" in v) es[Number(k)] = v.text; } });
    setAnswers(mc); setEssays(es);
  }, []);
  const load = useCallback(async () => { if (!id || !sid) return; setBad(false); try { show(await loadHw(id, sid)); } catch (e) { console.error(e); setBad(true); } }, [id, sid, show]);
  useEffect(() => { const old = peekHw(id, sid); if (old) show(old); load(); }, [id, sid]); // eslint-disable-line react-hooks/exhaustive-deps

  const hw = data?.hw, sub = data?.sub, qs = data?.questions || [], quiz = qs.length > 0, hasEssay = qs.some((q) => q.type === "essay");
  const sent = quiz ? !!sub?.submitted_answers_at || !!sub?.answers : !!sub, graded = sent && sub?.grade != null;
  const has = (q: HwQuestion) => (q.type === "essay" ? !!(essays[q.id] || "").trim() : answers[q.id] !== undefined), n = qs.filter(has).length;
  const total = hw?.total_score || (quiz ? qs.reduce((s, q) => s + (Number(q.points) || 1), 0) : null), due = !sent && hw ? dueLabel(hw.due_date) : null;

  const submit = async () => {
    if (!hw || !sid || sending) return;
    setSending(true); setSay(null);
    try {
      const mcq = qs.filter((q) => q.type !== "essay"); let right = 0, score = 0; const pack: Record<string, any> = {};
      mcq.forEach((q) => { const s = answers[q.id]; pack[String(q.id)] = { choiceIndex: s ?? null }; if (s !== undefined && s === q.correct_answer) { right++; score += Number(q.points) || 1; } });
      qs.filter((q) => q.type === "essay").forEach((q) => { pack[String(q.id)] = { text: essays[q.id] || "" }; });
      const now = new Date().toISOString();
      // من غير أسئلة مقالية التصحيح تلقائي والدرجة بتتحط على طول
      const row: any = { homework_id: hw.id, student_id: sid, answers: pack, auto_score: score, correct_count: right, total_auto_questions: mcq.length, has_essay: hasEssay, submitted_at: now, submitted_answers_at: now, grade: hasEssay ? null : score };
      await save(row); setSure(false); await load(); document.querySelector("main.page-doodles")?.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { console.error(e); setSure(false); setSay({ ok: false, t: "الواجب ماتسلّمش، اتأكد من النت وجرّب تاني" }); } finally { setSending(false); }
  };
  const save = async (row: any) => {
    const { data: old, error: e0 } = await supabase.from("homework_submissions").select("id").eq("homework_id", hw.id).eq("student_id", sid).maybeSingle();
    if (e0) throw e0;
    const { error } = old ? await supabase.from("homework_submissions").update(row).eq("id", old.id) : await supabase.from("homework_submissions").insert(row);
    if (error) throw error;
  };
  const upload = async (file?: File | null) => {
    if (!file || !hw || !sid || up) return;
    const t = kind(file.name); if (t === "file" && !file.type.startsWith("image/")) return setSay({ ok: false, t: "الملف لازم يكون PDF أو صورة" });
    const again = !!sub; setUp(true); setSay(null);
    try {
      // الاسم العربي مرفوض في التخزين، فالملف بيترفع باسم من عندنا والاسم الأصلي بيتحفظ لوحده
      const ext = (file.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg", path = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("homework-files").upload(path, file); if (error) throw error;
      const { data: u } = supabase.storage.from("homework-files").getPublicUrl(path);
      await save({ homework_id: hw.id, student_id: sid, file_url: u.publicUrl, file_name: file.name, submitted_at: new Date().toISOString() });
      await load(); setSay({ ok: true, t: again ? "الملف الجديد وصل للمستر" : "الواجب وصل للمستر" });
    } catch (e) { console.error(e); setSay({ ok: false, t: "الملف مارفعش، اتأكد من النت وجرّب تاني" }); } finally { setUp(false); }
  };

  const title = hw?.title || seed?.title || "", course = hw?.course_sections?.courses?.title || seed?.course || "";
  const Note = say && <p role="status" className={`rounded-[20px] px-5 py-3.5 text-[16.5px] font-black leading-[1.7] ${say.ok ? "hw-ok" : "hw-no"}`}>{say.t}</p>;
  return (
    <StudentLayout>
      <div className="dk hw space-y-4 md:space-y-5">
        <button type="button" onClick={() => navigate(-1)} className="dk-chip flex h-12 items-center gap-2.5 rounded-full px-6 text-[16.5px] font-black app:hidden"><PiArrowRightBold size={18} /> رجوع</button>
        {data === null ? <Quiet title="الواجب ده مش موجود" text="ممكن المستر يكون شاله"><QuietGo onClick={() => navigate("/dashboard/homework")}>كل الواجبات</QuietGo></Quiet>
          : bad && !data ? <Quiet title="الواجب مافتحش" text="اتأكد من النت وجرّب تاني"><QuietGo onClick={load}>جرّب تاني</QuietGo></Quiet>
          : <>
            <Panel className="px-5 py-6 md:px-9 md:py-8 lg:px-11">
              <div className="flex min-h-[112px] items-center justify-between gap-5 max-md:flex-col max-md:items-start">
                <div className="min-w-0 flex-1"><h1 className="text-[clamp(28px,3.6vw,50px)] font-black leading-[1.45] [overflow-wrap:anywhere]">{title}</h1><p className="text-[17px] font-bold leading-[1.75] md:text-[19px]">{[course, hw && quiz && `${qs.length === 1 ? "سؤال واحد" : qs.length === 2 ? "سؤالين" : qs.length <= 10 ? `${qs.length} أسئلة` : `${qs.length} سؤال`}`, hw && !graded && total && `من ${deg(Number(total))}`].filter(Boolean).join("، ")}</p></div>
                {hw && (graded ? <div className="shrink-0 md:text-center"><b className="block text-[clamp(54px,6.4vw,92px)] font-black leading-[1.15] tabular-nums text-[#EACD2C]"><bdi dir="ltr">{sub.grade}{total ? <small className="text-[.45em] text-white"> / {total}</small> : null}</bdi></b><span className="text-[16.5px] font-extrabold">درجتك</span></div>
                  : <span className={`flex h-[52px] shrink-0 items-center gap-2.5 rounded-full px-6 text-[17px] font-black ${sent ? "bg-white text-[#17112B]" : "bg-[#EACD2C] text-[#17112B]"}`}>{sent ? <PiHourglassMediumFill size={21} /> : <PiClockCountdownFill size={21} />}{sent ? "مستني التصحيح" : due?.text || "لسه عليك"}</span>)}
              </div>
            </Panel>
            {hw && <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="space-y-4 md:space-y-5">
              {hw.description && <p dir="auto" className="dk-t whitespace-pre-line px-2 text-right text-[17px] font-bold leading-[1.9] md:text-[18.5px]">{hw.description}</p>}
              {sub?.feedback && <section className="dk-card flex items-start gap-4 rounded-[30px] p-5 md:rounded-[36px] md:p-7"><TeacherFace size={56} /><div className="min-w-0 flex-1"><b className="dk-m block text-[15.5px] font-extrabold">رد المستر</b><p dir="auto" className="dk-t whitespace-pre-wrap text-right text-[18px] font-bold leading-[1.85]">{sub.feedback}</p></div></section>}
              {(hw.attachment_pdf || hw.attachment_image) && <Box title="ورق الواجب"><div className="space-y-4">{hw.attachment_pdf && <Paper url={hw.attachment_pdf} type="pdf" />}{hw.attachment_image && <Paper url={hw.attachment_image} type="image" />}</div></Box>}

              {quiz ? <div className={`grid items-start gap-4 md:gap-5 ${sent ? "" : "xl:grid-cols-[minmax(0,1fr)_300px]"}`}>
                <ol className="space-y-4 md:space-y-5">{qs.map((q, i) => <Ask key={q.id} q={q} i={i} pick={answers[q.id]} text={essays[q.id]} done={sent} onPick={(c) => setAnswers((a) => ({ ...a, [q.id]: c }))} onText={(t) => setEssays((a) => ({ ...a, [q.id]: t }))} />)}</ol>
                {!sent && <aside className="dk-card sticky top-0 rounded-[30px] p-5 max-xl:static md:rounded-[36px] md:p-6">
                  <b className="dk-t block text-[21px] font-black leading-[1.6]">جاوبت {n} من {qs.length}</b>
                  <div className="mt-3 flex flex-wrap gap-2">{qs.map((q, i) => <button key={q.id} type="button" aria-label={`سؤال ${i + 1}${has(q) ? "، جاوبته" : ""}`} onClick={() => document.getElementById(`hq-${q.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" })} className={`h-11 w-11 rounded-[14px] text-[16.5px] font-black tabular-nums ${has(q) ? "hw-on" : "dk-in2 dk-m"}`}>{i + 1}</button>)}</div>
                  <button type="button" disabled={!n || sending} onClick={() => (n < qs.length ? setSure(true) : submit())} className="dk-btn dk-press mt-5 flex h-[58px] w-full items-center justify-center gap-2.5 rounded-full text-[18px] font-black disabled:opacity-45"><PiPaperPlaneTiltFill size={21} /> {sending ? "بيتسلّم" : "سلّم الواجب"}</button>
                </aside>}
              </div> : <>
                {sub?.file_url && <Box title="حلّك" side={sub.submitted_at && <span className="dk-m text-[15.5px] font-bold">{when(sub.submitted_at)}</span>}><Paper url={sub.file_url} type={kind(sub.file_name)} name={sub.file_name} /></Box>}
                {hw.allow_file_upload && !graded ? <section onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files?.[0]); }} className={`hw-up rounded-[30px] px-5 py-8 text-center md:rounded-[36px] md:py-12 ${over ? "hw-over" : ""}`}>
                  <span className="mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-[26px] bg-[#EACD2C] text-[#17112B]"><PiUploadSimpleBold size={36} className={up ? "animate-bounce" : ""} /></span>
                  <h2 className="dk-t mt-4 text-[clamp(24px,2.6vw,32px)] font-black leading-[1.55]">{up ? "حلّك بيترفع" : sub ? <>عايز {kashida("تغيّره", 1)}؟</> : <>ارفع {kashida("حلّك", 1)}</>}</h2>
                  <p className="dk-m text-[16.5px] font-bold leading-[1.8]">{up ? "استنى ثواني ومتقفلش الصفحة" : sub ? "تقدر ترفع ملف تاني لحد ما المستر يصحّح" : <>صوّر الورقة أو ارفع ملف PDF<span className="hidden md:inline">، أو اسحبه هنا</span></>}</p>
                  <div className="mx-auto mt-5 flex max-w-[440px] gap-2.5">
                    <button type="button" disabled={up} onClick={() => pic.current?.click()} className="dk-btn dk-press flex h-[58px] flex-1 items-center justify-center gap-2.5 rounded-full text-[17.5px] font-black disabled:opacity-45"><PiImageFill size={23} /> صورة</button>
                    <button type="button" disabled={up} onClick={() => pdf.current?.click()} className="hw-b2 dk-press flex h-[58px] flex-1 items-center justify-center gap-2.5 rounded-full text-[17.5px] font-black disabled:opacity-45"><PiFilePdfFill size={23} /> ملف PDF</button>
                  </div>
                  <input ref={pdf} type="file" accept=".pdf,application/pdf" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} /><input ref={pic} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
                </section> : !sub && <Quiet small title="الواجب ده مش بيترفع هنا" text="حلّه في الكشكول والمستر هيتابعه معاك" />}
              </>}
              {Note}
              {sent && <button type="button" onClick={() => navigate("/dashboard/homework")} className="dk-chip mx-auto flex h-[54px] items-center gap-2.5 rounded-full px-8 text-[17px] font-black">باقي الواجبات <PiArrowLeftBold size={17} /></button>}
            </motion.div>}
          </>}
      </div>
      <AnimatePresence>{sure && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSure(false)} className="dk fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-3 md:items-center">
        <motion.div role="dialog" aria-modal="true" aria-label="تأكيد التسليم" initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ duration: 0.28, ease: EASE }} onClick={(e) => e.stopPropagation()} className="hw-sure w-full max-w-[440px] rounded-[34px] p-6 text-center md:p-8">
          <b className="dk-t block text-[24px] font-black leading-[1.6]">فاضل {qs.length - n === 1 ? "سؤال" : qs.length - n === 2 ? "سؤالين" : `${qs.length - n} أسئلة`} من غير إجابة</b><p className="dk-m text-[16.5px] font-bold leading-[1.8]">بعد التسليم مش هتقدر تغيّر إجاباتك</p>
          <div className="mt-5 flex gap-2.5"><button type="button" onClick={() => setSure(false)} className="dk-btn h-[56px] flex-1 rounded-full text-[17px] font-black">كمّل الحل</button><button type="button" disabled={sending} onClick={submit} className="dk-chip h-[56px] flex-1 rounded-full text-[17px] font-black">{sending ? "بيتسلّم" : "سلّم كده"}</button></div>
        </motion.div></motion.div>}</AnimatePresence>
      <style>{`
        .hw-c { background: #FFFFFF; color: #14101F; transition: background-color .2s, color .2s; } html.dark .hw-c { background: #232328; color: #F5F5F7; } @media (hover: hover) { .hw-c:enabled:not(.hw-on):hover { background: #E8E8EB; } html.dark .hw-c:enabled:not(.hw-on):hover { background: #2E2E34; } } .hw-c:disabled { cursor: default !important; }
        .hw .hw-on { background: #6323E6; color: #FFFFFF; } html.dark .hw .hw-on { background: #EACD2C; color: #17112B; } .hw .hw-ok { background: #15803D; color: #FFFFFF; } .hw .hw-no { background: #C0362C; color: #FFFFFF; }
        .hw-up { border: 2.5px dashed #CFCFD6; transition: background-color .2s, border-color .2s; } html.dark .hw-up { border-color: #36363D; } .hw-up.hw-over { border-color: #6323E6; background: #F5F5F6; } html.dark .hw-up.hw-over { border-color: #EACD2C; background: #151518; }
        .hw-b2 { background: #EFEFF1; color: #14101F; } html.dark .hw-b2 { background: #232328; color: #F5F5F7; } .hw-sure { background: #FFFFFF; } html.dark .hw-sure { background: #17171B; } .hw textarea:focus { box-shadow: 0 0 0 2.5px #6323E6; } html.dark .hw textarea:focus { box-shadow: 0 0 0 2.5px #EACD2C; }
      `}</style>
    </StudentLayout>
  );
}
