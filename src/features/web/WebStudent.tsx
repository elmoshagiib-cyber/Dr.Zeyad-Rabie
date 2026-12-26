/**
 * رئيسية الطالب على الكمبيوتر: على اليمين المذاكرة (كمّل، كورسات، أدوات)، وعلى الشمال عمود ثابت فيه اللي عليه وأسبوعه وسؤال النهارده.
 */
import { HomeLive } from "@/features/live/LiveCard";
import { useNavigate } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { PiArrowLeftBold, PiPlayFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { shortGrade, useHomeFeed, type LastLesson } from "@/features/home/components/HomeFeed";
import { HomeStyle, HomeTools, HomeWork, useHomeStats, WeekTubes } from "@/features/home/components/HomeExtras";
import DailyQuestion from "@/features/daily/DailyQuestion";
import { FocusCard } from "@/features/focus/FocusCard";
import { ExamTrend, WhatsNew } from "@/features/home/components/HomeStudy";
import { NotesPeek } from "@/features/notebook/NotesPeek";
import { Flask } from "@/components/ui/ChemDoodles";
import CourseTile, { EASE } from "@/features/web/CourseTile";
import { WebStyle } from "@/features/web/WebStyle";

const hello = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? "صباح الخير" : h >= 12 && h < 17 ? "أهلاً" : "مساء الخير"; };

function Lesson({ v, big, i }: { v: LastLesson; big?: boolean; i: number }) {
  const navigate = useNavigate();
  return (
    <motion.button type="button" initial={{ y: 14 }} animate={{ y: 0 }} transition={{ duration: 0.45, delay: i * 0.04, ease: EASE }} onClick={() => navigate(v.courseId ? `/courses/${v.courseId}?lesson=${v.lessonId}` : `/dashboard/lesson/${v.lessonId}`)}
      className={`group block cursor-pointer text-right ${big ? "" : "flex w-full items-center gap-4"}`}>
      <span className={`wt-img relative block aspect-[16/9] shrink-0 overflow-hidden ${big ? "w-full rounded-[28px]" : "w-[42%] rounded-[18px] md:w-[46%]"}`}>
        <span aria-hidden className="absolute inset-0 m-auto h-16 w-16"><Flask /></span>
        {v.thumb && <img src={v.thumb} alt="" className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}
        <span className={`absolute inset-0 m-auto flex items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B] transition-transform duration-300 group-hover:scale-110 ${big ? "h-[76px] w-[76px]" : "h-11 w-11"}`}><PiPlayFill size={big ? 32 : 18} className="-mr-0.5" /></span>
        <span className={`absolute inset-x-0 bottom-0 bg-black/45 ${big ? "h-2" : "h-1.5"}`}><motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(4, v.percent))}%` }} transition={{ duration: 1, delay: 0.4, ease: EASE }} className="absolute inset-y-0 right-0 block bg-[#EACD2C]" /></span>
      </span>
      <span className={`block min-w-0 ${big ? "pt-4" : "flex-1"}`}>
        <b className={`wb-t block font-black leading-[1.55] ${big ? "text-[25px]" : "line-clamp-2 text-[17px]"}`}>{v.title}</b>
        <span className={`wb-m block font-bold ${big ? "text-[16.5px]" : "text-[14.5px]"}`}>{v.courseTitle}{v.leftMin > 0 ? ` · فاضل ${v.leftMin} دقيقة` : ""}</span>
      </span>
    </motion.button>
  );
}
const Head = ({ t, link, onLink }: { t: string; link?: string; onLink?: () => void }) => (
  <div className="mb-5 flex items-end justify-between gap-4">
    <h2 className="wb-h text-[24px] font-black leading-[1.5] md:text-[30px]">{kashida(t, 2)}</h2>
    {link && <button type="button" onClick={onLink} className="ws-link flex cursor-pointer items-center gap-2 py-1 text-[16px] font-extrabold">{link} <PiArrowLeftBold size={16} /></button>}
  </div>
);

export default function WebStudent() {
  const navigate = useNavigate();
  const { user } = useApp();
  const { courses, enrolledIds, last } = useHomeFeed();
  const stats = useHomeStats();
  const n = (stats?.homeworks.length ?? 0) + (stats?.exams.length ?? 0);
  const first = (user?.name || "").trim().split(/\s+/)[0];
  return (
    <MotionConfig reducedMotion="user">
      <main dir="rtl" className="wb ws min-h-screen pb-10 pt-[calc(92px+var(--nb-banner,0px))] md:pb-24 md:pt-[calc(118px+var(--nb-banner,0px))] app:md:pt-[calc(104px+var(--nb-banner,0px))]">
        <div className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)] items-start gap-10 px-4 md:px-8 lg:grid-cols-[minmax(0,1fr)_372px] lg:gap-12 xl:gap-16">
          <div>
            <motion.header initial={{ y: 12 }} animate={{ y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="mb-7 md:mb-9">
              <h1 className="wb-h text-[clamp(33px,3.6vw,52px)] font-black leading-[1.45]">{hello()} يا {first || "بطل"}</h1>
              <p className="wb-m text-[17px] font-bold leading-[1.8] md:text-[19px]">{!stats ? "\u00A0" : !stats.courses ? "اختار كورسك الأول وابدأ" : n === 0 ? "مفيش حاجة متأخرة عليك، كمّل من مكان ما وقفت" : n === 1 ? "عليك حاجة واحدة بس النهارده" : n === 2 ? "عليك حاجتين تخلّصهم" : `عليك ${n} حاجات تخلّصها`}</p>
            </motion.header>
            <HomeLive when="now" className="mb-11 md:mb-14" /><HomeLive when="later" className="mb-11 md:mb-14" />

            {last === undefined && (
              <section aria-hidden className="mb-11 md:mb-14"><div className="wt-img mb-5 h-[45px] w-[260px] animate-pulse rounded-[14px]" /><div className="grid gap-6 md:grid-cols-[1.45fr_1fr] md:gap-7"><div><div className="wt-img aspect-[16/9] animate-pulse rounded-[28px]" /><div className="h-[84px]" /></div><div className="space-y-5">{[0, 1, 2].map((i) => <div key={i} className="wt-img aspect-[16/9] w-[46%] animate-pulse rounded-[18px]" />)}</div></div></section>
            )}
            {last && (
              <section className="mb-11 md:mb-14">
                <Head t="كمّل من آخر فيديو" link="كورساتي" onLink={() => navigate("/dashboard/courses")} />
                <div className={last.length > 1 ? "grid gap-6 md:grid-cols-[1.45fr_1fr] md:gap-7" : "max-w-[640px]"}>
                  <Lesson v={last[0]} big i={0} />
                  {last.length > 1 && <div className="space-y-5">{last.slice(1, 4).map((v, i) => <Lesson key={v.lessonId} v={v} i={i + 1} />)}</div>}
                </div>
              </section>
            )}

            <section className="mb-4">
              <Head t={user?.grade ? `كورسات ${shortGrade(user.grade)}` : "كورسات مقترحة ليك"} link={user?.grade ? "عرض الكل" : undefined} onLink={() => navigate(`/grade/${user?.grade}`)} />
              {!courses ? <div className="grid gap-4 md:grid-cols-2 md:gap-5">{[0, 1].map((i) => <div key={i} className="wt-img aspect-[16/12] animate-pulse rounded-[30px]" />)}</div>
                : courses.length === 0 ? <p className="wb-m text-[18px] font-bold">لسه مفيش كورسات لصفّك</p>
                : <div className="grid gap-4 md:grid-cols-2 md:gap-5">{courses.slice(0, 4).map((c, i) => <CourseTile key={c.id} c={c} i={i} owned={enrolledIds.has(String(c.id))} />)}</div>}
            </section>
            <WhatsNew />
            <NotesPeek />
            <HomeTools />
          </div>

          <aside className="ws-side max-lg:md:grid max-lg:md:grid-cols-2 max-lg:md:items-start max-lg:md:gap-x-6">
            <HomeWork stats={stats} />
            {(!stats || stats.courses > 0) && <WeekTubes />}
            <ExamTrend />
            <section className="mt-9"><FocusCard /></section>
            <section className="mt-9"><DailyQuestion /></section>
          </aside>
        </div>
      </main>
      <WebStyle /><HomeStyle />
      <style>{`
        .ws-link { color: #6323E6; } html.dark .ws-link { color: #EACD2C; } .ws-link svg { transition: transform .3s; } .ws-link:hover svg { transform: translateX(-5px); }
        .ws section { padding-inline: 0; } .ws-side > section:first-child { margin-top: 0; } .ws .hf-title { color: #6323E6; } html.dark .ws .hf-title { color: #FFFFFF; } .ws .hf-link { color: #6323E6; } html.dark .ws .hf-link { color: #EACD2C; }
        .ws-side .hf-title { font-size: 22px; } .ws > div > div .hf-title { font-size: 24px; } @media (min-width: 768px) { .ws > div > div .hf-title { font-size: 30px; } } .ws button { cursor: pointer; }
        .ws .hf-skel { background: #F2F2F3; animation: hf-pulse 1.2s ease-in-out infinite; } html.dark .ws .hf-skel { background: #18181C; } @keyframes hf-pulse { 50% { opacity: .55; } }
      `}</style>
    </MotionConfig>
  );
}
