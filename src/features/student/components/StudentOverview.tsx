/**
 * ملخص الطالب في أول الصفحة الرئيسية على الموبايل (بدل صفحة "لوحتي" الطويلة).
 * كارت تقدّم + 4 أرقام سريعة + نشاط الأسبوع + الامتحانات + درجاتك. البيانات نفس اللي في DashboardHomePage.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock3, PlayCircle, CheckCircle2, Target, GraduationCap, Trophy } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";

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
};

function formatWatch(sec: number) {
  if (!sec) return { value: "0", unit: "دقيقة" };
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return { value: `${h}:${String(m).padStart(2, "0")}`, unit: "ساعة" };
  return { value: String(Math.max(1, m)), unit: "دقيقة" };
}

export function StudentOverview() {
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
      const active = rows.filter((c: any) => c.active && (!c.expires_at || new Date(c.expires_at) > now)).length;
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
        setS({ active, completedCourses, totalLessons, completedLessons, watchSeconds, watchCount, examsDone: ex.length, avgScore, examsAvailable, week, scores });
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
    <div dir="rtl" className="so mb-7">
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

      {/* الأرقام السريعة */}
      <div className="so-tiles relative mt-3 grid grid-cols-2 gap-2.5">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <div key={t.label} className="so-tile flex items-center gap-3 rounded-[20px] p-3">
              <span className="so-ico flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]" style={{ ["--c" as string]: t.c }}>
                <Icon size={19} strokeWidth={2.2} />
              </span>
              <span className="min-w-0">
                <span className="so-val block truncate text-[18px] font-black leading-tight tabular-nums">
                  {loading ? "…" : t.value}
                  {!loading && t.unit && <span className="so-muted mr-1 text-[11px] font-bold">{t.unit}</span>}
                </span>
                <span className="so-muted block truncate text-[11.5px] font-bold">{t.label}</span>
              </span>
            </div>
          );
        })}
      </div>

      {/* نشاط الأسبوع */}
      <section className="so-tile mt-3 rounded-[22px] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="so-val text-[15px] font-black">نشاطك آخر 7 أيام</h3>
          <span className="so-muted flex items-center gap-3 text-[11px] font-bold">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#5800a9] dark:bg-[#C084FC]" />الأسبوع ده</span>
            <span className="flex items-center gap-1"><span className="so-prev h-2 w-2 rounded-full" />اللي قبله</span>
          </span>
        </div>
        {(() => {
          const max = Math.max(1, ...s.week.flatMap((d) => [d.cur, d.prev]));
          const empty = s.week.every((d) => !d.cur && !d.prev);
          return (
            <>
              <div className="flex h-[92px] items-end gap-2" dir="ltr">
                {s.week.map((d, i) => (
                  <div key={i} className="relative flex h-full flex-1 items-end justify-center">
                    <span className="so-prev absolute bottom-0 w-full max-w-[26px] rounded-[7px]" style={{ height: `${Math.max(6, (d.prev / max) * 100)}%` }} />
                    <span
                      className="relative w-[58%] max-w-[15px] rounded-[6px] bg-[#5800a9] dark:bg-[#C084FC]"
                      style={{ height: `${loading ? 6 : Math.max(d.cur ? 10 : 6, (d.cur / max) * 100)}%`, opacity: d.cur ? 1 : 0.25, transition: "height .8s cubic-bezier(.2,.8,.2,1)" }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex gap-2" dir="ltr">
                {s.week.map((d, i) => (
                  <span key={i} className={`flex-1 text-center text-[10px] font-bold ${i === 6 ? "text-[#5800a9] dark:text-[#D8B4FE]" : "so-muted"}`}>
                    {i === 6 ? "النهارده" : d.day}
                  </span>
                ))}
              </div>
              {empty && !loading && <p className="so-muted mt-2 text-center text-[11.5px] font-bold">ابدأ تتفرج على دروسك وهنعرضلك نشاطك هنا</p>}
            </>
          );
        })()}
      </section>

      {/* الامتحانات + الدروس الفاضلة */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {[
          {
            title: "الامتحانات",
            pct: s.examsAvailable ? Math.min(100, Math.round((s.examsDone / s.examsAvailable) * 100)) : 0,
            line: `${s.examsDone} من ${s.examsAvailable}`,
            c: "#059669",
          },
          {
            title: "الدروس",
            pct,
            line: s.totalLessons ? `فاضلك ${Math.max(0, s.totalLessons - s.completedLessons)} درس` : "مفيش دروس لسه",
            c: "#7C3AED",
          },
        ].map((r) => {
          const rr = 22;
          const cc = 2 * Math.PI * rr;
          return (
            <div key={r.title} className="so-tile flex items-center gap-3 rounded-[20px] p-3">
              <span className="relative flex h-[56px] w-[56px] shrink-0 items-center justify-center" style={{ ["--c" as string]: r.c }}>
                <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90">
                  <circle cx="28" cy="28" r={rr} fill="none" className="so-ring-bg" strokeWidth="6" />
                  <circle
                    cx="28"
                    cy="28"
                    r={rr}
                    fill="none"
                    className="so-ring"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={cc}
                    strokeDashoffset={loading ? cc : cc - (cc * r.pct) / 100}
                    style={{ transition: "stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)" }}
                  />
                </svg>
                <span className="so-val text-[12.5px] font-black tabular-nums">{loading ? "…" : `${r.pct}%`}</span>
              </span>
              <span className="min-w-0">
                <span className="so-val block text-[14.5px] font-black">{r.title}</span>
                <span className="so-muted block truncate text-[11.5px] font-bold">{loading ? "…" : r.line}</span>
              </span>
            </div>
          );
        })}
      </div>

      {/* درجاتك */}
      <section className="so-tile mt-3 rounded-[22px] p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="so-val text-[15px] font-black">درجاتك آخر 7 أيام</h3>
          {s.scores.some((x) => x !== null) && (
            <span className="rounded-full bg-[#FFF4EC] px-2.5 py-1 text-[11.5px] font-black text-[#EA580C] dark:bg-[#EA580C]/15 dark:text-[#FDBA74]">
              أعلى {Math.max(...(s.scores.filter((x) => x !== null) as number[]))}%
            </span>
          )}
        </div>
        {s.scores.some((x) => x !== null) ? (
          (() => {
            const pts = s.scores.map((v, i) => ({ x: 12 + (i * 276) / 6, y: v === null ? null : 78 - (v / 100) * 66, v }));
            const solid = pts.filter((p) => p.y !== null) as { x: number; y: number; v: number }[];
            const path = solid.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ");
            return (
              <>
                <svg viewBox="0 0 300 90" className="h-[96px] w-full overflow-visible">
                  {[12, 45, 78].map((y) => (
                    <line key={y} x1="0" x2="300" y1={y} y2={y} className="so-grid" strokeDasharray="3 5" />
                  ))}
                  {solid.length > 1 && <path d={path} fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="so-line" />}
                  {solid.map((p, i) => (
                    <g key={i}>
                      <circle cx={p.x} cy={p.y} r="5" className="so-dot" />
                      <text x={p.x} y={p.y - 10} textAnchor="middle" className="so-dot-t" fontSize="10" fontWeight="800">{p.v}%</text>
                    </g>
                  ))}
                </svg>
                <div className="flex justify-between px-1" dir="ltr">
                  {s.week.map((d, i) => (
                    <span key={i} className="so-muted w-8 text-center text-[10px] font-bold">{i === 6 ? "النهارده" : d.day}</span>
                  ))}
                </div>
              </>
            );
          })()
        ) : (
          <div className="flex items-center gap-3 rounded-[16px] bg-[#FFF4EC] p-3 dark:bg-[#EA580C]/10">
            <Target size={20} className="shrink-0 text-[#EA580C]" />
            <p className="text-[12.5px] font-bold text-[#9A3412] dark:text-[#FDBA74]">لسه ممتحنتش الأسبوع ده — جرّب امتحان من كورساتك وشوف مستواك</p>
          </div>
        )}
      </section>

      <style>{`
        .so-hero { background: #5800a9; }
        html.dark .so-hero { background: #4C0396; }
        .so-hero::before { content: ""; position: absolute; width: 170px; height: 170px; left: -50px; top: -70px; border-radius: 999px; border: 24px solid rgba(255,255,255,.06); pointer-events: none; }
        .so-hero::after { content: ""; position: absolute; width: 90px; height: 90px; left: 40px; bottom: -55px; border-radius: 999px; background: rgba(255,255,255,.05); pointer-events: none; }
        .so-tile { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EEEAF3, 0 10px 26px -20px rgba(40,0,90,.35); }
        html.dark .so-tile { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
        @media (max-width: 767px) {
          .so-band { margin: -88px -16px 0; padding: 84px 16px 56px; background: #5800a9; border-radius: 0 0 34px 34px; position: relative; overflow: hidden; }
          html.dark .so-band { background: #2A0A50; }
          .so-band::before { content: ""; position: absolute; width: 220px; height: 220px; left: -80px; bottom: -120px; border-radius: 999px; border: 30px solid rgba(255,255,255,.05); pointer-events: none; }
          .so-greet { display: block !important; position: relative; }
          .so-hello { display: none; }
          .so-hero { background: rgba(255,255,255,.1) !important; box-shadow: inset 0 0 0 1px rgba(255,255,255,.16); }
          .so-hero::before, .so-hero::after { display: none; }
          .so-tiles { margin-top: -40px !important; }
        }
        .so-val { color: #1A1033; }
        html.dark .so-val { color: #F5F3F7; }
        .so-muted { color: #8A8A99; }
        html.dark .so-muted { color: #8E8E98; }
        .so-ico { color: var(--c); background: color-mix(in srgb, var(--c) 12%, transparent); }
        html.dark .so-ico { color: color-mix(in srgb, var(--c) 55%, white); background: color-mix(in srgb, var(--c) 20%, transparent); }
        .so-prev { background: #EFE8F8; }
        html.dark .so-prev { background: #24222B; }
        .so-ring-bg { stroke: color-mix(in srgb, var(--c) 14%, transparent); }
        .so-ring { stroke: var(--c); }
        html.dark .so-ring { stroke: color-mix(in srgb, var(--c) 70%, white); }
        .so-grid { stroke: #EEEAF3; }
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
