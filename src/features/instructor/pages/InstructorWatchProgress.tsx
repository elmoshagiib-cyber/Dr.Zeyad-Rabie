/** متابعة المشاهدة: مين ماشي ومين واقف في كل كورس، وأنهي حصة الطلاب بيقفوا عندها */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { PiCopyBold, PiDownloadSimpleBold, PiUserBold, PiUsersBold, PiWhatsappLogoBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { match, pages, useStudents } from "@/features/instructor/layout/students";
import { DAY, live, useCore } from "@/features/instructor/ui/data";
import { ago, Bar, Btn, Card, dmy, Empty, Fail, few, num, Page, pc, Pick, saveCsv, Search, shortG, Stats, students as stu, Table, Tag, wa, Who } from "@/features/instructor/ui/kit";

type R = { enrollment_id: number; student_id: number; full_name: string; phone: string | null; course_id: string; course_title: string; enrolled_at: string; total_lessons: number; completed_lessons: number; completion_percentage: number; bypassed_count: number; last_watched_at: string | null };
type Row = R & { v: number; off: number; st: F };
type F = "going" | "away" | "never" | "done";
const NAME: Record<F, [string, "good" | "warn" | "bad" | "pri"]> = { going: ["ماشي", "pri"], away: ["واقف", "warn"], never: ["مابدأش", "bad"], done: ["خلّص", "good"] };

export function InstructorWatchProgress() {
  const go = useNavigate(), [url, setUrl] = useSearchParams(), all = useStudents(), { d } = useCore();
  const [rows, setRows] = useState<R[] | null>(null), [vids, setVids] = useState<{ id: string; title: string; course: string }[]>([]), [bad, setBad] = useState(false), [q, setQ] = useState("");
  const f = (url.get("f") || "") as F | "", course = url.get("c") || "", put = (k: string, v: string) => { const p = new URLSearchParams(url); if (v) p.set(k, v); else p.delete(k); setUrl(p, { replace: true }); };
  const load = useCallback(() => pages<R>((a, b) => supabase.from("instructor_progress_view").select("*").order("enrolled_at", { ascending: false }).order("enrollment_id").range(a, b)).then((x) => { setRows(x); setBad(false); }, () => setBad(true)), []);
  useEffect(() => { load(); supabase.from("course_items").select("id, title, sort_order, course_sections(course_id, sort_order)").eq("type", "video").then(({ data }) => setVids(((data || []) as any[]).filter((x) => x.course_sections).sort((a, b) => (a.course_sections.sort_order || 0) - (b.course_sections.sort_order || 0) || (a.sort_order || 0) - (b.sort_order || 0)).map((x) => ({ id: x.id, title: x.title, course: x.course_sections.course_id })))); }, [load]); // eslint-disable-line @typescript-eslint/no-explicit-any
  const list = useMemo<Row[]>(() => {
    const sum = new Map<string, number>(); d?.prog.forEach((p) => { const k = `${p.student_id}:${p.course_id}`; sum.set(k, (sum.get(k) || 0) + Math.min(100, p.progress_percent)); });
    // نسبة المشاهدة الفعلية، مش الحصص اللي خلصت بس، فاللي في نص الحصة مايبانش صفر
    return (rows || []).map((r) => { const real = r.total_lessons ? (sum.get(`${r.student_id}:${r.course_id}`) || 0) / r.total_lessons : 0, v = Math.round(Math.max(real, Number(r.completion_percentage || 0))), off = Math.floor((Date.now() - +new Date(r.last_watched_at || r.enrolled_at)) / DAY); return { ...r, v, off, st: Number(r.completion_percentage) >= 100 ? "done" : !r.last_watched_at && !v ? "never" : off >= 5 ? "away" : "going" }; });
  }, [rows, d]);
  const base = list.filter((r) => !course || r.course_id === course), show = base.filter((r) => (!f || r.st === f) && (!q.trim() || match({ full_name: r.full_name, phone: r.phone || "" }, q))), n = (k: F) => base.filter((r) => r.st === k).length;
  const steps = useMemo(() => { const c = course || (d?.courses || []).filter((x) => vids.filter((v) => v.course === x.id).length > 1).map((x) => ({ x: x.id, n: list.filter((r) => r.course_id === x.id).length })).sort((a, b) => b.n - a.n)[0]?.x, ls = vids.filter((v) => v.course === c), on = new Set((d?.subs || []).filter((s) => s.course_id === c && live(s)).map((s) => s.student_id)); return { c, n: on.size, ls: ls.map((l) => { const p = (d?.prog || []).filter((x) => x.lesson_id === l.id && on.has(x.student_id)); return { ...l, open: p.length, end: p.filter((x) => x.is_completed || x.progress_percent >= 85).length }; }) }; }, [course, d, vids, list]);
  const say = (r: Row) => { const a = r.full_name.trim().split(" ")[0]; return { never: `السلام عليكم ${a}، إنت مشترك في «${r.course_title.trim()}» ولسه مابدأتش. لو فيه مشكلة في الدخول قولي.`, away: `السلام عليكم ${a}، بقالك ${few(r.off, "يوم", "يومين", "أيام", "يوم")} مافتحتش «${r.course_title.trim()}». كمّل قبل ما الدروس تتراكم.`, going: `السلام عليكم ${a}، ماشي كويس في «${r.course_title.trim()}». كمّل كده.`, done: `برافو يا ${a}، خلّصت «${r.course_title.trim()}» كله.` }[r.st]; };
  const parent = (r: Row) => all?.find((s) => s.id === r.student_id)?.parent_phone;
  if (bad) return <Page title="متابعة المشاهدة"><Card><Fail again={load} /></Card></Page>;
  const stat = (k: F | "", t: string, s?: string, hot?: boolean) => ({ k: t, v: num(k ? n(k) : base.length), s, on: f === k, go: () => put("f", k), hot: hot && !!k && n(k) > 0 && f !== k });
  return (
    <Page title="متابعة المشاهدة" side={<><Btn I={PiCopyBold} disabled={!show.length} onClick={() => navigator.clipboard.writeText(show.map((r) => r.phone).filter(Boolean).join("\n")).then(() => toast.success("الأرقام اتنسخت"))}>انسخ الأرقام</Btn><Btn I={PiDownloadSimpleBold} disabled={!show.length} onClick={() => saveCsv("المشاهدة", ["الطالب", "الموبايل", "الكورس", "خلّص", "من", "المشاهدة %", "الحالة", "آخر مشاهدة"], show.map((r) => [r.full_name, r.phone || "", r.course_title.trim(), r.completed_lessons, r.total_lessons, r.v, NAME[r.st][0], r.last_watched_at ? dmy(r.last_watched_at, true) : ""]))}>إكسل</Btn></>}>
      <Stats busy={!rows} items={[stat("", "الكل", base.length ? `متوسط المشاهدة ${pc(Math.round(base.reduce((a, r) => a + r.v, 0) / base.length))}` : undefined), stat("going", "ماشيين"), stat("away", "واقفين", "من 5 أيام أو أكتر", true), stat("never", "مابدأوش", "ولا حصة", true), stat("done", "خلّصوا")]} />
      {steps.ls.length > 1 && steps.n > 0 && <Card title="بيقفوا فين؟" side={<span className="is-m max-w-full truncate text-[15px] font-bold">{d?.courses.find((x) => x.id === steps.c)?.title}، {stu(steps.n)}</span>}><ol className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">{steps.ls.map((l, i) => { const p = Math.round((l.end / steps.n) * 100), o = Math.round((l.open / steps.n) * 100); return <li key={l.id} className="ip-in w-[176px] shrink-0 rounded-[20px] p-3.5"><div className="relative flex h-[84px] items-end overflow-hidden rounded-[14px]" style={{ background: "var(--card)" }}><i className="absolute inset-x-0 bottom-0 block bg-[#EACD2C]" style={{ height: `${o}%` }} /><i className="absolute inset-x-0 bottom-0 block bg-[#6323E6]" style={{ height: `${p}%` }} /><b className="absolute right-2.5 top-1.5 rounded-full bg-[#FFFFFF] px-2 text-[14px] font-black tabular-nums text-[#17112B]">{i + 1}</b></div><b className="mt-2 block truncate text-[15.500px] font-black leading-[1.6]" title={l.title}>{l.title}</b><span className="is-m block text-[14px] font-bold leading-[1.6]">فتحها {l.open}، كمّلها {l.end}</span></li>; })}</ol><p className="is-m mt-2 flex flex-wrap gap-x-5 text-[14.500px] font-bold"><span className="flex items-center gap-2"><i className="block h-3 w-3 rounded-full bg-[#EACD2C]" /> فتحوها</span><span className="flex items-center gap-2"><i className="block h-3 w-3 rounded-full bg-[#6323E6]" /> كمّلوها</span></p></Card>}
      <Card>
        <div className="mb-4 flex flex-wrap gap-2.5"><Search value={q} onChange={setQ} ph="الاسم أو الموبايل" className="min-w-[220px] flex-1 max-md:basis-full" /><Pick label="الكورس" value={course} onChange={(v) => put("c", v)} items={[["", "كل الكورسات"], ...(d?.courses || []).map((c) => [c.id, c.title] as [string, string])]} className="max-w-[260px] max-md:max-w-none max-md:flex-1" /></div>
        <Table busy={!rows} rows={show} id={(r) => r.enrollment_id} go={(r) => go(`/instructor/students/${r.student_id}`)} size={15} empty={<Empty t={rows?.length ? "محدش هنا" : "لسه مفيش مشتركين"} />}
          cols={[
            { h: "الطالب", w: "minmax(170px,1.5fr)", by: (r) => r.full_name, cell: (r) => <Who name={r.full_name} pic={all?.find((s) => s.id === r.student_id)?.avatar_url} sub={shortG(all?.find((s) => s.id === r.student_id)?.grade)} /> },
            { h: "الكورس", w: "minmax(120px,1.1fr)", min: "lg", sm: "bit", by: (r) => r.course_title, cell: (r) => <span className="block truncate">{r.course_title}</span> },
            { h: "المشاهدة", w: "minmax(140px,1.2fr)", sm: "row", by: (r) => r.v, cell: (r) => <span className="flex items-center gap-2.5 max-md:w-[180px]"><span className="min-w-0 flex-1"><Bar v={r.v} tone={r.st === "done" ? "good" : undefined} /></span><b className="w-[44px] shrink-0 text-left font-black tabular-nums">{r.v}%</b></span> },
            { h: "الحالة", w: "92px", sm: "end", by: (r) => r.st, cell: (r) => <Tag tone={NAME[r.st][1]}>{NAME[r.st][0]}</Tag> },
            { h: "آخر مشاهدة", w: "minmax(100px,.9fr)", min: "lg", sm: "bit", by: (r) => +new Date(r.last_watched_at || 0), cell: (r) => <span className={r.last_watched_at ? "" : "is-m"}>{r.last_watched_at ? ago(r.last_watched_at) : "ولا مرة"}</span> },
          ]}
          acts={[{ t: "واتساب الطالب", I: PiWhatsappLogoBold, if: (r) => !!r.phone, go: (r) => window.open(wa(r.phone!, say(r)), "_blank") }, { t: "واتساب ولي الأمر", I: PiUsersBold, if: (r) => !!parent(r), go: (r) => window.open(wa(parent(r)!, `السلام عليكم، بخصوص ${r.full_name}: شاف ${pc(r.v)} من حصص «${r.course_title.trim()}»${r.last_watched_at ? `، وآخر مرة فتح المنصة ${ago(r.last_watched_at)}` : "، ولسه مابدأش"}.`), "_blank") }, { t: "افتح ملفه", I: PiUserBold, go: (r) => go(`/instructor/students/${r.student_id}`) }]} />
      </Card>
    </Page>
  );
}
