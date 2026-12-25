/** تصحيح الواجبات: التسليمات على الجنب والإجابة قدامك. تحفظ الدرجة وينقلك للي بعده */
import { pushDone } from "@/features/live/store";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowRightBold, PiArrowSquareOutBold, PiCheckBold, PiFilePdfFill, PiImageFill, PiTextAlignRightBold, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { pages, useStudents } from "@/features/instructor/layout/students";
import { refreshToFix } from "@/features/instructor/layout/toFix";
import { ago, Av, Bones, Btn, Card, Chips, Empty, Fail, few, GRADES, num, Page, Pick, Search, shortG, Stats, Tag } from "@/features/instructor/ui/kit";

type S = { id: number; homework_id: number; student_id: number; text_answer: string | null; file_url: string | null; file_name: string | null; grade: number | null; feedback: string | null; submitted_at: string; answers: Record<string, unknown> | null; auto_score: number | null; correct_count: number | null; total_auto_questions: number | null; homeworks?: { title: string; total_score: number | null; courses?: { grade?: string; title?: string } | null } | null };
type Q = { id: number; title: string; points: number; correct_text: string | null; image_url: string | null };
const done = (s: S) => s.grade !== null && s.grade !== undefined, full = (s: S) => Number(s.homeworks?.total_score) || 10;
const kind = (s: S) => { const u = `${s.file_name || ""} ${s.file_url || ""}`.toLowerCase(); return s.file_url ? (u.includes(".pdf") ? "pdf" : /\.(jpe?g|png|gif|webp|heic)/.test(u) ? "image" : "file") : s.text_answer ? "text" : "none"; };
const say = (a: unknown) => (a === null || a === undefined || a === "" ? "" : typeof a === "object" ? String((a as { text?: string; answer?: string }).text ?? (a as { answer?: string }).answer ?? "") : String(a));

export function InstructorHomeworkSubmissions() {
  const go = useNavigate(), [url, setUrl] = useSearchParams(), all = useStudents();
  const [rows, setRows] = useState<S[] | null>(null), [bad, setBad] = useState(false), [q, setQ] = useState(""), [tab, setTab] = useState<"todo" | "done">("todo"), [hw, setHw] = useState(""), [grade, setGrade] = useState(""), [show, setShow] = useState(40);
  const at = Number(url.get("s")) || 0, open = useCallback((id: number) => setUrl(id ? { s: String(id) } : {}, { replace: true }), [setUrl]);
  const load = useCallback(() => pages<S>((a, b) => supabase.from("homework_submissions").select("*, homeworks(*, courses(grade, title))").order("submitted_at", { ascending: false }).order("id").range(a, b)).then((x) => { setRows(x); setBad(false); }, () => setBad(true)), []);
  useEffect(() => { load(); }, [load]);
  const names = useMemo(() => new Map((all || []).map((s) => [s.id, s])), [all]);
  const base = (rows || []).filter((s) => (!hw || String(s.homework_id) === hw) && (!grade || s.homeworks?.courses?.grade === grade) && (!q.trim() || (names.get(Number(s.student_id))?.full_name || "").includes(q.trim())));
  const list = base.filter((s) => done(s) === (tab === "done")), cur = (rows || []).find((s) => s.id === at), marked = (rows || []).filter(done), avg = marked.length ? Math.round(marked.reduce((n, s) => n + (Number(s.grade) / full(s)) * 100, 0) / marked.length) : null;
  const hws = [...new Map((rows || []).map((s) => [String(s.homework_id), s.homeworks?.title || "واجب"]))] as [string, string][];
  // على الشاشة الكبيرة أول واحد مستني بيتفتح لوحده
  useEffect(() => { if (!rows) return; if (cur) { if (!list.some((s) => s.id === cur.id) && done(cur) !== (tab === "done")) setTab(done(cur) ? "done" : "todo"); } else if (window.innerWidth >= 1024 && list[0]) open(list[0].id); }, [rows, tab, hw, grade]); // eslint-disable-line react-hooks/exhaustive-deps
  const saved = (id: number, g: number, f: string) => {
    const i = list.findIndex((s) => s.id === id), next = tab === "todo" ? list[i + 1] || list[i - 1] : null;
    setRows((r) => (r || []).map((s) => (s.id === id ? { ...s, grade: g, feedback: f } : s))); refreshToFix();
    if (tab === "todo") { if (next) open(next.id); else { open(0); toast.success("خلصت كل الواجبات"); } }
  };
  if (bad) return <Page title="تصحيح الواجبات"><Card><Fail again={load} /></Card></Page>;
  if (rows && !rows.length) return <Page title="تصحيح الواجبات"><Card><Empty t="لسه محدش سلّم واجب" s="أول ما طالب يسلّم هتلاقي إجابته هنا، وهيظهرلك العدد في القايمة"><Btn tone="pri" onClick={() => go("/instructor/courses")}>ضيف واجب لكورس</Btn></Empty></Card></Page>;
  const Icon = { pdf: PiFilePdfFill, image: PiImageFill, text: PiTextAlignRightBold, file: PiFilePdfFill, none: PiTextAlignRightBold };
  return (
    <Page title="تصحيح الواجبات">
      <div className={cur ? "max-lg:hidden" : ""}><Stats busy={!rows} items={[{ k: "مستني تصحيح", v: num((rows || []).length - marked.length), hot: (rows || []).length > marked.length }, { k: "اتصحح", v: num(marked.length) }, { k: "متوسط الدرجات", v: avg === null ? "لسه" : `${avg}%` }]} /></div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card className={`lg:sticky lg:top-0 ${cur ? "max-lg:hidden" : ""}`}>
          <Chips value={tab} onChange={(v) => { setTab(v); open(0); }} items={[["todo", "مستني", base.filter((s) => !done(s)).length], ["done", "اتصحح", base.filter(done).length]]} />
          <div className="mt-3 grid gap-2"><Search value={q} onChange={setQ} ph="اسم الطالب" />{hws.length > 1 && <Pick label="الواجب" value={hw} onChange={setHw} items={[["", "كل الواجبات"], ...hws]} />}{new Set((rows || []).map((s) => s.homeworks?.courses?.grade)).size > 1 && <Pick label="الصف" value={grade} onChange={setGrade} items={[["", "كل الصفوف"], ...GRADES.map((g) => [g, shortG(g)] as [string, string])]} />}</div>
          <ul className="mt-3 space-y-1.5 lg:max-h-[52vh] lg:overflow-y-auto">{!rows ? <Bones n={4} h={68} /> : list.slice(0, show).map((s) => { const st = names.get(Number(s.student_id)), I = Icon[kind(s)], on = s.id === at; return <li key={s.id}><button type="button" aria-pressed={on} onClick={() => open(s.id)} className={`flex min-h-[66px] w-full items-center gap-3 rounded-[20px] px-3 py-2 text-right ${on ? "bg-[#6323E6] text-white" : "ip-in"}`}><Av name={st?.full_name} pic={st?.avatar_url} size={42} /><span className="min-w-0 flex-1"><b className="block truncate text-[16px] font-black leading-[1.55]">{st?.full_name || "طالب"}</b><span className={`block truncate text-[14.500px] font-bold ${on ? "" : "is-m"}`}>{s.homeworks?.title || "واجب"}، {ago(s.submitted_at)}</span></span>{done(s) ? <b className="shrink-0 text-[15px] font-black tabular-nums">{s.grade}/{full(s)}</b> : <I size={20} className="shrink-0 opacity-70" />}</button></li>; })}</ul>
          {rows && !list.length && <Empty t={tab === "todo" ? "مفيش حاجة مستنية" : "لسه مصححتش حاجة"} />}{list.length > show && <Btn className="mt-2 w-full" onClick={() => setShow(show + 40)}>كمان</Btn>}
        </Card>
        {cur ? <Paper key={cur.id} s={cur} name={names.get(Number(cur.student_id))?.full_name || "طالب"} back={() => open(0)} saved={saved} more={tab === "todo" && list.length > 1} profile={() => go(`/instructor/students/${cur.student_id}`)} /> : <Card className="max-lg:hidden"><Empty t="اختار تسليم من القايمة" /></Card>}
      </div>
    </Page>
  );
}

function Paper({ s, name, back, saved, more, profile }: { s: S; name: string; back: () => void; saved: (id: number, g: number, f: string) => void; more: boolean; profile: () => void }) {
  const [qs, setQs] = useState<Q[] | null>(null), [g, setG] = useState(done(s) ? String(s.grade) : s.auto_score ? String(s.auto_score) : ""), [f, setF] = useState(s.feedback || ""), [busy, setBusy] = useState(false), [big, setBig] = useState(""), top = useRef<HTMLDivElement>(null);
  const max = full(s), v = Number(g), ok = g !== "" && !Number.isNaN(v) && v >= 0 && v <= max, k = kind(s), auto = Number(s.total_auto_questions || 0);
  useEffect(() => { if (!s.answers) return setQs([]); supabase.from("homework_questions").select("id, title, points, correct_text, image_url").eq("homework_id", s.homework_id).eq("type", "essay").order("sort_order").then(({ data }) => setQs((data || []) as Q[])); }, [s]);
  useEffect(() => { document.querySelector(".is-main")?.scrollTo({ top: 0 }); }, []);
  useEffect(() => { if (!big) return; const x = (e: KeyboardEvent) => e.key === "Escape" && setBig(""); window.addEventListener("keydown", x); return () => window.removeEventListener("keydown", x); }, [big]);
  const save = async () => {
    if (!ok || busy) return; setBusy(true);
    const { data, error } = await supabase.from("homework_submissions").update({ grade: v, feedback: f.trim() || null, status: "graded", graded_at: new Date().toISOString() }).eq("id", s.id).select("id");
    setBusy(false); if (error || !data?.length) return void toast.error("الدرجة ماتحفظتش، جرّب تاني"); pushDone("grade", s.id); toast.success(`${name.split(" ")[0]} خد ${v} من ${max}`); saved(s.id, v, f.trim());
  };
  const quick = [...new Set([max, Math.round(max * 0.9), Math.round(max * 0.75), Math.round(max * 0.5), 0])];
  return (
    <div ref={top} className="space-y-4">
      <Card><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><button type="button" onClick={back} aria-label="ارجع للقايمة" className="ip-in flex h-11 w-11 shrink-0 items-center justify-center rounded-full lg:hidden"><PiArrowRightBold size={19} /></button><span className="min-w-0"><button type="button" onClick={profile} className="block max-w-full truncate text-right text-[21px] font-black leading-[1.5] underline-offset-4 hover:underline">{name}</button><span className="is-m block truncate text-[15.500px] font-bold">{s.homeworks?.title}، سلّمه {ago(s.submitted_at)}</span></span></div>{done(s) && <Tag tone="good">خد {s.grade} من {max}</Tag>}</div></Card>
      <Card title="إجابته"><div className="space-y-3">
        {auto > 0 && <div className="ip-in flex items-center justify-between gap-3 rounded-[20px] p-4"><b className="text-[16.500px] font-black">أسئلة الاختيارات</b><span className="text-[16px] font-bold">صح في <b className="font-black tabular-nums">{s.correct_count || 0}</b> من {auto}، يعني <b className="font-black tabular-nums">{s.auto_score ?? 0}</b> درجة</span></div>}
        {!qs ? <Bones n={2} h={90} /> : qs.map((q, i) => <div key={q.id} className="ip-in rounded-[20px] p-4"><div className="flex items-start justify-between gap-3"><b className="text-[17px] font-black leading-[1.7]">{i + 1}. {q.title}</b><Tag>{few(q.points || 0, "درجة", "درجتين", "درجات", "درجة")}</Tag></div>{q.image_url && <img src={q.image_url} alt="" className="mt-2 max-h-[220px] rounded-[14px]" />}<p className={`mt-2 whitespace-pre-wrap rounded-[15px] p-3.5 text-[17px] font-bold leading-[1.9] ${say(s.answers?.[q.id]) ? "ip-card" : "is-m ip-card"}`}>{say(s.answers?.[q.id]) || "ساب السؤال فاضي"}</p>{q.correct_text && <p className="ip-good mt-2 text-[16px] font-bold leading-[1.8]">الإجابة النموذجية: {q.correct_text}</p>}</div>)}
        {s.text_answer && <p className="ip-in whitespace-pre-wrap rounded-[20px] p-4 text-[17px] font-bold leading-[1.95]">{s.text_answer}</p>}
        {s.file_url && (k === "image" ? <button type="button" onClick={() => setBig(s.file_url!)} aria-label="كبّر الصورة" className="ip-in block w-full overflow-hidden rounded-[20px] p-2"><img src={s.file_url} alt="إجابة الطالب" className="mx-auto max-h-[70vh] rounded-[14px] object-contain" /></button> : <>{k === "pdf" && <iframe title="ملف الإجابة" src={s.file_url} className="ip-in h-[70vh] w-full rounded-[20px] max-md:hidden" />}<Btn href={s.file_url} I={PiArrowSquareOutBold}>افتح {s.file_name || "الملف"}</Btn></>)}
        {qs && !qs.length && !auto && !s.text_answer && !s.file_url && <Empty t="التسليم فاضي" s="الطالب سلّم من غير ما يكتب إجابة" />}
      </div></Card>
      <form onSubmit={(e) => { e.preventDefault(); save(); }}><Card title="الدرجة" side={<span className="is-m text-[15.500px] font-bold">من {max}</span>}><div className="flex flex-wrap items-center gap-2"><input inputMode="decimal" value={g} onChange={(e) => setG(e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^\d.]/g, "").slice(0, 5))} aria-label="الدرجة" placeholder="0" className="ip-inp !w-[110px] text-center !text-[24px] !font-black" />{quick.map((x) => <button key={x} type="button" onClick={() => setG(String(x))} className={`h-[50px] min-w-[54px] rounded-[17px] px-3 text-[17px] font-black tabular-nums ${g === String(x) ? "bg-[#EACD2C] text-[#17112B]" : "ip-in"}`}>{x}</button>)}</div>{g !== "" && !ok && <p className="ip-hot mt-2 text-[15px] font-extrabold">الدرجة من 0 لـ {max}</p>}
        <textarea value={f} onChange={(e) => setF(e.target.value)} rows={3} maxLength={600} placeholder="ملاحظة للطالب لو عايز" aria-label="ملاحظة للطالب" className="ip-inp mt-3" /><Btn tone="pri" type="submit" I={PiCheckBold} disabled={!ok || busy} className="mt-3 w-full !h-[54px]">{busy ? "بنحفظ" : more ? "احفظ وهات اللي بعده" : "احفظ الدرجة"}</Btn></Card></form>
      <AnimatePresence>{big && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBig("")} className="fixed inset-0 z-[120] flex items-center justify-center overflow-auto bg-[#000000]/90 p-4"><img src={big} alt="إجابة الطالب" className="max-h-full max-w-full object-contain" /><button type="button" aria-label="اقفل" className="absolute left-5 top-5 flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white"><PiXBold size={20} /></button></motion.div>}</AnimatePresence>
    </div>
  );
}
