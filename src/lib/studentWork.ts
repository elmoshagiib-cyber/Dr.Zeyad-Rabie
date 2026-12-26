/** اللي على الطالب دلوقتي: واجبات متسلّمتش + امتحانات متحلّتش، بمواعيدها. */
import { supabase } from "@/lib/supabase";
import { once } from "@/lib/cached";

export type WorkItem = {
  key: string;
  kind: "homework" | "exam";
  title: string;
  course: string;
  /** آخر ميعاد (لو المدرس حدده) */
  due: string | null;
  /** الرابط الصح للصفحة */
  to: string;
  minutes?: number | null;
  questions?: number | null;
};

const DAY = 864e5;
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "النهارده" / "بكرة" / "فاضل 3 أيام" / "الميعاد عدّى" */
export function dueLabel(due: string | null | undefined): { text: string; tone: "late" | "soon" | "ok" } | null {
  if (!due) return null;
  const d = new Date(due);
  if (Number.isNaN(d.getTime())) return null;
  if (d.getTime() < Date.now()) return { text: "الميعاد عدّى", tone: "late" };
  const n = Math.round((dayStart(d) - dayStart(new Date())) / DAY);
  if (n <= 0) return { text: "آخر ميعاد النهارده", tone: "soon" };
  if (n === 1) return { text: "آخر ميعاد بكرة", tone: "soon" };
  if (n === 2) return { text: "فاضل يومين", tone: "soon" };
  if (n <= 10) return { text: `فاضل ${n} أيام`, tone: "ok" };
  return { text: d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }), tone: "ok" };
}

type Sub = { course_id: string; active: boolean; expires_at: string | null; courses?: { title?: string } | null };
/** اشتراكات الطالب: كذا جزء في الرئيسية محتاجها، فبتتجاب مرة واحدة */
export const studentSubs = (studentId: number | string): Promise<Sub[]> =>
  once(`subs:${studentId}`, async () => {
    // مفيش علاقة متسجّلة بين الجدولين في القاعدة، فاسم الكورس بيتجاب لوحده (طلبهم مع بعض كان بيترفض دايمًا)
    const { data, error } = await supabase.from("student_courses").select("course_id, active, expires_at").eq("student_id", studentId);
    if (error) throw error;
    const rows = (data || []) as Sub[], ids = [...new Set(rows.map((r) => r.course_id).filter(Boolean))];
    if (!ids.length) return rows;
    const { data: names } = await supabase.from("courses").select("id, title").in("id", ids), by = new Map((names || []).map((c) => [String(c.id), c.title as string]));
    return rows.map((r) => ({ ...r, courses: { title: by.get(String(r.course_id)) } }));
  });
export async function activeCourseIds(studentId: number | string): Promise<string[]> {
  const now = Date.now();
  return (await studentSubs(studentId)).filter((r) => r.active && (!r.expires_at || new Date(r.expires_at).getTime() > now)).map((r) => String(r.course_id));
}

/** امتحانات في كورسات الطالب ولسه محلّهاش (المتاح منها بس) */
export async function pendingExams(studentId: number | string, courseIds: string[]): Promise<WorkItem[]> {
  if (!courseIds.length) return [];
  const [{ data: items }, { data: results }] = await Promise.all([
    supabase
      .from("course_items")
      .select("id, title, is_visible, course_sections!inner(course_id, courses(title, sequential_viewing_enabled)), exams(id, title, duration, close_date, open_date, is_visible)")
      .eq("type", "quiz")
      .in("course_sections.course_id", courseIds),
    supabase.from("exam_results").select("exam_id").eq("student_id", studentId),
  ]);
  const done = new Set((results || []).map((r: any) => String(r.exam_id)));
  const now = Date.now();
  const out: WorkItem[] = [];
  (items || []).forEach((it: any) => {
    const ex = Array.isArray(it.exams) ? it.exams[0] : it.exams;
    if (!ex || it.is_visible === false || ex.is_visible === false || done.has(String(ex.id))) return;
    if (ex.close_date && new Date(ex.close_date).getTime() < now) return;
    if (ex.open_date && new Date(ex.open_date).getTime() > now) return;
    const sec = it.course_sections;
    out.push({
      key: `e${ex.id}`,
      kind: "exam",
      title: ex.title || it.title,
      course: sec?.courses?.title || "",
      due: ex.close_date || null,
      // الكورس اللي بالترتيب: يدخل من صفحة الكورس عشان ترتيب الدروس يفضل شغال
      to: sec?.courses?.sequential_viewing_enabled ? `/courses/${sec.course_id}` : `/dashboard/exams/${ex.id}`,
      minutes: ex.duration,
    });
  });
  return out;
}

export async function pendingHomeworks(studentId: number | string, courseIds: string[]): Promise<WorkItem[]> {
  if (!courseIds.length) return [];
  const [{ data: hws }, { data: subs }] = await Promise.all([
    supabase.from("homeworks").select("id, title, due_date, course_item_id, course_sections(courses(title))").in("course_id", courseIds),
    supabase.from("homework_submissions").select("homework_id").eq("student_id", studentId),
  ]);
  const list: any[] = (hws || []).filter((h: any) => h.course_item_id);
  if (!list.length) return [];
  const { data: valid } = await supabase.from("course_items").select("id").in("id", list.map((h) => h.course_item_id)).eq("type", "homework");
  const ok = new Set((valid || []).map((i: any) => String(i.id)));
  const done = new Set((subs || []).map((s: any) => String(s.homework_id)));
  return list
    .filter((h) => ok.has(String(h.course_item_id)) && !done.has(String(h.id)))
    .map((h) => ({
      key: `h${h.id}`,
      kind: "homework" as const,
      title: h.title,
      course: h.course_sections?.courses?.title || "",
      due: h.due_date || null,
      to: `/dashboard/homework/${h.course_item_id}`,
    }));
}

/** الأقرب ميعاد الأول، واللي من غير ميعاد في الآخر */
export const byDue = (a: WorkItem, b: WorkItem) =>
  (a.due ? new Date(a.due).getTime() : Infinity) - (b.due ? new Date(b.due).getTime() : Infinity) || 0;
