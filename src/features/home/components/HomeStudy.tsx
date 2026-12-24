/** أجزاء بتساعد الطالب يذاكر: الجديد في كورساته، نتايجه الأخيرة، وجلسة التركيز. واللي ملوش بيانات مش بيظهر */
import { useEffect, useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiCaretLeftBold, PiExamFill, PiFilePdfFill, PiNotePencilFill, PiPlayCircleFill, PiPlayFill, PiStopFill, PiTrendDownBold, PiTrendUpBold } from "react-icons/pi";
import toast from "react-hot-toast";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { kashida } from "@/components/ui/KTitle";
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
  const [list, setList] = useState<Item[]>([]);
  useEffect(() => {
    if (!user?.studentId) return;
    let alive = true;
    (async () => {
      const ids = await activeCourseIds(user.studentId!);
      if (!ids.length) return;
      const { data } = await supabase.from("course_items").select("id, title, type, is_visible, created_at, course_sections!inner(course_id, courses(title))")
        .in("course_sections.course_id", ids).gte("created_at", new Date(Date.now() - 14 * 864e5).toISOString()).order("created_at", { ascending: false }).limit(12);
      if (alive) setList((data || []).filter((x: any) => x.is_visible !== false && KIND[x.type]).slice(0, 3).map((x: any) => ({ id: String(x.id), title: x.title, type: x.type, at: x.created_at, course: x.course_sections?.courses?.title || "", courseId: String(x.course_sections?.course_id || "") })));
    })().catch(() => {});
    return () => { alive = false; };
  }, [user?.studentId]);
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
  const [rows, setRows] = useState<number[]>([]);
  useEffect(() => {
    if (!user?.studentId) return;
    let alive = true;
    supabase.from("exam_results").select("percentage, submitted_at").eq("student_id", user.studentId).not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(6)
      .then(({ data }: any) => alive && setRows((data || []).map((x: any) => Math.round(Number(x.percentage) || 0)).reverse()));
    return () => { alive = false; };
  }, [user?.studentId]);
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

/* ───────── جلسة تركيز: الدورق بيتملي مع الوقت ───────── */
const KEY = "focus-run", DAY = "focus-day";
const read = () => { try { const x = JSON.parse(localStorage.getItem(KEY) || "null"); return x?.end > Date.now() - 36e5 ? (x as { end: number; min: number }) : null; } catch { return null; } };
const today = () => new Date().toDateString();
const count = () => { try { const x = JSON.parse(localStorage.getItem(DAY) || "null"); return x?.d === today() ? Number(x.min) || 0 : 0; } catch { return 0; } };
const BODY = "M26 6V25L9 56A6 6 0 0 0 14.500 64H49.500A6 6 0 0 0 55 56L38 25V6Z";
export function FocusTimer() {
  const id = useId();
  const [min, setMin] = useState(25);
  const [run, setRun] = useState(read);
  const [now, setNow] = useState(Date.now());
  const [done, setDone] = useState(count);
  const left = run ? Math.max(0, run.end - now) : 0;
  const save = (x: { end: number; min: number } | null) => { setRun(x); try { if (x) localStorage.setItem(KEY, JSON.stringify(x)); else localStorage.removeItem(KEY); } catch { /* مش مهم */ } };
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [run]);
  useEffect(() => {
    if (!run || now < run.end) return;
    const total = count() + run.min;
    setDone(total);
    try { localStorage.setItem(DAY, JSON.stringify({ d: today(), min: total })); } catch { /* مش مهم */ }
    save(null);
    navigator.vibrate?.([200, 100, 200]);
    toast.success(`خلّصت ${run.min} دقيقة تركيز. خد راحة 5 دقايق`);
  }, [now, run]);
  const p = run ? 1 - left / (run.min * 6e4) : 0;
  const mm = String(Math.floor(Math.ceil(left / 1000) / 60)).padStart(2, "0"), ss = String(Math.ceil(left / 1000) % 60).padStart(2, "0");
  return (
    <Section>
      <div className="fo flex items-center gap-4 rounded-[28px] p-4 text-white">
        <svg aria-hidden viewBox="0 0 64 70" className="h-[84px] w-[77px] shrink-0" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <defs><clipPath id={id}><path d={BODY} /></clipPath></defs>
          <path d={BODY} fill="#FFFFFF" fillOpacity=".12" />
          <g clipPath={`url(#${id})`}><motion.g initial={false} animate={{ y: 60 - p * 46 }} transition={{ duration: 0.6 }}><path d="M-40 3Q-30 -2 -20 3T0 3T20 3T40 3T60 3T80 3T100 3V80H-40Z" fill="#EACD2C" className={run ? "fo-w" : ""} /></motion.g></g>
          <path d={BODY} stroke="#FFFFFF" strokeWidth="3.500" /><path d="M21 6H43" stroke="#FFFFFF" strokeWidth="4.500" />
        </svg>
        <div className="min-w-0 flex-1">
          {run ? (
            <><b dir="ltr" className="block text-right text-[38px] font-black leading-[1.2] tabular-nums" role="timer">{mm}:{ss}</b><span className="block text-[14px] font-bold leading-[1.7]">ركّز، وسيب الفون على جنب</span></>
          ) : (
            <>
              <b className="block text-[20px] font-black leading-[1.5]">{kashida("جلسة تركيز", 2)}</b>
              <span className="block text-[13.5px] font-bold leading-[1.6]">{done ? `ركّزت ${done} دقيقة النهارده` : "ذاكر من غير ما حاجة تشتتك"}</span>
              <span role="group" aria-label="مدة الجلسة" className="mt-2 flex gap-1.5">
                {[25, 45, 60].map((m) => <button key={m} type="button" aria-pressed={min === m} onClick={() => setMin(m)} className={`h-9 min-w-[50px] rounded-[12px] px-2 text-[14.5px] font-black tabular-nums ${min === m ? "bg-white text-[#17112B]" : "fo-b"}`}>{m} د</button>)}
              </span>
            </>
          )}
        </div>
        <button type="button" onClick={() => { if (run) save(null); else { setNow(Date.now()); save({ end: Date.now() + min * 6e4, min }); } }} aria-label={run ? "وقّف الجلسة" : "ابدأ الجلسة"} className={`flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full active:scale-95 ${run ? "fo-b" : "bg-[#EACD2C] text-[#17112B]"}`}>{run ? <PiStopFill size={24} /> : <PiPlayFill size={25} />}</button>
      </div>
      <style>{`.fo { background: #17112B; } html.dark .fo { background: #1F1F24; } .fo-b { background: #332B4D; } html.dark .fo-b { background: #33333A; } @media (prefers-reduced-motion: no-preference) { .fo-w { animation: fo-w 2.6s linear infinite; } } @keyframes fo-w { to { translate: 40px 0; } }`}</style>
    </Section>
  );
}
