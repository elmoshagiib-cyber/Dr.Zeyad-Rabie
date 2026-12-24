/**
 * أقسام الرئيسية على الموبايل (تحت الكورسات):
 *  تنبيه الاشتراك + الحصة المفتوحة + "عليك دلوقتي" + وصول سريع + نشاط الأسبوع + معلومة كيميا
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  PiCaretLeftBold, PiWarningCircleDuotone, PiTrophyDuotone, PiFlaskDuotone, PiSwordDuotone, PiBellDuotone, PiCalendarCheckDuotone,
  PiBooksDuotone, PiFireFill, PiPlayCircleFill, PiCheckCircleFill, PiQrCodeBold, PiHourglassMediumDuotone, PiCheckCircleDuotone, PiNotebookDuotone,
} from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { kashida } from "@/components/ui/KTitle";
import { MWorkList } from "@/components/mobile/MKit";
import { activeCourseIds, byDue, pendingExams, pendingHomeworks, type WorkItem } from "@/lib/studentWork";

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

const FACTS = [
  "الماء أعلى كثافة له عند 4°م، وعشان كده التلج بيطفو فوق الميه.",
  "الفلور أعلى العناصر في السالبية الكهربية (حوالي 4 على مقياس باولنج).",
  "الماس والجرافيت الاتنين كربون نقي، الفرق بس في ترتيب الذرات.",
  "الزئبق والبروم هما العنصرين الوحيدين السائلين في درجة حرارة الغرفة.",
  "المول الواحد فيه 6.02 × 10²³ جسيم، وده اسمه عدد أفوجادرو.",
  "المول من أي غاز مثالي حجمه 22.4 لتر في الظروف القياسية (STP).",
  "الـ pH للماء النقي = 7 عند 25°م، يعني متعادل.",
  "العامل الحفّاز بيسرّع التفاعل وبيقلل طاقة التنشيط من غير ما يُستهلك.",
  "الحديد بيصدأ لما يتفاعل مع الأكسجين في وجود الرطوبة.",
  "الصوديوم بيتفاعل بعنف مع الماء ويطلّع غاز الهيدروجين.",
  "الإيثانول غليانه أعلى من ثنائي ميثيل إيثر رغم إن صيغتهم الجزيئية واحدة، بسبب الروابط الهيدروجينية.",
  "الغازات النبيلة مستقرة لأن غلافها الخارجي مكتمل بالإلكترونات.",
  "ثابت الاتزان بيتغير بتغير درجة الحرارة بس، مش بالتركيز ولا الضغط.",
  "الليثيوم أخف فلز في الجدول الدوري.",
  "الأوزون O₃ بيمتص معظم الأشعة فوق البنفسجية اللي جاية من الشمس.",
  "حلقة البنزين C₆H₆ فيها إلكترونات غير متمركزة، وده سر ثباتها.",
  "الذهب من أقل الفلزات نشاطاً، وعشان كده مبيصدّيش.",
  "الهيليوم مبيتجمدش تحت الضغط الجوي العادي مهما بردته.",
];

const Title = ({ children, action }: { children: string; action?: { label: string; onClick: () => void } }) => (
  <div className="mb-3 flex items-end justify-between px-1.5">
    <h2 className="hf-title text-[18px] font-black leading-[1.6]">{kashida(children, 2)}</h2>
    {action && (
      <button onClick={action.onClick} className="hf-link flex items-center gap-0.5 text-[12.5px] font-black">
        {action.label} <PiCaretLeftBold size={13} />
      </button>
    )}
  </div>
);

export function HomeMore({ stats }: { stats: HomeStats }) {
  const navigate = useNavigate();
  const { user } = useApp();
  const center = user?.studyType === "center";
  const day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 864e5);
  const work = stats ? [...stats.homeworks, ...stats.exams].sort(byDue) : [];
  const nHw = stats?.homeworks.length ?? 0;
  const nEx = stats?.exams.length ?? 0;

  const tiles = [
    { label: "أخطائي", to: "/dashboard/mistakes", Icon: PiWarningCircleDuotone },
    { label: "الأبطال", to: "/dashboard/leaderboard", Icon: PiTrophyDuotone },
    { label: "المعمل", to: "/dashboard/chemistry-lab", Icon: PiFlaskDuotone },
    { label: "المسابقة", to: "/dashboard/forum", Icon: PiSwordDuotone },
    { label: "الإشعارات", to: "/dashboard/announcements", Icon: PiBellDuotone },
    { label: "نوتتي", to: "#notes", Icon: PiNotebookDuotone },
    { label: "الكورسات", to: user?.grade ? `/grade/${user.grade}` : "/", Icon: PiBooksDuotone },
    center
      ? { label: "حضوري", to: "/dashboard/attendance", Icon: PiCalendarCheckDuotone }
      : { label: "إحصائياتي", to: "/profile", Icon: PiCheckCircleDuotone },
  ];
  // نفس الحدث اللي القايمة الجانبية بتفتح بيه النوتة
  const go = (to: string) => (to === "#notes" ? window.dispatchEvent(new Event("open-student-notes")) : navigate(to));

  return (
    <>
      {/* اشتراك قرّب يخلص */}
      {stats?.expiring.slice(0, 1).map((e) => (
        <section key={e.id} className="mt-7 px-2.5">
          <button onClick={() => navigate(`/courses/${e.id}`)} className="hx-card flex w-full items-center gap-3 rounded-[20px] p-3.5 text-right">
            <span className="hx-ico flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"><PiHourglassMediumDuotone size={23} /></span>
            <span className="min-w-0 flex-1">
              <span className="hx-t block text-[14.5px] font-black">
                {e.days === 1 ? "اشتراكك بيخلص بكرة" : e.days === 2 ? "فاضل يومين على اشتراكك" : `فاضل ${e.days} أيام على اشتراكك`}
              </span>
              <span className="hx-m mt-0.5 line-clamp-1 block text-[12px] font-bold">{e.title}</span>
            </span>
            <PiCaretLeftBold size={16} className="hx-m shrink-0" />
          </button>
        </section>
      ))}

      <OpenSessionBanner />

      {/* عليك دلوقتي */}
      {stats && stats.courses > 0 && (
        <section className="mt-7 px-2.5">
          <Title action={work.length > 4 ? { label: "الكل", onClick: () => navigate("/dashboard/homework") } : undefined}>عليك دلوقتي</Title>
          {work.length ? (
            <MWorkList items={work.slice(0, 4)} />
          ) : (
            <div className="hx-card flex items-center gap-3 rounded-[20px] p-3.5">
              <PiCheckCircleFill size={26} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                <span className="hx-t block text-[14.5px] font-black">مفيش حاجة متأخرة عليك</span>
                <span className="hx-m mt-0.5 block text-[12px] font-bold">أول ما ينزل واجب أو امتحان هيظهر هنا بميعاده</span>
              </span>
            </div>
          )}
        </section>
      )}

      {/* وصول سريع */}
      <section className="mt-7 px-2.5">
        <Title>وصول سريع</Title>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { label: "الامتحانات", n: nEx, sub: nEx ? "امتحان مستنيك" : "نتايجك ودرجاتك", to: "/dashboard/exams", cls: "hx-a" },
            { label: "الواجبات", n: nHw, sub: nHw ? "مستني تسليم" : "كل واجباتك هنا", to: "/dashboard/homework", cls: "hx-b" },
          ].map((t) => (
            <motion.button key={t.label} whileTap={{ scale: 0.97 }} onClick={() => navigate(t.to)} className={`${t.cls} flex h-[96px] flex-col justify-between rounded-[20px] p-4 text-right`}>
              <span className="flex items-center justify-between">
                <span className="text-[16px] font-black leading-none">{t.label}</span>
                <PiCaretLeftBold size={15} className="opacity-70" />
              </span>
              <span className="flex items-baseline gap-1.5">
                {t.n > 0 && <span className="text-[26px] font-black leading-none tabular-nums">{t.n}</span>}
                <span className="text-[12.5px] font-bold opacity-80">{t.sub}</span>
              </span>
            </motion.button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-y-4">
          {tiles.map((t) => (
            <motion.button key={t.label} whileTap={{ scale: 0.93 }} onClick={() => go(t.to)} className="flex flex-col items-center">
              <span className="hx-ico flex h-[58px] w-[58px] items-center justify-center rounded-[20px]"><t.Icon size={27} /></span>
              <span className="hx-t mt-2 whitespace-nowrap text-[12px] font-bold">{t.label}</span>
            </motion.button>
          ))}
        </div>
      </section>

      <WeekActivity />

      {/* معلومة كيميا */}
      <section className="mt-7 px-2.5">
        <div className="hx-fact rounded-[20px] p-4">
          <p className="hx-fact-k text-[12.5px] font-black">معلومة النهارده</p>
          <p className="hx-t mt-1.5 text-[15px] font-bold leading-[1.85]">{FACTS[day % FACTS.length]}</p>
        </div>
      </section>

      <style>{`
        .hx-a { background: #6323e6; color: #FFFFFF; }
        .hx-b { background: #EACD2C; color: #1F1A05; }
        .hx-card { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .hx-card { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
        .hx-ico { color: #6323e6; background: #F2F2F3; } html.dark .hx-ico { color: #EACD2C; background: #1A1A1E; }
        .hx-t { color: #14101F; } html.dark .hx-t { color: #F5F5F7; }
        .hx-m { color: #74747C; } html.dark .hx-m { color: #8E8E98; }
        .hx-bar { background: #F2F2F3; } html.dark .hx-bar { background: #222228; }
        .hx-bar-on { background: #6323e6; } html.dark .hx-bar-on { background: #EACD2C; }
        .hx-pill { background: #F6F6F7; } html.dark .hx-pill { background: #1B1B20; }
        .hx-pill-i { color: #6323e6; } html.dark .hx-pill-i { color: #EACD2C; }
        .hx-fact { background: #F6F6F7; } html.dark .hx-fact { background: #141417; }
        .hx-fact-k { color: #6323e6; } html.dark .hx-fact-k { color: #EACD2C; }
      `}</style>
    </>
  );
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
    <section className="mt-7 px-2.5">
      <motion.button whileTap={{ scale: 0.98 }} onClick={() => navigate("/attendance/scan")} className="flex w-full items-center gap-3 rounded-[20px] bg-[#15803D] p-4 text-right text-white">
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

/** نشاطك في آخر 7 أيام من سجل مشاهدة الدروس */
function WeekActivity() {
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
  const max = Math.max(1, ...d.days.map((x) => x.n));
  return (
    <section className="mt-7 px-2.5">
      <div className="mb-3 flex items-end justify-between px-1.5">
        <h2 className="hf-title text-[18px] font-black leading-[1.6]">{kashida("نشاطك الأسبوع ده", 2)}</h2>
        <button onClick={() => navigate("/profile")} className="hf-link flex items-center gap-0.5 text-[12.5px] font-black">إحصائياتي <PiCaretLeftBold size={13} /></button>
      </div>
      <div className="hx-card rounded-[22px] p-4">
        <div className="flex items-center gap-3">
          <span className="hx-ico flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px]"><PiFireFill size={25} /></span>
          <div className="min-w-0 flex-1">
            <p className="hx-t text-[16px] font-black leading-tight">{d.streak ? `${d.streak} ${d.streak === 1 ? "يوم" : d.streak <= 10 ? "أيام" : "يوم"} ورا بعض` : "ابدأ سلسلتك النهارده"}</p>
            <p className="hx-m mt-0.5 text-[12px] font-bold">{d.streak ? "ذاكر النهارده عشان السلسلة متقطعش" : "اتفرج على درس واحد وابدأ العدّ"}</p>
          </div>
        </div>
        <div className="mt-4 flex h-[92px] items-end justify-between gap-2">
          {d.days.map((x) => (
            <div key={x.key} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="hx-bar relative flex h-[66px] w-full max-w-[30px] items-end overflow-hidden rounded-[9px]">
                <motion.span initial={{ height: 0 }} animate={{ height: `${x.n ? Math.max(14, (x.n / max) * 100) : 0}%` }} transition={{ duration: 0.6, ease: "easeOut" }}
                  className="hx-bar-on block w-full rounded-[9px]" />
              </div>
              <span className={`text-[11px] font-black ${x.today ? "hf-link" : "hx-m"}`}>{x.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <span className="hx-pill flex items-center gap-2 rounded-[14px] px-3 py-2.5">
            <PiPlayCircleFill size={20} className="hx-pill-i" />
            <span><span className="hx-t block text-[15px] font-black leading-none tabular-nums">{d.week}</span><span className="hx-m text-[11px] font-bold">درس اتفرجت عليه</span></span>
          </span>
          <span className="hx-pill flex items-center gap-2 rounded-[14px] px-3 py-2.5">
            <PiCheckCircleFill size={20} className="text-emerald-500" />
            <span><span className="hx-t block text-[15px] font-black leading-none tabular-nums">{d.done}</span><span className="hx-m text-[11px] font-bold">درس خلّصته</span></span>
          </span>
        </div>
      </div>
    </section>
  );
}
