/**
 * «يومي»: أول صفحة في لوحة الطالب، وبتفتحله أول ما يسجّل دخول من المتصفح (التطبيق المتثبّت ليه رئيسيته).
 *  1) أول الصفحة: المستر على الجبل واسم الطالب كبير، وآخر درس بزرار واحد، وتحته الدروس اللي قبله
 *  2) يومك: كروت بتملى الصف مهما كان عددها
 *  3) الكورسات، والجديد، والنوتة، والأدوات
 * المقاسات بتتحسب على عرض المحتوى نفسه (@container) لأن السيدبار ممكن يبقى واسع أو ضيق.
 */
import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { PiArrowLeftBold, PiPlayFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { Flask } from "@/components/ui/ChemDoodles";
import { shortGrade, useHomeFeed, type LastLesson } from "@/features/home/components/HomeFeed";
import { HomeStyle, HomeTools, HomeWork, useHomeStats, WeekTubes } from "@/features/home/components/HomeExtras";
import DailyQuestion from "@/features/daily/DailyQuestion";
import { FocusCard } from "@/features/focus/FocusCard";
import { ExamTrend, WhatsNew } from "@/features/home/components/HomeStudy";
import { NotesPeek } from "@/features/notebook/NotesPeek";
import CourseTile, { EASE } from "@/features/web/CourseTile";
import { WebStyle } from "@/features/web/WebStyle";
import { HomeLive } from "@/features/live/LiveCard";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useUi } from "@/lib/ui";
import { gradeUrl } from "@/lib/myGrade";
import { cheer, nextCheer } from "./cheer";
import { HelpBar } from "./HelpBar";
import { TodayHero } from "./TodayHero";

const url = (v: LastLesson) => (v.courseId ? `/courses/${v.courseId}?lesson=${v.lessonId}` : `/dashboard/lesson/${v.lessonId}`);
const mins = (n: number) => (n === 1 ? "دقيقة" : n === 2 ? "دقيقتين" : n <= 10 ? `${n} دقايق` : `${n} دقيقة`);

const Pic = ({ src, className = "", lazy }: { src: string; className?: string; lazy?: boolean }) => (
  <span className={`wd-img relative block overflow-hidden ${className}`}><span aria-hidden className="absolute inset-0 m-auto h-[45%] w-[45%]"><Flask /></span>{src && <img src={src} alt="" loading={lazy ? "lazy" : undefined} className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}</span>
);
const Bar = ({ p, className = "" }: { p: number; className?: string }) => <span className={`wd-bar relative block overflow-hidden rounded-full ${className}`}><motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(4, p))}%` }} transition={{ duration: 1, delay: 0.35, ease: EASE }} className="absolute inset-y-0 right-0 block rounded-full bg-[#EACD2C]" /></span>;

/** باقي الدروس اللي بدأها ومخلّصهاش */
function More({ list, go }: { list: LastLesson[]; go: (to: string) => void }) {
  const more = list.slice(1, 4); if (!more.length) return null;
  return (
        <div className="wd-more no-scrollbar mt-3 @min-[580px]:mt-5">
          {more.map((x) => (
            <button key={x.lessonId} type="button" onClick={() => go(url(x))} className="wd-l group flex w-[84%] shrink-0 cursor-pointer snap-start items-center gap-3.5 rounded-[26px] p-2.5 text-right @min-[580px]:w-[46%] @min-[920px]:w-auto @min-[920px]:min-w-0 @min-[920px]:flex-1 @min-[920px]:rounded-[30px]">
              <span className="relative block w-[112px] shrink-0 @min-[920px]:w-[122px]"><Pic src={x.thumb} className="aspect-[16/10] w-full rounded-[18px] @min-[920px]:rounded-[21px]" /><PiPlayFill aria-hidden className="wd-p absolute inset-0 m-auto h-9 w-9 rounded-full bg-[#EACD2C] p-2.5 text-[#17112B]" /></span>
              <span className="min-w-0 flex-1 pl-2"><b className="wb-t line-clamp-1 text-[16.500px] font-black leading-[1.6] @min-[920px]:text-[17.500px]">{x.title}</b><span className="wb-m block text-[15px] font-bold leading-[1.6]">{x.leftMin > 0 ? `فاضل ${mins(x.leftMin)}` : "قرّبت تخلّصه"}</span><Bar p={x.percent} className="mt-1.5 h-[7px]" /></span>
            </button>
          ))}
        </div>
  );
}

export default function TodayPage() {
  const ui = useUi();
  return ui === "app" ? <Navigate to="/" replace /> : <Today />;
}

function Today() {
  const navigate = useNavigate(), { user } = useApp(), { courses, enrolledIds, last } = useHomeFeed(), stats = useHomeStats();
  const n = (stats?.homeworks.length ?? 0) + (stats?.exams.length ?? 0), first = (user?.name || "").trim().split(/\s+/)[0] || "بطل";
  const [say] = useState(() => cheer(stats ? n : null));
  useEffect(() => nextCheer, []);
  const list = (courses || []).slice(0, 4);
  return (
    <MotionConfig reducedMotion="user">
      <StudentLayout><div className="wd-box @container"><div className="dk-in wb ws wd">
          <HomeLive when="now" className="mb-5 @min-[580px]:mb-7" />
          <TodayHero name={first} say={say} last={last} fresh={!!stats && !stats.courses} onLesson={(v) => navigate(url(v))} onMine={() => navigate("/dashboard/courses")} onAll={() => navigate(user?.grade ? gradeUrl(user.grade) : "/#courses")} />
          <More list={last || []} go={navigate} />

          <HomeLive when="later" className="mt-3 @min-[580px]:mt-5" />
          <div className="wd-now mt-3 @min-[580px]:mt-5">
            {!stats ? <div aria-hidden className="wd-wait animate-pulse"><i className="w-[48%]" /><i className="h-[92px] w-full" /><i className="mt-auto h-[56px] w-full" /></div> : stats.courses > 0 && <div className="wd-work"><HomeWork stats={stats} calm /></div>}
            <div className="wd-day no-scrollbar">
              {(!stats || stats.courses > 0) && <WeekTubes />}
              <ExamTrend />
              <section className="wd-full"><FocusCard /></section>
            </div>
            <div className="wd-q"><DailyQuestion /></div>
          </div>

          <section className="wd-gap">
            <div className="mb-4 flex items-end justify-between gap-4 px-1 @min-[580px]:mb-6"><h2 className="wb-h text-[25px] font-black leading-[1.5] @min-[580px]:text-[34px]">{user?.grade ? <>كورسات {kashida(shortGrade(user.grade), 1)}</> : <>كورسات {kashida("مقترحة", 1)} ليك</>}</h2>{user?.grade && <button type="button" onClick={() => navigate(gradeUrl(user.grade!))} className="ws-link flex min-h-[44px] shrink-0 items-center gap-2 text-[16.500px] font-extrabold @min-[580px]:text-[18px]">عرض الكل <PiArrowLeftBold size={16} /></button>}</div>
            {courses && !list.length ? <p className="wb-m px-1 text-[18px] font-bold">لسه مفيش كورسات لصفّك</p>
              : <div className={`wd-rail no-scrollbar wd-n${courses ? list.length : 3}`}>{!courses ? [0, 1, 2].map((i) => <span key={i} className="wd-img block aspect-[16/13] shrink-0 animate-pulse rounded-[32px]" />) : list.map((c, i) => <CourseTile key={c.id} c={c} i={i} wide={list.length === 1} owned={enrolledIds.has(String(c.id))} onSubscribe={() => navigate(`/checkout/${c.id}`)} />)}</div>}
          </section>

          <div className="wd-new"><WhatsNew /></div>
          <div className="wd-note"><NotesPeek /></div>
          <div className="wd-tools"><HomeTools /></div>
          <HelpBar />
      </div></div></StudentLayout>
      <WebStyle /><HomeStyle />
      <style>{`
        .wd { background: none !important; } @media (min-width: 768px) { .wd-box { margin-top: -12px; } }
        @media (min-width: 768px) { @container (max-width: 919.9px) { .wd-note .np { width: 150px; height: 194px; } .wd-note h2 { font-size: 32px; } .wd-note .np-b { height: 50px; padding-inline: 20px; font-size: 16.5px; } } }
        .wd-bar { background: #E0E0E5; } html.dark .wd-bar { background: #33333A; }
        .wd-img { background: #E4E4E8; color: #A9A9B2; } html.dark .wd-img { background: #232328; color: #55555E; }
        .wd-more { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; margin-inline: -16px; padding-inline: 16px; scroll-padding: 0 16px; } @container (min-width: 580px) { .wd-more { gap: 20px; margin-inline: 0; padding-inline: 0; scroll-padding: 0; } } .wd-l { background: #F4F4F5; } html.dark .wd-l { background: #17171B; } .wd-l .wd-bar { background: #DCDCE1; } html.dark .wd-l .wd-bar { background: #33333A; } .wd-p { transition: transform .3s; } @media (hover: hover) { .wd-l { transition: background-color .25s; } .wd-l:hover { background: #ECECEE; } html.dark .wd-l:hover { background: #1F1F24; } .wd-l:hover .wd-p { transform: scale(1.14); } }
        .ws-link { color: #6323E6; } html.dark .ws-link { color: #EACD2C; } .ws-link svg { transition: transform .3s; } .ws-link:hover svg { transform: translateX(-5px); } .ws button { cursor: pointer; }
        .wd section { padding-inline: 0; margin-top: 0; } .wd .wd-gap, .wd-new:not(:empty), .wd-note, .wd-tools { margin-top: 44px; } @container (min-width: 580px) { .wd .wd-gap, .wd-new:not(:empty), .wd-note, .wd-tools { margin-top: 68px; } .wd-note { margin-top: 84px; } }
        .wd .hf-title { color: #6323E6; font-size: 25px; line-height: 1.5; } html.dark .wd .hf-title { color: #FFFFFF; } .wd .hf-link { color: #6323E6; font-size: 16px; min-height: 40px; } html.dark .wd .hf-link { color: #EACD2C; } @container (min-width: 580px) { .wd :is(.wd-new, .wd-tools) .hf-title { font-size: 34px; margin-bottom: 6px; } }

        /* يومك: كل قسم بقى كارت كامل بعنوانه جوه، والصف بيتملي لوحده */
        /* على الموبايل: اللي عليه الأول، والباقي بيتسحب جنب بعضه عشان ميطوّلش الصفحة */
        .wd-now { display: flex; flex-wrap: wrap; gap: 12px; } .wd-now > * { flex: 1 1 100%; min-width: 0; } .wd-day { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; margin-inline: -16px; padding-inline: 16px; scroll-padding: 0 16px; } .wd-day > * { flex: 0 0 88%; min-width: 0; scroll-snap-align: start; }
        @container (min-width: 580px) { .wd-now { gap: 20px; } .wd-now > *, .wd-day > * { flex: 1 1 280px; } .wd-day { display: contents; } } .wd-now > .wd-work:empty { display: none; }
        .wd-day > section, .wd-work > section { display: flex; flex-direction: column; background: #F4F4F5; border-radius: 34px; padding: 20px; overflow: hidden; } html.dark :is(.wd-day > section, .wd-work > section) { background: #17171B; } .wd-wait { display: flex; flex-direction: column; gap: 20px; min-height: 270px; border-radius: 34px; background: #F4F4F5; padding: 26px 28px; } .wd-wait i { display: block; min-height: 34px; border-radius: 18px; background: #E4E4E8; } html.dark .wd-wait i { background: #26262B; } html.dark .wd-wait { background: #17171B; } @container (min-width: 580px) { .wd-day > section, .wd-work > section { border-radius: 40px; padding: 26px 28px; } }
        .wd-now .hx-soft { flex: 1; background: none; border-radius: 0; padding: 0; } html.dark .wd-now .hx-soft { background: none; } .wd-now .hx-soft.items-end { align-items: center; } .wd-now section:has(> .hx-soft:not(.items-end)) > .hx-soft:not(button) { display: flex; flex-direction: column; justify-content: space-between; }
        .wd-now .hx-m { font-size: 15.5px; } .wd-now p, .wd-now .hx-soft span { text-wrap: pretty; } @container (max-width: 579.9px) { .wd-now .grid-cols-7 span > span { height: 38px; width: 38px; } .wd-now .grid-cols-7 > div > span:last-child { height: 38px; } } .wd-now .hx-m.mb-1, .wd-now .grid-cols-7 > div > span:first-child { font-size: 14px; } .wd-now .wk-off { background: #E4E4E8; } html.dark .wd-now .wk-off { background: #2A2A30; }
        .wd-work { display: flex; flex-direction: column; gap: 12px; } .wd-work > section { flex: 1; } .wd-work > section:has(.nc) { background: #EACD2C !important; } .wd-work section:has(.nc) .hf-title, .wd-work section:has(.nc) .hf-link { color: #17112B !important; }
        .wd-work .nc { background: none; color: #17112B; border-radius: 0; overflow: visible; flex: 1; display: flex; flex-direction: column; } .wd-work .nc > .relative { padding: 0; } .wd-work .nc-art { color: rgba(23,17,43,.13); left: -34px; top: -84px; } .wd-work .nc-tile { background: #17112B; color: #EACD2C; } .wd-work .nc .nc-b1 { background: #17112B; color: #FFFFFF; height: 56px; border-radius: 999px; font-size: 18px; } .wd-work .nc :is(p, span) { font-size: 15.5px; }
        .wd-work .nc > div:last-child:not(:nth-child(2)) { background: none; margin-top: 10px; } .wd-work .nc-row, .wd-work .nc-row + .nc-row { border-top: 0; } .wd-work .nc-row + .nc-row { border-top: 1.5px solid #CFB114; } .wd-work .nc-row svg { color: #17112B; } .wd-work .nc-row b { font-size: 16.5px; } .wd-work .nc h3 { font-size: 22px; }
        .wd-work > section > .hx-soft { padding: 0; }
        .wd-day > .wd-full { padding: 0 !important; background: none !important; border-radius: 0; overflow: visible; } .wd-full > .fk { flex: 1; } .wd .wd-now > .wd-q { flex: 1 1 100%; } @container (min-width: 580px) { .fk, .sq { border-radius: 40px; } .wd-full > .fk { padding: 26px 28px; } }

        .wd-rail { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; margin-inline: -16px; padding-inline: 16px; scroll-padding: 0 16px; } .wd-rail > * { width: 82%; flex-shrink: 0; scroll-snap-align: start; } .wd-n1 > * { width: 100%; } @container (min-width: 580px) { .wd-rail { gap: 20px; margin-inline: 0; padding-inline: 0; scroll-padding: 0; } .wd-rail > * { width: calc(50% - 10px); } .wd-n1 > * { width: 100%; } }
        @container (min-width: 920px) { .wd-rail { display: grid; margin-inline: 0; padding-inline: 0; overflow: visible; } .wd-rail > * { width: auto; } .wd-n1 { grid-template-columns: minmax(0, 1fr); } .wd-n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); } .wd-n3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } .wd-n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        .wd-new .hx-soft { background: #F4F4F5; border-radius: 34px; padding: 6px 20px; } html.dark .wd-new .hx-soft { background: #17171B; } .wd-new .hx-m { font-size: 15px; } .wd-new .hx-t { font-size: 17px; } @container (min-width: 920px) { .wd-new .hx-soft { display: flex; border-radius: 40px; padding: 0; } .wd-new .st-row { flex: 1 1 0; min-width: 0; padding: 26px 28px; } .wd-new .st-row + .st-row { border-top: 0; border-right: 1.5px solid #E0E0E4; } html.dark .wd-new .st-row + .st-row { border-color: #2B2B31; } }
        .wd-tools .ht { margin-inline: -16px; padding-inline: 16px; } @container (min-width: 580px) { .wd-tools .ht { margin-inline: 0; padding-inline: 0; } .wd-tools .ht-card { border-radius: 40px; } } @container (min-width: 920px) { .wd-tools .ht { gap: 20px; } .wd-tools .ht-card { height: 312px; } }
      `}</style>
    </MotionConfig>
  );
}
