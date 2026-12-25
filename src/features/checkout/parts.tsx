/** بيانات الاشتراك: الكورس والطالب ورسالة الواتساب الجاهزة */
import { supabase } from "@/lib/supabase";
import type { Receipt } from "@/features/receipt/draw";

export const PHONE = "201109414585";
export type Course = { id: string; title: string; thumbnail: string | null; cover_image: string | null; grade: string | null; price: number | null; is_free: boolean | null };
export type Student = { name: string; phone: string; grade: string; center: boolean };
export type Order = { course: Course; student: Student; no: string; owned: boolean; /** اللي هيدفعه فعلًا. null = سعر السنتر لسه متحددش */ due: number | null; studentId?: number };

/** null = الكورس مش موجود */
export async function loadOrder(courseId: string, user: { studentId?: number; name: string; phone?: string; grade?: string; gradeLabel?: string; studyType?: string; code?: string }): Promise<Order | null> {
  const [c, s, mine, cp] = await Promise.all([
    supabase.from("courses").select("id, title, thumbnail, cover_image, grade, price, is_free").eq("id", courseId).maybeSingle(),
    supabase.from("students").select("full_name, phone, grade, type").eq("id", user.studentId).maybeSingle(),
    supabase.from("student_courses").select("id, expires_at").eq("student_id", user.studentId).eq("course_id", courseId).eq("active", true),
    // لوحده: العمود بييجي مع تفعيل المحفظة، ولو مش موجود الصفحة بتكمل عادي
    supabase.from("courses").select("center_price").eq("id", courseId).maybeSingle(),
  ]);
  if (c.error) throw c.error;
  if (!c.data) return null;
  const st = s.data as { full_name?: string; phone?: string; grade?: string; type?: string } | null;
  const center = (st?.type || user.studyType) === "center", low = Number((cp.data as { center_price?: number | null } | null)?.center_price || 0);
  return {
    course: c.data as Course,
    student: { name: st?.full_name || user.name, phone: st?.phone || user.phone || "", grade: st?.grade || user.gradeLabel || user.grade || "", center },
    // رقم ثابت للطالب في الكورس ده، عشان التيم يلاقيه بسرعة
    no: `${user.code || user.studentId}-${courseId.replace(/\W/g, "").slice(0, 4).toUpperCase()}`,
    owned: ((mine.data as { expires_at: string | null }[] | null) || []).some((x) => !x.expires_at || new Date(x.expires_at) > new Date()),
    studentId: user.studentId,
    due: center ? low || null : Number((c.data as Course).price || 0),
  };
}

export const message = ({ course, student, no, due }: Order) => [
  `السلام عليكم، عايز أشترك في «${course.title.trim()}»`,
  "",
  `الاسم: ${student.name}`,
  `الصف: ${student.grade}`,
  student.phone && `رقم الموبايل: ${student.phone}`,
  `نوع الطالب: ${student.center ? "سنتر" : "أونلاين"}`,
  due ? `السعر: ${due} جنيه` : "",
  `رقم الطلب: ${no}`,
  student.center ? "\nأنا طالب سنتر، وهبعت صورة وصل السنتر هنا عشان تتأكدوا وتبعتولي الكود." : "",
].filter((x, i) => x || i === 1).join("\n");
export const waLink = (o: Order) => `https://wa.me/${PHONE}?text=${encodeURIComponent(message(o))}`;

const SAY: Record<string, string> = {
  "كود غير صحيح أو مستخدم من قبل": "الكود ده غلط أو اتستخدم قبل كده. راجعه حرف حرف.",
  "هذا الكود لا يخص هذا الكورس": "الكود ده بتاع كورس تاني.",
  "أنت مشترك بالفعل في هذا الكورس": "انت مشترك في الكورس ده أصلًا.",
};
export async function redeem(code: string, courseId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc("redeem_subscription_code", { p_code: code, p_course_id: courseId });
  if (error) return "معرفناش نوصل للمنصة. اتأكد من النت وجرّب تاني.";
  if (data?.success) return null;
  return SAY[data?.error] || data?.error || "حصلت مشكلة. جرّب تاني.";
}

type Pay = { invoice_number: string; amount: number; payment_method: string; subscription_code: string | null; subscription_end_date: string | null; created_at: string };
export const payName = (m: string, code?: string | null) => (code ? "كود اشتراك" : m === "wallet" ? "من المحفظة" : m === "instapay" ? "إنستاباي" : "فودافون كاش");
/** فاتورة الاشتراك اللي لسه معمول حالًا. لو ملقيناهاش بنكتب بيانات الطلب نفسه */
export async function loadReceipt(o: Order): Promise<Receipt> {
  const base = { name: o.student.name, grade: o.student.grade, center: o.student.center, course: o.course.title.trim() };
  const { data } = await supabase.from("subscription_payments").select("invoice_number, amount, payment_method, subscription_code, subscription_end_date, created_at").eq("student_id", o.studentId).eq("course_id", o.course.id).order("id", { ascending: false }).limit(1).maybeSingle().then((x) => x, () => ({ data: null }));
  const p = data as Pay | null;
  if (!p || Date.now() - +new Date(p.created_at) > 6e5) return { ...base, no: o.no, amount: o.due || 0, at: new Date().toISOString(), until: new Date(Date.now() + 2592e6).toISOString(), method: "على المنصة" };
  return { ...base, no: p.invoice_number, amount: Number(p.amount), at: p.created_at, until: p.subscription_end_date, method: payName(p.payment_method, p.subscription_code), code: p.subscription_code };
}
