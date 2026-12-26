/**
 * الصفحة الرئيسية للطالب على الموبايل (ستايل تطبيقات المشاهدة):
 *  1) كورسات مقترحة — صور مصغّرة بتتعمل لها اسكرول بالعرض، والضغط بيفتح تفاصيل الكورس (CourseSheet).
 *  2) كمّل من آخر فيديو — آخر درس اتفرج عليه بنسبة التقدّم.
 */
import { HomeLive } from "@/features/live/LiveCard";
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiPlayFill, PiCaretLeftBold, PiXBold, PiShareNetworkBold, PiVideoBold, PiClockBold, PiUsersBold,
  PiCheckCircleFill, PiCaretDownBold, PiLockSimpleBold, PiClipboardTextBold, PiFilePdfBold,
  PiNotePencilBold, PiCalendarBlankBold, PiArrowsClockwiseBold,
} from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { useCached } from "@/lib/cached";
import { activeCourseIds } from "@/lib/studentWork";
import { KTitle } from "@/components/ui/KTitle";
import { HomeMore, useHomeStats } from "./HomeExtras";

export type Course = {
  id: string;
  title: string;
  slug?: string | null;
  description?: string | null;
  thumbnail?: string | null;
  cover_image?: string | null;
  grade?: string | null;
  price?: number | null;
  is_free?: boolean | null;
  is_featured?: boolean | null;
  students_count?: number | null;
  total_duration?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
};
export type LastLesson = {
  lessonId: string;
  courseId: string;
  title: string;
  courseTitle: string;
  thumb: string;
  percent: number;
  watchedAt: string;
  leftMin: number;
};

const R2 = import.meta.env.VITE_R2_PUBLIC_URL;
export const img = (t?: string | null) => (t ? (/^https?:\/\//i.test(t) ? t : `${R2}/${t}`) : "");
export const shortGrade = (g?: string | null) => (g || "").replace("الصف ", "");
const fmtDuration = (sec?: number | null) => {
  if (!sec) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${h} س${m ? ` ${m} د` : ""}` : `${m} دقيقة`;
};
const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }) : "");
/** صورة بتستخبى لو ملقتش الملف */
const Img = ({ src, eager }: { src: string; eager?: boolean }) =>
  src ? (
    <img src={src} alt="" loading={eager ? "eager" : "lazy"} className="h-full w-full object-cover" onError={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = "hidden")} />
  ) : null;
const timeAgo = (iso: string) => {
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 3600) return `من ${Math.max(1, Math.round(d / 60))} دقيقة`;
  if (d < 86400) return `من ${Math.round(d / 3600)} ساعة`;
  const days = Math.round(d / 86400);
  return days === 1 ? "إمبارح" : `من ${days} يوم`;
};

/* ───────── تفاصيل الكورس (شاشة كاملة من تحت) ───────── */
function CourseSheet({
  course,
  enrolled,
  others,
  onClose,
  onPick,
}: {
  course: Course;
  enrolled: boolean;
  others: Course[];
  onClose: () => void;
  onPick: (c: Course) => void;
}) {
  const navigate = useNavigate();
  const [sections, setSections] = useState<{ id: string; title: string; n: number }[] | null>(null);
  const [lessons, setLessons] = useState(0);
  const [stats, setStats] = useState({ quiz: 0, homework: 0, pdf: 0, seconds: 0 });
  const [more, setMore] = useState(false);

  useEffect(() => {
    let alive = true;
    setSections(null);
    setMore(false);
    (async () => {
      const { data: secs } = await supabase.from("course_sections").select("id,title,sort_order").eq("course_id", course.id).order("sort_order");
      const ids = (secs || []).map((s: any) => s.id);
      const { data: items } = ids.length
        ? await supabase.from("course_items_public").select("id,section_id,type,duration").in("section_id", ids)
        : { data: [] as any[] };
      if (!alive) return;
      const all = items || [];
      const videos = all.filter((i: any) => i.type === "video");
      const count: Record<string, number> = {};
      videos.forEach((i: any) => (count[i.section_id] = (count[i.section_id] || 0) + 1));
      setSections((secs || []).map((s: any) => ({ id: s.id, title: s.title, n: count[s.id] || 0 })));
      setLessons(videos.length);
      setStats({
        quiz: all.filter((i: any) => i.type === "quiz").length,
        homework: all.filter((i: any) => i.type === "homework").length,
        pdf: all.filter((i: any) => i.type === "pdf").length,
        seconds: videos.reduce((a: number, i: any) => a + (Number(i.duration) || 0), 0),
      });
    })();
    return () => {
      alive = false;
    };
  }, [course.id]);

  // قفل اسكرول الصفحة ورا الشاشة
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const go = () => navigate(`/courses/${course.id}`, coursePeek(course));
  const share = async () => {
    const url = `${location.origin}/courses/${course.id}`;
    try {
      if (navigator.share) await navigator.share({ title: course.title, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      /* اتلغى */
    }
  };
  const cover = img(course.cover_image) || img(course.thumbnail);
  const desc = (course.description || "").trim();

  return (
    <motion.div
      dir="rtl"
      className="hf-sheet fixed inset-0 z-[120] overflow-y-auto overscroll-contain lg:hidden"
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 340, damping: 36 }}
    >
      {/* الصورة */}
      {/* الصورة على عرض الشاشة كله، وظل بيدخل في العنوان (زي الريفرنس) */}
      <div className="hf-thumb relative -mb-px aspect-[16/10.5] w-full overflow-hidden">
        <Img src={cover} eager />
        <span className="hf-fade pointer-events-none absolute inset-x-0 bottom-0 h-[46%]" />
        <button
          onClick={onClose}
          aria-label="رجوع"
          className="absolute right-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md active:scale-95"
          style={{ top: "max(14px, env(safe-area-inset-top))" }}
        >
          <PiXBold size={18} />
        </button>
      </div>

      <div className="relative -mt-14 px-5 pb-10">
        <div className="flex items-start justify-between gap-3">
          <h2 className="hf-title line-clamp-2 text-[20px] font-extrabold leading-snug">{course.title}</h2>
          <button onClick={share} aria-label="شارك" className="hf-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
            <PiShareNetworkBold size={17} />
          </button>
        </div>

        {/* سطر المعلومات (زي الريفرنس) */}
        <div className="hf-meta mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[13.5px] font-bold">
          <span className={`hf-badge rounded-md px-1.5 py-0.5 text-[12.5px] font-black ${enrolled ? "hf-badge--on" : ""}`}>
            {enrolled ? "مشترك" : course.is_free ? "مجاني" : course.price ? `${course.price} ج` : "كورس"}
          </span>
          {course.grade && <span>{shortGrade(course.grade)}</span>}
          {(stats.seconds || course.total_duration) ? <span className="flex items-center gap-1"><PiClockBold size={13} /> {fmtDuration(stats.seconds || course.total_duration)}</span> : null}
          {(course.updated_at || course.created_at) && <span className="flex items-center gap-1"><PiArrowsClockwiseBold size={13} /> {fmtDate(course.updated_at || course.created_at)}</span>}
          {!!course.students_count && <span className="flex items-center gap-1"><PiUsersBold size={13} /> {course.students_count} طالب</span>}
        </div>

        <button onClick={go} className="hf-cta mt-5 flex h-[54px] w-full items-center justify-center gap-2 rounded-[18px] text-[16px] font-black text-white active:scale-[.99]">
          {enrolled ? (
            <><PiPlayFill size={18} /> كمّل الكورس</>
          ) : course.is_free ? (
            <><PiPlayFill size={18} /> ابدأ مجانًا</>
          ) : (
            <>اشترك في الكورس{course.price ? ` · ${course.price} ج` : ""}</>
          )}
        </button>

        {desc && (
          <div className="mt-5">
            <p className={`hf-body text-[15px] font-bold leading-[1.9] ${more ? "" : "line-clamp-3"}`}>{desc}</p>
            {desc.length > 140 && (
              <button onClick={() => setMore((m) => !m)} className="hf-link mt-1 text-[14.5px] font-black">
                {more ? "أقل" : "اقرأ المزيد"}
              </button>
            )}
          </div>
        )}

        {/* محتوى الكورس بالأرقام */}
        <div className="mt-5 grid grid-cols-4 gap-2">
          {[
            { n: lessons, l: "فيديو", I: PiVideoBold, c: "#7C3AED" },
            { n: stats.quiz, l: "امتحان", I: PiClipboardTextBold, c: "#0891B2" },
            { n: stats.homework, l: "واجب", I: PiNotePencilBold, c: "#EA580C" },
            { n: stats.pdf, l: "ملف", I: PiFilePdfBold, c: "#DC2626" },
          ].map((x) => (
            <div key={x.l} className="hf-stat flex flex-col items-center rounded-[16px] py-3" style={{ ["--c" as string]: x.c }}>
              <x.I size={20} className="hf-stat-i" />
              <span className="hf-title mt-1.5 text-[16px] font-black leading-none tabular-nums">{sections ? x.n : "…"}</span>
              <span className="hf-muted mt-1 text-[13px] font-bold">{x.l}</span>
            </div>
          ))}
        </div>


        {/* المحتوى */}
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="hf-title text-[21px] font-black"><KTitle text="محتوى الكورس" /></h3>
            {sections && <span className="hf-muted text-[13.5px] font-bold">{sections.length} جزء</span>}
          </div>
          {!sections ? (
            <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="hf-skel h-14 rounded-[16px]" />)}</div>
          ) : sections.length === 0 ? (
            <p className="hf-muted py-4 text-center text-[14.5px] font-bold">المحتوى هيتضاف قريب</p>
          ) : (
            <ol className="space-y-2">
              {sections.slice(0, more ? undefined : 6).map((s, i) => (
                <li key={s.id} className="hf-row flex items-center gap-3 rounded-[16px] p-3">
                  <span className="hf-num flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-[14.5px] font-black tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="hf-title block truncate text-[14px] font-black">{s.title}</span>
                    <span className="hf-muted block text-[13.5px] font-bold">{s.n} درس</span>
                  </span>
                  {enrolled ? <PiCheckCircleFill size={18} className="hf-ok shrink-0" /> : <PiLockSimpleBold size={16} className="hf-muted shrink-0" />}
                </li>
              ))}
              {!more && sections.length > 6 && (
                <button onClick={() => setMore(true)} className="hf-link flex w-full items-center justify-center gap-1 py-2 text-[14.5px] font-black">
                  كل الأجزاء <PiCaretDownBold size={13} />
                </button>
              )}
            </ol>
          )}
        </div>

        {/* كورسات تانية */}
        {others.length > 0 && (
          <div className="mt-7">
            <h3 className="hf-title mb-3 text-[21px] font-black"><KTitle text="كورسات تانية" /></h3>
            <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5">
              {others.map((c) => (
                <button key={c.id} onClick={() => onPick(c)} className="w-[150px] shrink-0 snap-start text-right">
                  <span className="hf-thumb block aspect-[16/10] overflow-hidden rounded-[14px]">
                    <Img src={img(c.thumbnail)} />
                  </span>
                  <span className="hf-title mt-1.5 line-clamp-1 block text-[14px] font-black">{c.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ───────── الداتا: كورسات صفّه، اللي مشترك فيه، وآخر الدروس (للفون والموقع) ───────── */
export function useHomeFeed() {
  const { user } = useApp();
  const sid = user?.studentId ?? null;
  const feed = useCached<{ courses: Course[]; enrolled: string[] }>(user ? `feed:${sid}:${user.grade || ""}` : null, async () => {
    let q = supabase
      .from("courses")
      .select("id,title,slug,description,thumbnail,cover_image,grade,price,is_free,is_featured,students_count,total_duration,created_at,updated_at")
      .eq("is_published", true)
      .eq("is_hidden", false)
      .order("created_at", { ascending: false })
      .limit(20);
    if (user?.grade) q = q.eq("grade", user.grade);
    const [{ data, error }, ids] = await Promise.all([q, sid ? activeCourseIds(sid).catch(() => [] as string[]) : Promise.resolve([] as string[])]);
    if (error) return undefined;
    const own = new Set(ids);
    // اللي لسه مش مشترك فيه الأول (المميّز قبل غيره)، والمشترك فيه في الآخر
    const list = ((data as Course[]) || []).slice().sort((a, b) => {
      const ea = own.has(String(a.id)) ? 1 : 0, eb = own.has(String(b.id)) ? 1 : 0;
      if (ea !== eb) return ea - eb;
      return (a.is_featured ? 0 : 1) - (b.is_featured ? 0 : 1);
    });
    return { courses: list, enrolled: ids };
  });
  const enrolledIds = useMemo(() => new Set(feed?.enrolled || []), [feed]);

  // undefined = لسه بيتحمّل، null = مفيش
  const last = useCached<LastLesson[] | null>(sid ? `last:${sid}` : null, async () => {
    const { data: lps, error } = await supabase
      .from("lesson_progress")
      .select("lesson_id, course_id, progress_percent, last_position, video_duration, last_watched_at, is_completed")
      .eq("student_id", sid)
      .not("last_watched_at", "is", null)
      .order("last_watched_at", { ascending: false })
      .limit(8);
    if (error) return undefined;
    const rows = (lps || []).filter((r: any) => r.lesson_id);
    if (!rows.length) return null;
    const lessonIds = rows.map((r: any) => r.lesson_id);
    const courseIds = [...new Set(rows.map((r: any) => r.course_id).filter(Boolean))];
    const [{ data: les }, { data: crs }] = await Promise.all([
      supabase.from("course_items_public").select("id,title,thumbnail,duration").in("id", lessonIds),
      courseIds.length ? supabase.from("courses").select("id,title,thumbnail").in("id", courseIds) : Promise.resolve({ data: [] } as any),
    ]);
    const L = new Map((les || []).map((x: any) => [String(x.id), x]));
    const C = new Map((crs || []).map((x: any) => [String(x.id), x]));
    const list = rows
      .map((r: any) => {
        const l: any = L.get(String(r.lesson_id));
        if (!l) return null;
        const c: any = C.get(String(r.course_id));
        const dur = Number(r.video_duration) || Number(l.duration) || 0;
        const pos = Number(r.last_position) || 0;
        return {
          lessonId: l.id,
          courseId: String(r.course_id || ""),
          title: l.title,
          courseTitle: c?.title || "",
          thumb: img(l.thumbnail) || img(c?.thumbnail),
          percent: Math.round(Number(r.progress_percent) || 0),
          watchedAt: r.last_watched_at,
          leftMin: dur ? Math.max(0, Math.round((dur - pos) / 60)) : 0,
        };
      })
      .filter(Boolean) as LastLesson[];
    return list.length ? list : null;
  });

  return { courses: feed?.courses ?? null, enrolledIds, last: sid ? last : null };
}

/* ───────── الرئيسية ───────── */
export function HomeFeed() {
  const navigate = useNavigate();
  const { user } = useApp();
  const { courses, enrolledIds, last } = useHomeFeed();
  const [slide, setSlide] = useState(0);
  const [open, setOpen] = useState<Course | null>(null);
  const stats = useHomeStats();

  // الكورسات المقترحة بتتقلب لوحدها بهدوء، وبتقف أول ما الطالب يلمسها أو تخرج من الشاشة
  const rail = useRef<HTMLDivElement>(null);
  const touched = useRef(0);
  const count = courses?.length ?? 0;
  useEffect(() => {
    if (count < 2 || open || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      const el = rail.current;
      if (!el || document.hidden || Date.now() - touched.current < 9000) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 90 || r.top > window.innerHeight - 90) return;
      const step = (el.firstElementChild as HTMLElement).offsetWidth + 12;
      const at = Math.round(Math.abs(el.scrollLeft) / step);
      el.scrollTo({ left: at >= count - 1 ? 0 : -(at + 1) * step, behavior: "smooth" });
    }, 4200);
    return () => clearInterval(t);
  }, [count, open]);

  const others = useMemo(() => (open && courses ? courses.filter((c) => c.id !== open.id).slice(0, 8) : []), [open, courses]);
  const allCourses = user?.grade ? `/grade/${user.grade}` : "/#courses";

  return (
    <div dir="rtl" className="hf -mx-4 pb-4">
      <HomeLive when="now" className="mb-6 px-4" /><HomeLive when="later" className="mb-6 px-4" />
      {/* كورسات مقترحة */}
      <section className="mt-1">
        <div className="mb-3 flex items-end justify-between px-4">
          <div>
            <h2 className="hf-title text-[21px] font-black leading-tight"><KTitle text="كورسات مقترحة ليك" n={2} /></h2>
            <p className="hf-muted mt-0.5 text-[13.5px] font-bold">{user?.grade ? `مختارة لـ ${shortGrade(user.grade)}` : "أحدث الكورسات"}</p>
          </div>
          <button onClick={() => navigate(allCourses)} className="hf-link flex items-center gap-0.5 text-[14px] font-black">
            عرض الكل <PiCaretLeftBold size={13} />
          </button>
        </div>

        <div
          ref={rail}
          onTouchStart={() => (touched.current = Date.now())}
          onTouchEnd={() => (touched.current = Date.now())}
          onPointerDown={() => (touched.current = Date.now())}
          className="no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1"
          onScroll={(e) => {
            const el = e.currentTarget;
            const w = el.firstElementChild ? (el.firstElementChild as HTMLElement).offsetWidth + 12 : 1;
            setSlide(Math.round(Math.abs(el.scrollLeft) / w));
          }}
        >
          {!courses
            ? [0, 1].map((i) => <div key={i} className="hf-skel aspect-[16/9] w-[90%] shrink-0 rounded-[22px]" />)
            : courses.length === 0
            ? <p className="hf-muted w-full py-8 text-center text-[14.5px] font-bold">لسه مفيش كورسات لصفّك</p>
            : courses.map((c, i) => {
                const enrolled = enrolledIds.has(String(c.id));
                return (
                  <motion.button
                    key={c.id}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setOpen(c)}
                    className={`hf-thumb relative aspect-[16/9] shrink-0 snap-start overflow-hidden rounded-[22px] text-right ${count === 1 ? "w-full" : "w-[90%]"}`}
                  >
                    <Img src={img(c.thumbnail)} eager={i < 2} />
                    <span className="hf-shade pointer-events-none absolute inset-x-0 bottom-0 h-[58%]" />
                    {(enrolled || c.is_free) && (
                      <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[13px] font-black text-white ${enrolled ? "bg-[#6323e6]" : "bg-emerald-500"}`}>
                        {enrolled ? "مشترك" : "مجاني"}
                      </span>
                    )}
                    <span className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                      <span className="line-clamp-1 block text-[16.5px] font-black">{c.title}</span>
                      <span className="block text-[13.5px] font-bold text-white/75">
                        {enrolled ? "ادخل كمّل" : c.is_free ? "مجاني" : c.price ? `${c.price} جنيه` : ""}{c.students_count ? ` · ${c.students_count} طالب` : ""}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
        </div>
        {courses && courses.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5">
            {courses.slice(0, 8).map((c, i) => (
              <span key={c.id} className={`hf-dot h-1.5 rounded-full transition-all duration-300 ${i === Math.min(slide, 7) ? "hf-dot--on w-5" : "w-1.5"}`} />
            ))}
          </div>
        )}
      </section>

      {/* كمّل من آخر فيديو */}
      {last === undefined && (
        <section aria-hidden className="mt-7 px-4"><div className="hf-skel mb-3 h-[24px] w-[150px] rounded-[9px]" /><div className="flex gap-3 overflow-hidden">{[0, 1].map((i) => <div key={i} className="w-[56%] shrink-0"><div className="hf-skel aspect-[16/9] rounded-[14px]" /><div className="hf-skel mt-2 h-[40px] rounded-[9px]" /></div>)}</div></section>
      )}
      {last && (
        <section className="mt-7">
          <div className="mb-3 flex items-end justify-between px-4">
            <h2 className="hf-title text-[21px] font-black leading-tight"><KTitle text="كمّل من آخر فيديو" n={2} /></h2>
            <button onClick={() => navigate("/dashboard/courses")} className="hf-link flex items-center gap-0.5 text-[14px] font-black">
              كورساتي <PiCaretLeftBold size={13} />
            </button>
          </div>
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-1">
            {last.map((v, i) => (
              <motion.button
                key={v.lessonId}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate(v.courseId ? `/courses/${v.courseId}?lesson=${v.lessonId}` : `/dashboard/lesson/${v.lessonId}`)}
                className="w-[56%] shrink-0 snap-start text-right"
              >
                <span className="hf-thumb relative block aspect-[16/9] overflow-hidden rounded-[14px]">
                  <Img src={v.thumb} eager={i < 2} />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md">
                      <PiPlayFill size={17} className="-mr-0.5" />
                    </span>
                  </span>
                  {v.leftMin > 0 && (
                    <span className="absolute bottom-2.5 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[12.5px] font-black text-white tabular-nums">
                      فاضل {v.leftMin} د
                    </span>
                  )}
                  <span className="absolute inset-x-2 bottom-1.5 h-[3px] overflow-hidden rounded-full bg-white/35">
                    <span className="hf-progress block h-full rounded-full" style={{ width: `${Math.min(100, Math.max(4, v.percent))}%` }} />
                  </span>
                </span>
                <span className="hf-title mt-2 line-clamp-1 block text-[15px] font-black">{v.title}</span>
                <span className="hf-muted line-clamp-1 block text-[13.5px] font-bold">{v.courseTitle || timeAgo(v.watchedAt)}</span>
              </motion.button>
            ))}
          </div>
        </section>
      )}


      <HomeMore stats={stats} />

      <AnimatePresence>
        {open && (
          <CourseSheet
            key={open.id}
            course={open}
            enrolled={enrolledIds.has(String(open.id))}
            others={others}
            onClose={() => setOpen(null)}
            onPick={(c) => setOpen(c)}
          />
        )}
      </AnimatePresence>

      <style>{`
        .hf-title { color: #6323e6; } html.dark .hf-title { color: #F5F5F7; }
        .hf-muted { color: #74747C; } html.dark .hf-muted { color: #8E8E98; }
        .hf-body { color: #45454B; } html.dark .hf-body { color: #B4B4BE; }
        .hf-link { color: #6323e6; } html.dark .hf-link { color: #EACD2C; }
        .hf-thumb { background: #F2F2F3; } html.dark .hf-thumb { background: #1A1A1F; }
        .hf-skel { background: #F2F2F3; animation: hf-pulse 1.2s ease-in-out infinite; } html.dark .hf-skel { background: #18181C; }
        @keyframes hf-pulse { 50% { opacity: .55; } }
        .hf-card { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .hf-card { background: #121215; box-shadow: inset 0 0 0 1px #222227; }
        .hf-progress { background: #EACD2C; }
        .hf-shade { background: linear-gradient(to top, rgba(10,4,20,.82), rgba(10,4,20,0)); }
        .hf-dot { background: #D9D9DC; } html.dark .hf-dot { background: #2A2A30; }
        .hf-dot--on { background: #6323e6; } html.dark .hf-dot--on { background: #EACD2C; }
        .hf-icon { background: #F2F2F3; color: #6323e6; } html.dark .hf-icon { background: #18181C; color: #EACD2C; }
        .hf-stat { background: #F6F6F7; } html.dark .hf-stat { background: #17171B; }
        .hf-stat-i { color: #6323e6; } html.dark .hf-stat-i { color: #EACD2C; }
        .hf-divide > * + * { border-color: #EAEAEC; } html.dark .hf-divide > * + * { border-color: #26262B; }
        .hf-sheet { background: #FFFFFF; } html.dark .hf-sheet { background: #000000; }
        .hf-fade { background: linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,.85) 28%, rgba(255,255,255,0) 100%); }
        html.dark .hf-fade { background: linear-gradient(to top, #000000 0%, rgba(0,0,0,.85) 28%, rgba(0,0,0,0) 100%); }
        .hf-meta { color: #74747C; } html.dark .hf-meta { color: #9A9AA4; }
        .hf-badge { color: #6323e6; box-shadow: inset 0 0 0 1px rgba(99,35,230,.35); } html.dark .hf-badge { color: #EACD2C; box-shadow: inset 0 0 0 1px rgba(234,205,44,.4); }
        .hf-badge--on { background: #6323e6; color: #fff; box-shadow: none; } html.dark .hf-badge--on { background: #EACD2C; color: #1A1033; }
        .hf-cta { background: #6323e6;  } html.dark .hf-cta { background: #6323e6; box-shadow: none; }
        .hf-actions { background: #F6F6F7; color: #14101F; } html.dark .hf-actions { background: #141417; color: #F5F5F7; }
        .hf-sep { border-right: 1px solid #EAEAEC; } html.dark .hf-sep { border-right-color: #26262B; }
        .hf-row { background: #F6F6F7; } html.dark .hf-row { background: #121215; }
        .hf-num { background: #FFFFFF; color: #6323e6; } html.dark .hf-num { background: rgba(234,205,44,.12); color: #EACD2C; }
        .hf-ok { color: #16A34A; }
      `}</style>
    </div>
  );
}

export default HomeFeed;
