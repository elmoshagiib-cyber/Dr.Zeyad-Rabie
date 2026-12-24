/**
 * الرئيسية على الموبايل تحت الكورسات و"كمّل من آخر فيديو":
 *  أهم حاجة عليك (كارت كبير) → أسبوعك في أنابيب اختبار → سؤال النهارده → أدوات المذاكرة برسوماتها.
 *  اللي موجود في الشريط اللي تحت أو النافبار (واجبات، امتحانات، كورسات، إشعارات) مش بيتكرر هنا.
 */
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiCaretLeftBold, PiQrCodeBold, PiHourglassMediumFill, PiCheckBold, PiXBold, PiSwordFill, PiNotebookFill, PiCalendarCheckFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { kashida } from "@/components/ui/KTitle";
import { MWorkList } from "@/components/mobile/MKit";
import { Flask } from "@/components/ui/ChemDoodles";
import { FEATURE_ART, FeatureArtStyles } from "@/features/home/components/FeatureArt";
import { activeCourseIds, byDue, dueLabel, pendingExams, pendingHomeworks, type WorkItem } from "@/lib/studentWork";

export type HomeStats = { courses: number; homeworks: WorkItem[]; exams: WorkItem[]; expiring: { id: string; title: string; days: number }[] } | null;

export function useHomeStats(): HomeStats {
  const { user } = useApp();
  const [st, setSt] = useState<HomeStats>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const sid = user?.studentId;
      if (!sid) return;
      const ids = await activeCourseIds(sid);
      const [homeworks, exams, subs] = await Promise.all([
        pendingHomeworks(sid, ids).catch(() => [] as WorkItem[]),
        pendingExams(sid, ids).catch(() => [] as WorkItem[]),
        supabase.from("student_courses").select("course_id, active, expires_at, courses(title)").eq("student_id", sid),
      ]);
      const expiring = (subs.data || [])
        .filter((r: any) => r.active && r.expires_at)
        .map((r: any) => ({ id: String(r.course_id), title: r.courses?.title || "الكورس", days: Math.ceil((new Date(r.expires_at).getTime() - Date.now()) / 864e5) }))
        .filter((r) => r.days > 0 && r.days <= 7)
        .sort((a, b) => a.days - b.days);
      if (alive) setSt({ courses: ids.length, homeworks, exams, expiring });
    })();
    return () => {
      alive = false;
    };
  }, [user?.studentId]);
  return st;
}

const EASE = [0.22, 0.8, 0.24, 1] as const;
const [, LabArt, , MistakesArt, ChampsArt] = FEATURE_ART;

const Section = ({ title, action, children }: { title?: string; action?: { label: string; onClick: () => void }; children: ReactNode }) => (
  <motion.section className="mt-9 px-4" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.45, ease: EASE }}>
    {title && (
      <div className="mb-3 flex items-end justify-between">
        <h2 className="hf-title text-[18px] font-black leading-[1.6]">{kashida(title, 2)}</h2>
        {action && <button onClick={action.onClick} className="hf-link flex items-center gap-0.5 py-1 text-[12.5px] font-black">{action.label} <PiCaretLeftBold size={13} /></button>}
      </div>
    )}
    {children}
  </motion.section>
);

/** الكارت البنفسجي الكبير: حاجة واحدة بس، وزرار واحد */
const BigCard = ({ tag, due, late, title, sub, cta, onClick }: { tag: string; due?: string; late?: boolean; title: string; sub?: string; cta: string; onClick: () => void }) => (
  <div className="hx-big relative overflow-hidden rounded-[28px] p-5">
    <span aria-hidden className="hx-big-art pointer-events-none absolute -bottom-7 -left-7 block w-[170px] -rotate-12"><Flask /></span>
    <div className="relative flex items-center justify-between gap-3">
      <span className="text-[14px] font-extrabold opacity-85">{tag}</span>
      {due && <span className={`rounded-full px-3 py-1 text-[13px] font-black leading-[1.5] ${late ? "bg-white text-[#B42318]" : "bg-[#EACD2C] text-[#17112B]"}`}>{due}</span>}
    </div>
    <h3 className="relative mt-3 line-clamp-2 text-[23px] font-black leading-[1.45]">{title}</h3>
    {sub && <p className="relative mt-0.5 line-clamp-1 text-[13.5px] font-bold opacity-80">{sub}</p>}
    <button type="button" onClick={onClick} className="relative mt-5 h-[54px] w-full rounded-[18px] bg-white text-[16.5px] font-black text-[#4814B0] active:scale-[.98]">{cta}</button>
  </div>
);

export function HomeMore({ stats }: { stats: HomeStats }) {
  return (
    <>
      <HomeWork stats={stats} />
      {!!stats?.courses && <WeekTubes />}
      <DailyQuestion />
      <HomeTools />
      <HomeStyle />
    </>
  );
}

/** عليك دلوقتي + الحصة المفتوحة + الاشتراك اللي قرّب يخلص */
export function HomeWork({ stats }: { stats: HomeStats }) {
  const navigate = useNavigate();
  const { user } = useApp();
  const work = stats ? [...stats.homeworks, ...stats.exams].sort(byDue) : [];
  const top = work[0];
  const due = dueLabel(top?.due);

  return (
    <>
      <OpenSessionBanner />

      {/* أهم حاجة عليك */}
      {!stats ? (
        <section className="mt-9 px-4"><div className="hf-skel h-[210px] rounded-[28px]" /></section>
      ) : !stats.courses ? (
        <Section title="ابدأ من هنا">
          <BigCard tag="لسه مش مشترك في كورس" title="اختار كورس وابدأ أول درس" sub="واجباتك وامتحاناتك هتظهر هنا بمواعيدها" cta="شوف كورسات صفّي" onClick={() => navigate(user?.grade ? `/grade/${user.grade}` : "/")} />
        </Section>
      ) : top ? (
        <Section title="عليك دلوقتي" action={work.length > 3 ? { label: "الكل", onClick: () => navigate("/dashboard/homework") } : undefined}>
          <BigCard tag={top.kind === "exam" ? `امتحان${top.minutes ? ` · ${top.minutes} دقيقة` : ""}` : "واجب"} due={due?.text} late={due?.tone === "late"} title={top.title} sub={top.course} cta={top.kind === "exam" ? "ابدأ الامتحان" : "حلّ الواجب"} onClick={() => navigate(top.to)} />
          {work.length > 1 && <div className="mt-2.5"><MWorkList items={work.slice(1, 3)} /></div>}
        </Section>
      ) : (
        <Section title="عليك دلوقتي">
          <button type="button" onClick={() => navigate("/dashboard/mistakes")} className="hx-soft flex w-full items-center gap-3.5 rounded-[24px] p-4 text-right active:scale-[.985]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white"><PiCheckBold size={22} /></span>
            <span className="min-w-0 flex-1">
              <span className="hx-t block text-[16px] font-black">خلّصت كل اللي عليك</span>
              <span className="hx-m mt-0.5 block text-[13px] font-bold">وقت حلو تراجع فيه أخطاءك</span>
            </span>
            <PiCaretLeftBold size={17} className="hx-m shrink-0" />
          </button>
        </Section>
      )}

      {/* اشتراك قرّب يخلص */}
      {stats?.expiring.slice(0, 1).map((e) => (
        <section key={e.id} className="mt-2.5 px-4">
          <button onClick={() => navigate(`/courses/${e.id}`, coursePeek(e))} className="hx-soft flex w-full items-center gap-3.5 rounded-[24px] p-4 text-right active:scale-[.985]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]"><PiHourglassMediumFill size={22} /></span>
            <span className="min-w-0 flex-1">
              <span className="hx-t block text-[15px] font-black">
                {e.days === 1 ? "اشتراكك بيخلص بكرة" : e.days === 2 ? "فاضل يومين على اشتراكك" : `فاضل ${e.days} أيام على اشتراكك`}
              </span>
              <span className="hx-m mt-0.5 line-clamp-1 block text-[13px] font-bold">{e.title}</span>
            </span>
            <PiCaretLeftBold size={17} className="hx-m shrink-0" />
          </button>
        </section>
      ))}
    </>
  );
}

/** أدوات المذاكرة */
export function HomeTools() {
  const navigate = useNavigate();
  const { user } = useApp();
  const center = user?.studyType === "center";
  const rank = useRank(user?.studentId);
  const pills = [
    { label: "المسابقة", I: PiSwordFill, go: () => navigate("/dashboard/forum") },
    // نفس الحدث اللي القايمة الجانبية بتفتح بيه النوتة
    { label: "نوتتي", I: PiNotebookFill, go: () => window.dispatchEvent(new Event("open-student-notes")) },
    ...(center ? [{ label: "حضوري", I: PiCalendarCheckFill, go: () => navigate("/dashboard/attendance") }] : []),
  ];

  return (
    <>
      {/* أدوات المذاكرة */}
      <Section title="ذاكر بطريقتك">
        <div className="hx-tools fa-live grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => navigate("/dashboard/chemistry-lab")} className="hx-y relative col-span-2 h-[158px] overflow-hidden rounded-[28px] text-right active:scale-[.985]">
            <span aria-hidden className="absolute bottom-0 left-0 top-3 w-[54%]"><LabArt /></span>
            <span className="absolute right-5 top-5 w-[42%]">
              <b className="block text-[22px] font-black leading-[1.4]">المعمل</b>
              <span className="block text-[13.5px] font-bold leading-[1.6] opacity-80">جرّب التفاعلات بإيدك</span>
            </span>
          </button>
          <button type="button" onClick={() => navigate("/dashboard/leaderboard")} className="hx-p relative h-[212px] overflow-hidden rounded-[28px] text-right active:scale-[.985]">
            <span aria-hidden className="absolute inset-x-3 bottom-0 h-[118px]"><ChampsArt /></span>
            <span className="absolute inset-x-4 top-4">
              <b className="block text-[19px] font-black leading-[1.4]">الأبطال</b>
              <span className="block text-[13px] font-bold leading-[1.6] opacity-90">{rank ? `ترتيبك ${rank} على صفّك` : "أوائل صفّك"}</span>
            </span>
          </button>
          <button type="button" onClick={() => navigate("/dashboard/mistakes")} className="hx-y relative h-[212px] overflow-hidden rounded-[28px] text-right active:scale-[.985]">
            <span aria-hidden className="absolute inset-x-3 bottom-3 h-[116px]"><MistakesArt /></span>
            <span className="absolute inset-x-4 top-4">
              <b className="block text-[19px] font-black leading-[1.4]">أخطائي</b>
              <span className="block text-[13px] font-bold leading-[1.6] opacity-80">راجعها وحلّها صح</span>
            </span>
          </button>
        </div>
        <div className="mt-2.5 grid gap-2.5" style={{ gridTemplateColumns: `repeat(${pills.length}, minmax(0, 1fr))` }}>
          {pills.map((x) => (
            <button key={x.label} type="button" onClick={x.go} className="hx-soft hx-t flex h-[60px] items-center justify-center gap-2 rounded-[22px] text-[15px] font-black active:scale-[.97]"><x.I size={21} className="hx-i shrink-0" /> {x.label}</button>
          ))}
        </div>
      </Section>
      <FeatureArtStyles />
    </>
  );
}

export const HomeStyle = () => (
  <style>{`
        .hx-big, .hx-p { background: #6323E6; color: #FFFFFF; } .hx-y { background: #EACD2C; color: #17112B; }
        .hx-big-art { color: rgba(255,255,255,.2); }
        .hx-soft { background: #F4F4F5; } html.dark .hx-soft { background: #17171A; }
        .hx-t { color: #14101F; } html.dark .hx-t { color: #F5F5F7; }
        .hx-m { color: #66666E; } html.dark .hx-m { color: #9A9AA3; }
        .hx-i { color: #6323E6; } html.dark .hx-i { color: #EACD2C; }
        .hx-tube { background: #FFFFFF; box-shadow: inset 0 0 0 2.5px #D3D3D8; } html.dark .hx-tube { background: #0C0C0E; box-shadow: inset 0 0 0 2.5px #3B3B42; }
        .hx-rim { background: #D3D3D8; } html.dark .hx-rim { background: #3B3B42; }
        .hx-rack { background: #E2E2E6; } html.dark .hx-rack { background: #2A2A2F; }
        .hx-opt { background: #FFFFFF; box-shadow: inset 0 0 0 1.5px #E2E2E6; } html.dark .hx-opt { background: #222226; box-shadow: none; }
        .hx-opt--ok { background: #15803D !important; color: #FFFFFF !important; box-shadow: none; } .hx-opt--no { background: #C0362C !important; color: #FFFFFF !important; box-shadow: none; } .hx-opt--off { opacity: .5; }
        .hf button, .ws button { -webkit-tap-highlight-color: transparent; } .hf button:focus-visible, .ws button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
  `}</style>
);

/** ترتيب الطالب على صفّه، لو ليه ترتيب */
function useRank(sid?: number | string | null) {
  const [r, setR] = useState<number | null>(null);
  useEffect(() => {
    if (!sid) return;
    let alive = true;
    supabase.from("leaderboard_view").select("rank_in_grade, points").eq("student_id", sid).limit(1).then(({ data }: any) => {
      const x = data?.[0];
      if (alive) setR(x && Number(x.points) > 0 ? Number(x.rank_in_grade) || null : null);
    });
    return () => { alive = false; };
  }, [sid]);
  return r;
}

/** طالب سنتر وفيه حصة مفتوحة دلوقتي → زرار تسجيل الحضور */
function OpenSessionBanner() {
  const navigate = useNavigate();
  const { user } = useApp();
  const [open, setOpen] = useState<{ title: string } | null>(null);
  useEffect(() => {
    if (user?.studyType !== "center") return;
    let alive = true;
    supabase.rpc("my_attendance").then(({ data }: any) => {
      const o = data?.center ? (data.sessions || []).find((x: any) => x.status === "open") : null;
      if (alive) setOpen(o ? { title: o.title } : null);
    });
    return () => {
      alive = false;
    };
  }, [user?.studyType]);
  if (!open) return null;
  return (
    <section className="mt-8 px-4">
      <motion.button whileTap={{ scale: 0.98 }} onClick={() => navigate("/attendance/scan")} className="flex w-full items-center gap-3 rounded-[24px] bg-[#15803D] p-4 text-right text-white">
        <PiQrCodeBold size={30} className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-black">سجّل حضورك دلوقتي</span>
          <span className="mt-0.5 block truncate text-[12.5px] font-bold text-white/85">{open.title}</span>
        </span>
        <PiCaretLeftBold size={16} className="shrink-0" />
      </motion.button>
    </section>
  );
}

/** أسبوعك: أنبوبة اختبار لكل يوم، بتتملي على قد الدروس اللي اتفرجت عليها */
export function WeekTubes() {
  const navigate = useNavigate();
  const { user } = useApp();
  const [d, setD] = useState<{ days: { key: string; n: number; label: string; today: boolean }[]; week: number; done: number; streak: number } | null>(null);
  useEffect(() => {
    if (!user?.studentId) return;
    let alive = true;
    (async () => {
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const { data } = await supabase.from("lesson_progress").select("last_watched_at, is_completed")
        .eq("student_id", user.studentId).gte("last_watched_at", since).limit(500);
      const rows: any[] = data || [];
      const k = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
      const per: Record<string, number> = {};
      rows.forEach((r) => { if (r.last_watched_at) { const kk = k(new Date(r.last_watched_at)); per[kk] = (per[kk] || 0) + 1; } });
      const names = ["ح", "ن", "ث", "ر", "خ", "ج", "س"];
      const days = Array.from({ length: 7 }, (_, i) => {
        const x = new Date(Date.now() - (6 - i) * 864e5);
        return { key: k(x), n: per[k(x)] || 0, label: names[x.getDay()], today: i === 6 };
      });
      const weekAgo = Date.now() - 7 * 864e5;
      const wk = rows.filter((r) => new Date(r.last_watched_at).getTime() >= weekAgo);
      let streak = 0;
      for (let i = 0; i < 30; i++) {
        const has = per[k(new Date(Date.now() - i * 864e5))];
        if (has) streak++; else if (i > 0) break;
      }
      if (alive) setD({ days, week: wk.length, done: wk.filter((r) => r.is_completed).length, streak });
    })();
    return () => { alive = false; };
  }, [user?.studentId]);
  if (!d) return null;
  const max = Math.max(2, ...d.days.map((x) => x.n));
  const s = d.streak;
  return (
    <Section title="أسبوعك" action={{ label: "إحصائياتي", onClick: () => navigate("/profile") }}>
      <div className="hx-soft rounded-[28px] p-5">
        <p className="hx-t text-[21px] font-black leading-[1.5]">{s === 0 ? "ابدأ سلسلتك النهارده" : s === 1 ? "أول يوم في السلسلة" : s === 2 ? "يومين ورا بعض" : `${s} ${s <= 10 ? "أيام" : "يوم"} ورا بعض`}</p>
        <p className="hx-m text-[13.5px] font-bold leading-[1.7]">{d.week ? `${lessons(d.week)} الأسبوع ده${d.done ? `، خلّصت منهم ${d.done}` : ""}` : "اتفرج على درس واحد وأول أنبوبة تتملي"}</p>
        <div className="relative mt-5 flex justify-between px-1">
          <span aria-hidden className="hx-rack absolute inset-x-0 top-[26px] h-[9px] rounded-full" />
          {d.days.map((x, i) => (
            <div key={x.key} className="relative flex flex-col items-center" aria-label={`${x.label}: ${x.n}`}>
              <span className="hx-rim relative z-10 h-[6px] w-[36px] rounded-full" />
              <span className="hx-tube relative -mt-[2px] block h-[92px] w-[28px] overflow-hidden rounded-b-full">
                <span className="absolute inset-[5px] top-0 block overflow-hidden rounded-b-full">
                  <motion.span initial={{ height: 0 }} whileInView={{ height: x.n ? `${28 + (x.n / max) * 54}%` : 0 }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.15 + i * 0.07, ease: EASE }}
                    className={`absolute inset-x-0 bottom-0 block rounded-t-[3px] ${x.today ? "bg-[#EACD2C]" : "bg-[#6323E6]"}`} />
                </span>
              </span>
              <span className={`mt-2 text-[13px] font-black ${x.today ? "hx-t" : "hx-m"}`}>{x.label}</span>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
const lessons = (n: number) => (n === 1 ? "درس واحد" : n === 2 ? "درسين" : n <= 10 ? `${n} دروس` : `${n} درس`);

/** سؤال كيميا كل يوم: [السؤال، الاختيارات، رقم الصح، ليه] */
const QUESTIONS: [string, string[], number, string][] = [
  ["الماء بيوصل لأعلى كثافة عند كام درجة؟", ["0°م", "4°م", "100°م"], 1, "عند 4°م، وعشان كده التلج أخف وبيطفو فوق الميه."],
  ["مين أعلى عنصر في السالبية الكهربية؟", ["الفلور", "الأكسجين", "الكلور"], 0, "الفلور حوالي 4 على مقياس باولنج، وده أعلى رقم في الجدول."],
  ["أنهي فلز سائل في درجة حرارة الغرفة؟", ["الصوديوم", "الرصاص", "الزئبق"], 2, "الزئبق فلز سائل، والبروم سائل بس لافلز."],
  ["العامل الحفّاز بيعمل إيه؟", ["بيزود كمية الناتج", "بيقلل طاقة التنشيط", "بيغيّر ثابت الاتزان"], 1, "بيسرّع التفاعل لما بيقلل طاقة التنشيط، ومش بيُستهلك في الآخر."],
  ["إيه اللي بيغيّر قيمة ثابت الاتزان؟", ["درجة الحرارة", "الضغط", "التركيز"], 0, "درجة الحرارة بس. الضغط والتركيز ممكن يحركوا الاتزان من غير ما الثابت يتغير."],
  ["الصوديوم لما يتفاعل مع الماء بيطلّع غاز إيه؟", ["الأكسجين", "ثاني أكسيد الكربون", "الهيدروجين"], 2, "بيتكوّن هيدروكسيد صوديوم ويتصاعد هيدروجين."],
  ["مين أخف فلز في الجدول الدوري؟", ["الألومنيوم", "الليثيوم", "المغنيسيوم"], 1, "الليثيوم أقل الفلزات كثافة، حوالي نص كثافة الماء."],
  ["C₆H₆ دي صيغة إيه؟", ["الهكسان", "الهكسان الحلقي", "البنزين العطري"], 2, "البنزين العطري، وإلكتروناته غير المتمركزة هي سر ثباته."],
  ["العدد الذري للحديد كام؟", ["26", "24", "29"], 0, "الحديد 26، والكروم 24، والنحاس 29."],
  ["الماس معمول من أنهي عنصر؟", ["السيليكون", "الكربون", "البورون"], 1, "كربون نقي زي الجرافيت، والفرق في ترتيب الذرات."],
  ["مين فيهم غاز نبيل؟", ["النيتروجين", "الهيدروجين", "الأرجون"], 2, "الأرجون مستقر لأن غلافه الخارجي مكتمل."],
  ["المول الواحد فيه كام جسيم؟", ["6.02 × 10²³", "3.01 × 10²³", "22.4 × 10²³"], 0, "ده عدد أفوجادرو. أما 22.4 فده حجم مول الغاز باللتر في الظروف القياسية."],
  ["الـ pH بتاع الماء النقي عند 25°م كام؟", ["صفر", "7", "14"], 1, "7 يعني متعادل: أقل من كده حمضي وأعلى قلوي."],
  ["صيغة غاز الأوزون إيه؟", ["O₂", "CO₂", "O₃"], 2, "3 ذرات أكسجين، وبيمتص معظم الأشعة فوق البنفسجية."],
];
export function DailyQuestion() {
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const [q, opts, right, why] = QUESTIONS[day % QUESTIONS.length];
  const [pick, setPick] = useState<number | null>(() => {
    try { const [d, p] = (localStorage.getItem("daily-q") || "").split(":"); return Number(d) === day && p ? Number(p) : null; } catch { return null; }
  });
  const choose = (i: number) => {
    if (pick !== null) return;
    setPick(i);
    try { localStorage.setItem("daily-q", `${day}:${i}`); } catch { /* مش مهم */ }
  };
  return (
    <Section title="سؤال النهارده">
      <div className="hx-soft rounded-[28px] p-5">
        <p className="hx-t text-[18px] font-black leading-[1.65]">{q}</p>
        <div className="mt-4 space-y-2">
          {opts.map((o, i) => {
            const c = pick === null ? "" : i === right ? "hx-opt--ok" : i === pick ? "hx-opt--no" : "hx-opt--off";
            return (
              <button key={o} type="button" disabled={pick !== null} onClick={() => choose(i)} className={`hx-opt hx-t flex h-[52px] w-full items-center justify-between rounded-[18px] px-4 text-[15.5px] font-extrabold transition-colors duration-300 enabled:active:scale-[.98] ${c}`}>
                <bdi>{o}</bdi>{c === "hx-opt--ok" ? <PiCheckBold size={18} /> : c === "hx-opt--no" ? <PiXBold size={18} /> : null}
              </button>
            );
          })}
        </div>
        {pick !== null && (
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} role="status" className="hx-m mt-4 text-[14px] font-bold leading-[1.8]">
            <b className="hx-t font-black">{pick === right ? "برافو عليك. " : "معلش، مش دي. "}</b>{why} <span className="block">سؤال جديد بكرة.</span>
          </motion.p>
        )}
      </div>
    </Section>
  );
}
