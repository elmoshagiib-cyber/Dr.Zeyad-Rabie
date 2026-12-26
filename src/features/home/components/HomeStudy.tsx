/** أجزاء بتساعد الطالب يذاكر: الجديد في كورساته، ونتايجه الأخيرة. واللي ملوش بيانات مش بيظهر */
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiCaretLeftBold, PiExamFill, PiFilePdfFill, PiNotePencilFill, PiPlayCircleFill, PiTrendDownBold, PiTrendUpBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { useCached } from "@/lib/cached";
import { activeCourseIds } from "@/lib/studentWork";
import { Section } from "@/features/home/components/HomeExtras";

const EASE = [0.22, 0.8, 0.24, 1] as const;

/* ───────── الجديد في كورساتك (آخر أسبوعين) ───────── */
type Item = { id: string; title: string; type: string; at: string; course: string; courseId: string };
const KIND: Record<string, { t: string; I: typeof PiExamFill }> = { video: { t: "درس", I: PiPlayCircleFill }, quiz: { t: "امتحان", I: PiExamFill }, homework: { t: "واجب", I: PiNotePencilFill }, pdf: { t: "مذكرة", I: PiFilePdfFill } };
const when = (iso: string) => { const d = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), n = Math.round((d(new Date()) - d(new Date(iso))) / 864e5); return n <= 0 ? "النهارده" : n === 1 ? "إمبارح" : n === 2 ? "من يومين" : n <= 10 ? `من ${n} أيام` : `من ${n} يوم`; };
export function WhatsNew() {
  const navigate = useNavigate();
  const { user } = useApp();
  const sid = user?.studentId;
  const list = useCached<Item[]>(sid ? `new:${sid}` : null, async () => {
    const ids = await activeCourseIds(sid!);
    if (!ids.length) return [];
    const { data, error } = await supabase.from("course_items").select("id, title, type, is_visible, created_at, course_sections!inner(course_id, courses(title))")
      .in("course_sections.course_id", ids).gte("created_at", new Date(Date.now() - 14 * 864e5).toISOString()).order("created_at", { ascending: false }).limit(12);
    if (error) return undefined;
    return (data || []).filter((x: any) => x.is_visible !== false && KIND[x.type]).slice(0, 3).map((x: any) => ({ id: String(x.id), title: x.title, type: x.type, at: x.created_at, course: x.course_sections?.courses?.title || "", courseId: String(x.course_sections?.course_id || "") }));
  }) ?? [];
  if (!list.length) return null;
  return (
    <Section title="الجديد في كورساتك">
      <div className="hx-soft rounded-[28px] px-4 py-1.5">
        {list.map((x) => {
          const k = KIND[x.type];
          return (
            <button key={x.id} type="button" onClick={() => navigate(x.type === "video" ? `/courses/${x.courseId}?lesson=${x.id}` : `/courses/${x.courseId}`)} className="st-row flex w-full items-center gap-3.5 py-3.5 text-right active:opacity-70">
              <k.I size={34} className="hx-i shrink-0" />
              <span className="min-w-0 flex-1"><b className="hx-t line-clamp-1 block text-[16px] font-black leading-[1.6]">{x.title}</b><span className="hx-m line-clamp-1 block text-[13.5px] font-bold leading-[1.6]">{k.t} {when(x.at)}{x.course ? `، ${x.course}` : ""}</span></span>
              <PiCaretLeftBold size={16} className="hx-m shrink-0" />
            </button>
          );
        })}
      </div>
      <style>{`.st-row + .st-row { border-top: 1.5px solid #E4E4E8; } html.dark .st-row + .st-row { border-top-color: #26262B; }`}</style>
    </Section>
  );
}

/* ───────── نتايج آخر امتحانات ───────── */
export function ExamTrend() {
  const navigate = useNavigate();
  const { user } = useApp();
  const sid = user?.studentId;
  const rows = useCached<number[]>(sid ? `trend:${sid}` : null, async () => {
    const { data, error } = await supabase.from("exam_results").select("percentage, submitted_at").eq("student_id", sid).not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(6);
    return error ? undefined : (data || []).map((x: any) => Math.round(Number(x.percentage) || 0)).reverse();
  }) ?? [];
  if (rows.length < 2) return null;
  const last = rows[rows.length - 1], diff = last - rows[rows.length - 2];
  return (
    <Section title="نتايجك" action={{ label: "الامتحانات", onClick: () => navigate("/dashboard/exams") }}>
      <div className="hx-soft flex items-end gap-5 rounded-[28px] p-5">
        <div className="min-w-0 flex-1 self-center">
          <b dir="ltr" className="hx-t block text-right text-[42px] font-black leading-[1.15] tabular-nums">{last}%</b>
          <span className="hx-m block text-[14px] font-bold leading-[1.7]">آخر امتحان</span>
          {diff !== 0 && <span className={`mt-1 flex items-center gap-1.5 text-[14px] font-extrabold ${diff > 0 ? "text-[#15803D] dark:text-[#4ADE80]" : "hx-t"}`}>{diff > 0 ? <PiTrendUpBold size={18} /> : <PiTrendDownBold size={18} />}{diff > 0 ? `أعلى من اللي قبله بـ ${diff}%` : `أقل من اللي قبله بـ ${-diff}%`}</span>}
        </div>
        <div aria-hidden className="flex h-[112px] items-end gap-1.5">
          {rows.map((v, i) => <span key={i} className="flex h-full w-[26px] flex-col items-center justify-end"><span className="hx-m mb-1 text-[12px] font-black tabular-nums">{v}</span><motion.i initial={{ height: 0 }} whileInView={{ height: `${Math.max(8, v * 0.8)}%` }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.07, ease: EASE }} className={`block w-full rounded-[9px] ${i === rows.length - 1 ? "bg-[#EACD2C]" : "bg-[#6323E6]"}`} /></span>)}
        </div>
      </div>
    </Section>
  );
}
