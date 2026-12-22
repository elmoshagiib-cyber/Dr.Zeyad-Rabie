/**
 * ملخص الطالب في أول الصفحة الرئيسية على الموبايل (بدل صفحة "لوحتي" الطويلة).
 * كارت تقدّم + 4 أرقام سريعة + نشاط الأسبوع + الامتحانات + درجاتك. البيانات نفس اللي في DashboardHomePage.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock3, PlayCircle, CheckCircle2, Target, GraduationCap, Trophy, ChevronLeft, BarChart3, LayoutGrid } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { KTitle } from "@/components/ui/KTitle";

type Stats = {
  active: number;
  completedCourses: number;
  totalLessons: number;
  completedLessons: number;
  watchSeconds: number;
  watchCount: number;
  examsDone: number;
  avgScore: number | null;
  examsAvailable: number;
  /** آخر 7 أيام (من 6 أيام لحد النهارده): دروس الأسبوع ده واللي قبله */
  week: { day: string; cur: number; prev: number }[];
  /** متوسط الدرجات لكل يوم من آخر 7 أيام (null = مفيش امتحان) */
  scores: (number | null)[];
  /** كورسات الطالب الحالية بتقدّم كل واحد (للرئيسية: كمّل مذاكرتك) */
  courses: { id: string; title: string; thumb: string; done: number; total: number }[];
};

const SHORT_DAYS = ["أحد", "اتنين", "تلات", "أربع", "خميس", "جمعة", "سبت"];
const lastDays = () => {
  const out: Date[] = [];
  const t = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(t);
    d.setDate(t.getDate() - i);
    out.push(d);
  }
  return out;
};
const dayDiff = (a: Date, b: Date) =>
  Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime() - new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime()) / 86400000);

const EMPTY: Stats = {
  active: 0,
  completedCourses: 0,
  totalLessons: 0,
  completedLessons: 0,
  watchSeconds: 0,
  watchCount: 0,
  examsDone: 0,
  avgScore: null,
  examsAvailable: 0,
  week: lastDays().map((d) => ({ day: SHORT_DAYS[d.getDay()], cur: 0, prev: 0 })),
  scores: Array(7).fill(null),
  courses: [],
};

function formatWatch(sec: number) {
  if (!sec) return { value: "0", unit: "دقيقة" };
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return { value: `${h}:${String(m).padStart(2, "0")}`, unit: "ساعة" };
  return { value: String(Math.max(1, m)), unit: "دقيقة" };
}

const thumbUrl = (t?: string | null) =>
  t ? (/^https?:\/\//i.test(t) ? t : `${import.meta.env.VITE_R2_PUBLIC_URL}/${t}`) : "";

/** part="home": الهيدر + كمّل مذاكرتك (الرئيسية) — part="stats": الإحصائيات (الملف الشخصي) */
export function StudentOverview({ part = "home" }: { part?: "home" | "stats" | "rings" }) {
  const navigate = useNavigate();
  const { user } = useApp();
  const [s, setS] = useState<Stats>(EMPTY);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const studentId = user?.studentId;
      if (!studentId) {
        setLoading(false);
        return;
      }
      const now = new Date();
      const { data: sc } = await supabase
        .from("student_courses")
        .select("course_id, active, expires_at")
        .eq("student_id", studentId);
      const rows = sc || [];
      const activeRows = rows.filter((c: any) => c.active && (!c.expires_at || new Date(c.expires_at) > now));
      const active = activeRows.length;
      let courseCards: Stats["courses"] = [];
      const courseIds = rows.map((c: any) => c.course_id);

      let totalLessons = 0;
      let completedLessons = 0;
      let completedCourses = 0;
      let watchSeconds = 0;
      let watchCount = 0;
      let examsAvailable = 0;
      const days = lastDays();
      const week = days.map((d) => ({ day: SHORT_DAYS[d.getDay()], cur: 0, prev: 0 }));

      if (courseIds.length) {
        const { data: sections } = await supabase.from("course_sections").select("id, course_id").in("course_id", courseIds);
        const sectionIds = (sections || []).map((x: any) => x.id);
        const { data: lessons } = sectionIds.length
          ? await supabase.from("course_items_public").select("id, section_id").in("section_id", sectionIds).eq("type", "video")
          : { data: [] as any[] };
        const lessonIds = (lessons || []).map((l: any) => l.id);
        const { data: progress } = lessonIds.length
          ? await supabase
              .from("lesson_progress")
              .select("lesson_id, is_completed, watch_count, watched_seconds, last_watched_at")
              .eq("student_id", studentId)
              .in("lesson_id", lessonIds)
          : { data: [] as any[] };

        const prog = progress || [];
        totalLessons = (lessons || []).length;
        completedLessons = prog.filter((p: any) => p.is_completed).length;
        watchSeconds = prog.reduce((a: number, p: any) => a + (p.watched_seconds || 0), 0);
        watchCount = prog.reduce((a: number, p: any) => a + (p.watch_count || 0), 0);
        const done = new Set(prog.filter((p: any) => p.is_completed).map((p: any) => p.lesson_id));
        prog.forEach((p: any) => {
          if (!p.last_watched_at) return;
          const back = dayDiff(now, new Date(p.last_watched_at)); // 0 = النهارده
          if (back >= 0 && back < 7) week[6 - back].cur += 1;
          else if (back >= 7 && back < 14) week[13 - back].prev += 1;
        });
        const { data: quizzes } = sectionIds.length
          ? await supabase.from("course_items_public").select("id").in("section_id", sectionIds).eq("type", "quiz")
          : { data: [] as any[] };
        examsAvailable = (quizzes || []).length;
        courseIds.forEach((cid: any) => {
          const sIds = (sections || []).filter((x: any) => x.course_id === cid).map((x: any) => x.id);
          const cl = (lessons || []).filter((l: any) => sIds.includes(l.section_id));
          if (cl.length && cl.every((l: any) => done.has(l.id))) completedCourses++;
        });
        const activeIds = activeRows.map((c: any) => c.course_id);
        if (activeIds.length) {
          const { data: cs } = await supabase.from("courses").select("id, title, thumbnail").in("id", activeIds);
          courseCards = (cs || []).map((c: any) => {
            const sIds = (sections || []).filter((x: any) => x.course_id === c.id).map((x: any) => x.id);
            const cl = (lessons || []).filter((l: any) => sIds.includes(l.section_id));
            return { id: String(c.id), title: c.title || "", thumb: thumbUrl(c.thumbnail), done: cl.filter((l: any) => done.has(l.id)).length, total: cl.length };
          });
          // اللي لسه مخلصش الأول، وبعدين الأعلى تقدّم
          courseCards.sort((a, b) => {
            const fa = a.total > 0 && a.done >= a.total ? 1 : 0;
            const fb = b.total > 0 && b.done >= b.total ? 1 : 0;
            if (fa !== fb) return fa - fb;
            return (b.total ? b.done / b.total : 0) - (a.total ? a.done / a.total : 0);
          });
        }
      }

      const { data: exams } = await supabase.from("exam_results").select("percentage, submitted_at").eq("student_id", studentId);
      const ex = exams || [];
      const buckets = Array.from({ length: 7 }, () => ({ sum: 0, n: 0 }));
      ex.forEach((r: any) => {
        if (!r.submitted_at) return;
        const back = dayDiff(now, new Date(r.submitted_at));
        if (back >= 0 && back < 7) {
          buckets[6 - back].sum += Number(r.percentage) || 0;
          buckets[6 - back].n += 1;
        }
      });
      const scores = buckets.map((b) => (b.n ? Math.round(b.sum / b.n) : null));
      const avgScore = ex.length ? Math.round(ex.reduce((a: number, r: any) => a + (Number(r.percentage) || 0), 0) / ex.length) : null;

      if (alive) {
        setS({ active, completedCourses, totalLessons, completedLessons, watchSeconds, watchCount, examsDone: ex.length, avgScore, examsAvailable, week, scores, courses: courseCards });
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [user?.studentId]);

  const pct = s.totalLessons ? Math.round((s.completedLessons / s.totalLessons) * 100) : 0;
  const R = 30;
  const C = 2 * Math.PI * R;
  const watch = formatWatch(s.watchSeconds);
  const first = (user?.name || "").trim().split(/\s+/)[0];

  const tiles = [
    { label: "وقت المذاكرة", value: watch.value, unit: watch.unit, icon: Clock3, c: "#7C3AED" },
    { label: "مشاهدات الدروس", value: String(s.watchCount), unit: "مرة", icon: PlayCircle, c: "#0891B2" },
    { label: "امتحانات خلصتها", value: String(s.examsDone), unit: "امتحان", icon: CheckCircle2, c: "#059669" },
    { label: "متوسط درجاتك", value: s.avgScore === null ? "—" : `${s.avgScore}%`, unit: "", icon: Target, c: "#EA580C" },
  ];

  return (
    <div dir="rtl" className={`so ${part === "home" ? "so-home mb-7" : "so-stats"}`}>
      {part === "home" && (<>
      {/* الهيدر: على الموبايل بيكمّل لون النافبار (Navbar brand) */}
      <div className="so-band">
        <div className="so-greet mb-3 hidden">
          <p className="text-[13px] font-bold text-white/70">أهلاً {first || "يا بطل"} 👋</p>
          <p className="mt-0.5 text-[23px] font-black leading-tight text-white">جاهز تذاكر النهارده؟</p>
        </div>

        <button
          onClick={() => navigate("/dashboard/courses")}
          className="so-hero relative flex w-full items-center gap-4 overflow-hidden rounded-[24px] p-4 text-right text-white"
        >
          <span className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center">
            <svg viewBox="0 0 76 76" className="absolute inset-0 -rotate-90">
              <circle cx="38" cy="38" r={R} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="7" />
              <circle
                cx="38"
                cy="38"
                r={R}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={loading ? C : C - (C * pct) / 100}
                style={{ transition: "stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)" }}
              />
            </svg>
            <span className="text-[19px] font-black tabular-nums">{loading ? "…" : `${pct}%`}</span>
          </span>

          <span className="min-w-0 flex-1">
            <span className="so-hello block text-[12.5px] font-bold text-white/70">أهلاً {first || "يا بطل"} 👋</span>
            <span className="mt-0.5 block text-[17px] font-black leading-snug">
              {loading ? "بنجهّز تقدّمك…" : s.totalLessons ? `خلصت ${s.completedLessons} من ${s.totalLessons} درس` : "ابدأ أول درس النهارده"}
            </span>
            <span className="mt-2 flex flex-wrap gap-1.5">
              <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11.5px] font-black">
                <GraduationCap size={13} /> {s.active} كورس حالي
              </span>
              <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11.5px] font-black">
                <Trophy size={13} /> {s.completedCourses} خلصته
              </span>
            </span>
          </span>
        </button>
      </div>

      {/* كمّل مذاكرتك */}
      <section className="so-continue relative">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <h3 className="so-cont-h so-val text-[16px] font-black"><KTitle text="كمّل مذاكرتك" /></h3>
          {s.courses.length > 0 && (
            <button onClick={() => navigate("/dashboard/courses")} className="so-cont-l so-link flex items-center gap-0.5 text-[12.5px] font-black">
              كل كورساتي <ChevronLeft size={15} />
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col gap-2.5">
            {[0, 1].map((i) => (
              <div key={i} className="so-tile flex items-center gap-3 rounded-[20px] p-2.5">
                <span className="so-skel h-[64px] w-[88px] rounded-[14px]" />
                <span className="flex-1 space-y-2"><span className="so-skel block h-3 w-3/4 rounded" /><span className="so-skel block h-2 w-full rounded" /></span>
              </div>
            ))}
          </div>
        ) : s.courses.length ? (
          <div className="flex flex-col gap-2.5">
            {s.courses.slice(0, 3).map((c) => {
              const cp = c.total ? Math.round((c.done / c.total) * 100) : 0;
              return (
                <button
                  key={c.id}
                  onClick={() => navigate(`/courses/${c.id}`)}
                  className="so-tile flex w-full items-center gap-3 rounded-[20px] p-2.5 text-right active:scale-[.98] transition-transform"
                >
                  <span className="so-thumb relative h-[64px] w-[88px] shrink-0 overflow-hidden rounded-[14px]">
                    {c.thumb && <img src={c.thumb} alt="" loading="lazy" className="h-full w-full object-cover" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="so-val line-clamp-1 block text-[14px] font-black">{c.title}</span>
                    <span className="so-muted mt-0.5 block text-[11.5px] font-bold">
                      {c.total ? `${c.done} من ${c.total} درس` : "لسه مفيش دروس"}
                    </span>
                    <span className="mt-2 flex items-center gap-2">
                      <span className="so-track h-[6px] flex-1 overflow-hidden rounded-full">
                        <span className="so-fill block h-full rounded-full" style={{ width: `${cp}%` }} />
                      </span>
                      <span className="so-val text-[11.5px] font-black tabular-nums">{cp}%</span>
                    </span>
                  </span>
                  <span className="so-go flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                    <ChevronLeft size={17} />
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="so-tile flex flex-col items-center rounded-[22px] px-5 py-7 text-center">
            <span className="so-ico flex h-12 w-12 items-center justify-center rounded-[15px]" style={{ ["--c" as string]: "#7C3AED" }}>
              <GraduationCap size={22} />
            </span>
            <p className="so-val mt-3 text-[15px] font-black">لسه مشتركتش في كورس</p>
            <p className="so-muted mt-1 text-[12px] font-bold">اختار كورسك وابدأ أول درس النهارده</p>
            <button
              onClick={() => navigate(user?.grade ? `/grade/${user.grade}` : "/#courses")}
              className="so-cta mt-4 flex h-11 items-center gap-1.5 rounded-full px-5 text-[13.5px] font-black text-white"
            >
              <LayoutGrid size={16} /> تصفّح الكورسات
            </button>
          </div>
        )}

        {/* اختصار للإحصائيات في الملف الشخصي */}
        <button
          onClick={() => navigate("/profile")}
          className="so-tile mt-3 flex w-full items-center gap-3 rounded-[20px] p-3 text-right active:scale-[.98] transition-transform"
        >
          <span className="so-ico flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]" style={{ ["--c" as string]: "#0891B2" }}>
            <BarChart3 size={19} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="so-val block text-[14px] font-black">إحصائياتك</span>
            <span className="so-muted block text-[11.5px] font-bold">وقتك ونشاطك ودرجاتك في ملفك</span>
          </span>
          <ChevronLeft size={18} className="so-muted shrink-0" />
        </button>
      </section>
      </>)}

      {part === "rings" && (() => {
        const lessonPct = s.totalLessons ? Math.round((s.completedLessons / s.totalLessons) * 100) : 0;
        const timePct = Math.min(1, s.watchSeconds / (10 * 3600)); // هدف ١٠ ساعات
        const avg = s.avgScore ?? 0;
        const weekTotal = s.week.reduce((t, d) => t + d.cur, 0);
        const best = s.week.reduce((b, d) => (d.cur > b.cur ? d : b), s.week[0]);
        const cells = [...s.week.map((d) => d.prev), ...s.week.map((d) => d.cur)];
        const maxC = Math.max(1, ...cells);
        const lvl = (v: number) => (v <= 0 ? 0 : v >= maxC ? 4 : Math.min(3, Math.ceil((v / maxC) * 3)));
        const RR = 34, CC = 2 * Math.PI * RR;
        return (
          <section className="pt-1">
            {/* ٣ دواير زي الريفرنس */}
            <div className="grid grid-cols-3 gap-2">
              {/* وقت المذاكرة — شرطات */}
              <div className="flex flex-col items-center">
                <span className="relative flex h-[92px] w-[92px] items-center justify-center">
                  <svg viewBox="0 0 92 92" className="absolute inset-0">
                    {Array.from({ length: 48 }).map((_, i) => {
                      const ang = (i / 48) * Math.PI * 2 - Math.PI / 2;
                      const on = i / 48 < timePct;
                      return (
                        <line key={i} x1={46 + Math.cos(ang) * 36} y1={46 + Math.sin(ang) * 36} x2={46 + Math.cos(ang) * 43} y2={46 + Math.sin(ang) * 43}
                          strokeWidth="2.2" strokeLinecap="round" className={on ? "sr-tick-on" : "sr-tick"} />
                      );
                    })}
                  </svg>
                  <span className="so-val text-[19px] font-black tabular-nums leading-none">{loading ? "…" : watch.value}<span className="so-muted text-[10px] font-bold"> {watch.unit === "ساعة" ? "س" : "د"}</span></span>
                </span>
                <span className="so-muted mt-1.5 text-[11.5px] font-bold">وقت المذاكرة</span>
              </div>
              {/* الدروس — موجة */}
              <div className="flex flex-col items-center">
                <span className="sr-wave relative flex h-[92px] w-[92px] items-center justify-center overflow-hidden rounded-full">
                  <span className="sr-water absolute inset-x-0 bottom-0 transition-[height] duration-1000" style={{ height: `${loading ? 0 : Math.max(6, lessonPct)}%` }} />
                  <span className="relative text-[19px] font-black tabular-nums leading-none sr-wave-t">{loading ? "…" : `${lessonPct}%`}</span>
                </span>
                <span className="so-muted mt-1.5 text-[11.5px] font-bold">الدروس</span>
              </div>
              {/* متوسط الدرجات — قوس */}
              <div className="flex flex-col items-center">
                <span className="relative flex h-[92px] w-[92px] items-center justify-center">
                  <svg viewBox="0 0 92 92" className="absolute inset-0 -rotate-90">
                    <circle cx="46" cy="46" r={RR} fill="none" strokeWidth="7" className="sr-arc-bg" />
                    <circle cx="46" cy="46" r={RR} fill="none" strokeWidth="7" strokeLinecap="round" className="sr-arc"
                      strokeDasharray={CC} strokeDashoffset={loading ? CC : CC - (CC * avg) / 100} style={{ transition: "stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)" }} />
                  </svg>
                  <span className="so-val text-[19px] font-black tabular-nums leading-none">{loading ? "…" : s.avgScore === null ? "—" : `${avg}%`}</span>
                </span>
                <span className="so-muted mt-1.5 text-[11.5px] font-bold">متوسط درجاتك</span>
              </div>
            </div>

            <div className="sr-line my-5 h-px" />

            <h3 className="so-val text-[16px] font-black"><KTitle text="آخر أسبوعين" n={2} /></h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { k: "أنشط يوم", v: best && best.cur > 0 ? best.day : "—" },
                { k: "دروس الأسبوع", v: String(weekTotal) },
                { k: "امتحانات", v: String(s.examsDone) },
              ].map((x) => (
                <div key={x.k} className="sr-card rounded-[16px] px-3 py-3">
                  <p className="so-muted text-[11px] font-bold">{x.k}</p>
                  <p className="so-val mt-1 text-[17px] font-black">{loading ? "…" : x.v}</p>
                </div>
              ))}
            </div>

            {/* خريطة النشاط: الأسبوع اللي فات فوق، والأسبوع ده تحت */}
            <div className="sr-card mt-2 rounded-[18px] p-3">
              <div className="grid grid-cols-7 gap-1.5">
                {cells.map((v, i) => (
                  <span key={i} className={`sr-c sr-c${lvl(v)} h-[22px] rounded-[7px] ${i === 13 ? "sr-today" : ""}`} title={`${v} درس`} />
                ))}
              </div>
              <div className="so-muted mt-2 flex items-center justify-between text-[10px] font-bold">
                <span>أقل</span>
                <span className="flex items-center gap-1">{[0, 1, 2, 3, 4].map((l) => <span key={l} className={`sr-c sr-c${l} h-2.5 w-2.5 rounded-[3px]`} />)}</span>
                <span>أكتر</span>
              </div>
            </div>
          </section>
        );
      })()}

      {part === "stats" && (() => {
        const max = Math.max(1, ...s.week.map((d) => d.cur));
        const weekTotal = s.week.reduce((t, d) => t + d.cur, 0);
        const prevTotal = s.week.reduce((t, d) => t + d.prev, 0);
        const diff = weekTotal - prevTotal;
        const lessonPct = s.totalLessons ? Math.round((s.completedLessons / s.totalLessons) * 100) : 0;
        const examPct = s.examsAvailable ? Math.min(100, Math.round((s.examsDone / s.examsAvailable) * 100)) : 0;
        return (
          <section className="so-tile rounded-[24px] p-4">
            <div className="flex items-center justify-between">
              <h3 className="so-val text-[16px] font-black"><KTitle text="إحصائياتك" n={2} /></h3>
              <span className="so-muted text-[11.5px] font-bold">آخر 7 أيام</span>
            </div>

            {/* ٤ أرقام في كارت واحد */}
            <div className="so-cells mt-3 grid grid-cols-4 overflow-hidden rounded-[18px]">
              {tiles.map((t) => {
                const Icon = t.icon;
                return (
                  <div key={t.label} className="so-cell flex flex-col items-center px-1 py-3 text-center">
                    <Icon size={17} className="so-cell-i" style={{ ["--c" as string]: t.c }} />
                    <span className="so-val mt-1.5 text-[15px] font-black leading-none tabular-nums">{loading ? "…" : t.value}</span>
                    <span className="so-muted mt-1 text-[10px] font-bold leading-tight">{t.unit ? `${t.unit}` : "متوسط"}</span>
                  </div>
                );
              })}
            </div>
            <div className="so-muted mt-1.5 grid grid-cols-4 text-center text-[9.5px] font-bold">
              {tiles.map((t) => <span key={t.label} className="truncate px-0.5">{t.label}</span>)}
            </div>

            {/* نشاط الأسبوع — أعمدة صغيرة */}
            <div className="mt-4 flex items-end justify-between gap-1.5">
              <div>
                <p className="so-val text-[13.5px] font-black">نشاطك</p>
                <p className="so-muted text-[11px] font-bold">
                  {weekTotal} درس الأسبوع ده
                  {prevTotal > 0 && <span className={diff >= 0 ? "text-emerald-500" : "text-rose-500"}> · {diff >= 0 ? "+" : ""}{diff}</span>}
                </p>
              </div>
              <div className="flex h-[56px] items-end gap-[6px]">
                {s.week.map((d, i) => (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <span className={`w-[16px] rounded-[5px] ${i === 6 ? "so-bar-today" : "so-bar"}`} style={{ height: `${Math.max(5, (d.cur / max) * 42)}px` }} />
                    <span className={`h-[11px] text-[8.5px] font-bold ${i === 6 ? "so-val" : "so-muted"}`}>{i === 6 ? "النهارده" : ""}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* التقدّم */}
            <div className="mt-4 space-y-3">
              {[
                { l: "الدروس", v: `${s.completedLessons} من ${s.totalLessons}`, p: lessonPct, c: "#5800a9" },
                { l: "الامتحانات", v: `${s.examsDone} من ${s.examsAvailable}`, p: examPct, c: "#EACD2C" },
              ].map((r) => (
                <div key={r.l}>
                  <div className="mb-1.5 flex items-center justify-between text-[12px] font-black">
                    <span className="so-val">{r.l}</span>
                    <span className="so-muted tabular-nums">{loading ? "…" : `${r.v} · ${r.p}%`}</span>
                  </div>
                  <div className="so-track h-[7px] overflow-hidden rounded-full">
                    <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${loading ? 0 : r.p}%`, background: r.c }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })()}

      <style>{`
        .so-hero { background: #5800a9; }
        html.dark .so-hero { background: #4C0396; }
        .so-hero::before { content: ""; position: absolute; width: 170px; height: 170px; left: -50px; top: -70px; border-radius: 999px; border: 24px solid rgba(255,255,255,.06); pointer-events: none; }
        .so-hero::after { content: ""; position: absolute; width: 90px; height: 90px; left: 40px; bottom: -55px; border-radius: 999px; background: rgba(255,255,255,.05); pointer-events: none; }
        .so-tile { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC, 0 10px 26px -20px rgba(40,0,90,.35); }
        html.dark .so-tile { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
        @media (max-width: 767px) {
          .so-band { margin: -88px -16px 0; padding: 84px 16px 56px; background: #5800a9; border-radius: 0 0 34px 34px; position: relative; overflow: hidden; }
          html.dark .so-band { background: #2A0A50; }
          .so-band::before { content: ""; position: absolute; width: 220px; height: 220px; left: -80px; bottom: -120px; border-radius: 999px; border: 30px solid rgba(255,255,255,.05); pointer-events: none; }
          .so-greet { display: block !important; position: relative; }
          .so-hello { display: none; }
          .so-hero { background: rgba(255,255,255,.1) !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.16); }
          .so-hero::before, .so-hero::after { display: none; }
          .so-home .so-continue { margin-top: -44px; }
          .so-home .so-cont-h, .so-home .so-cont-l { color: #FFFFFF !important; }
          .so-home .so-cont-l { opacity: .85; }
        }
        .so-val { color: #1A1033; }
        .sr-tick { stroke: #EAEAEC; } html.dark .sr-tick { stroke: #2A2A30; }
        .sr-tick-on { stroke: #5800a9; } html.dark .sr-tick-on { stroke: #B348FE; }
        .sr-wave { background: #F2F2F3; box-shadow: inset 0 0 0 4px #FFFFFF, 0 0 0 1px #D9D9DC; } html.dark .sr-wave { background: #18181C; box-shadow: inset 0 0 0 4px #000, 0 0 0 1px #2A2A30; }
        .sr-water { background: #EACD2C; border-radius: 40% 40% 0 0 / 14px 14px 0 0; }
        .sr-wave-t { color: #1A1033; } html.dark .sr-wave-t { color: #FFFFFF; mix-blend-mode: normal; }
        .sr-arc-bg { stroke: #F2F2F3; } html.dark .sr-arc-bg { stroke: #22222A; }
        .sr-arc { stroke: #5800a9; } html.dark .sr-arc { stroke: #EACD2C; }
        .sr-line { background: #EAEAEC; } html.dark .sr-line { background: #1F1F24; }
        .sr-card { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .sr-card { background: #141417; box-shadow: inset 0 0 0 1px #222227; }
        .sr-c0 { background: #EAEAEC; } html.dark .sr-c0 { background: #1E1E23; }
        .sr-c1 { background: #D9C2F5; } html.dark .sr-c1 { background: #3B2366; }
        .sr-c2 { background: #9B59E6; } html.dark .sr-c2 { background: #6D28D9; }
        .sr-c3 { background: #5800a9; } html.dark .sr-c3 { background: #9B59E6; }
        .sr-c4 { background: #EACD2C; }
        .sr-today { box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 3.5px #5800a9; } html.dark .sr-today { box-shadow: 0 0 0 2px #141417, 0 0 0 3.5px #EACD2C; }
        .so-cells { background: #F6F6F7; } html.dark .so-cells { background: #18181C; }
        .so-cell + .so-cell { box-shadow: inset -1px 0 0 #EAEAEC; } html.dark .so-cell + .so-cell { box-shadow: inset -1px 0 0 #26262B; }
        .so-cell-i { color: var(--c); } html.dark .so-cell-i { color: color-mix(in srgb, var(--c) 60%, white); }
        .so-bar { background: #F2F2F3; } html.dark .so-bar { background: #2A2633; }
        .so-bar-today { background: #5800a9; } html.dark .so-bar-today { background: #EACD2C; }
        .so-link { color: #5800a9; }
        html.dark .so-link { color: #EACD2C; }
        .so-thumb { background: #F2F2F3; }
        html.dark .so-thumb { background: #1F1F24; }
        .so-track { background: #F2F2F3; }
        html.dark .so-track { background: #26242C; }
        .so-fill { background: #5800a9; transition: width 1s cubic-bezier(.2,.8,.2,1); }
        html.dark .so-fill { background: #B348FE; }
        .so-go { background: #F2F2F3; color: #5800a9; }
        html.dark .so-go { background: #1F1F24; color: #E9D5FF; }
        .so-cta { background: #5800a9; }
        .so-skel { background: #F2F2F3; animation: so-pulse 1.2s ease-in-out infinite; }
        html.dark .so-skel { background: #1E1E22; }
        @keyframes so-pulse { 50% { opacity: .5; } }
        html.dark .so-val { color: #F5F3F7; }
        .so-muted { color: #74747C; }
        html.dark .so-muted { color: #8E8E98; }
        .so-ico { color: var(--c); background: color-mix(in srgb, var(--c) 12%, transparent); }
        html.dark .so-ico { color: color-mix(in srgb, var(--c) 55%, white); background: color-mix(in srgb, var(--c) 20%, transparent); }
        .so-prev { background: #F2F2F3; }
        html.dark .so-prev { background: #24222B; }
        .so-ring-bg { stroke: color-mix(in srgb, var(--c) 14%, transparent); }
        .so-ring { stroke: var(--c); }
        html.dark .so-ring { stroke: color-mix(in srgb, var(--c) 70%, white); }
        .so-grid { stroke: #EAEAEC; }
        html.dark .so-grid { stroke: #26262B; }
        .so-line { stroke: #EA580C; }
        .so-dot { fill: #FFFFFF; stroke: #EA580C; stroke-width: 3; }
        html.dark .so-dot { fill: #141417; }
        .so-dot-t { fill: #9A3412; }
        html.dark .so-dot-t { fill: #FDBA74; }
      `}</style>
    </div>
  );
}
