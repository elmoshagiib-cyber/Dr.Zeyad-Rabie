/**
 * «يومي»: أول صفحة في لوحة الطالب، وبتفتحله أول ما يسجّل دخول من المتصفح (التطبيق المتثبّت ليه رئيسيته).
 *  1) أول الصفحة: المستر على الجبل واسم الطالب كبير، وآخر درس بزرار واحد، وتحته الدروس اللي قبله
 *  2) يومك: كروت بتملى الصف مهما كان عددها
 *  3) الكورسات، والجديد، والنوتة، والأدوات
 * المقاسات بتتحسب على عرض المحتوى نفسه (@container) لأن السيدبار ممكن يبقى واسع أو ضيق.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { PiArrowLeftBold, PiCheckBold, PiPlayFill, PiWhatsappLogoFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import heroDark from "@/assets/hero-dark.webp";
import heroLight from "@/assets/hero-light.webp";
import day from "@/assets/today-day.webp";
import night from "@/assets/today-night.webp";
import { useTheme } from "@/context/ThemeContext";
import { useIsPhone } from "@/features/auth/components/AuthKit";
import { Flask } from "@/components/ui/ChemDoodles";
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { img, shortGrade, useHomeFeed, type Course, type LastLesson } from "@/features/home/components/HomeFeed";
import { DailyQuestion, HomeStyle, HomeTools, HomeWork, useHomeStats, WeekTubes } from "@/features/home/components/HomeExtras";
import { ExamTrend, FocusTimer, WhatsNew } from "@/features/home/components/HomeStudy";
import { NotesPeek } from "@/features/notebook/NotesPeek";
import { EASE } from "@/features/web/CourseTile";
import { WebStyle } from "@/features/web/WebStyle";
import { HomeLive } from "@/features/live/LiveCard";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useUi } from "@/lib/ui";
import { cheer, deep, lines, nextCheer, tall } from "./cheer";

const hello = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? "صباح الخيـــر يــا" : h >= 12 && h < 17 ? "أهـــلًا يــا" : "مساء الخيـــر يــا"; };
const url = (v: LastLesson) => (v.courseId ? `/courses/${v.courseId}?lesson=${v.lessonId}` : `/dashboard/lesson/${v.lessonId}`);
const mins = (n: number) => (n === 1 ? "دقيقة" : n === 2 ? "دقيقتين" : n <= 10 ? `${n} دقايق` : `${n} دقيقة`);

const Pic = ({ src, className = "", lazy }: { src: string; className?: string; lazy?: boolean }) => (
  <span className={`wd-img relative block overflow-hidden ${className}`}><span aria-hidden className="absolute inset-0 m-auto h-[45%] w-[45%]"><Flask /></span>{src && <img src={src} alt="" loading={lazy ? "lazy" : undefined} className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}</span>
);
const Bar = ({ p, className = "" }: { p: number; className?: string }) => <span className={`wd-bar relative block overflow-hidden rounded-full ${className}`}><motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(4, p))}%` }} transition={{ duration: 1, delay: 0.35, ease: EASE }} className="absolute inset-y-0 right-0 block rounded-full bg-[#EACD2C]" /></span>;

const SNOW: [number, number, number, number][] = [[8, 0, 11, 6], [19, 4, 14, 4], [31, 8, 12, 7], [44, 2, 15, 4], [55, 6, 11, 5], [68, 10, 13, 6], [82, 3, 16, 4]];
const Quote = ({ className }: { className: string }) => <svg aria-hidden viewBox="0 0 34 26" className={`h-[20px] w-[26px] shrink-0 ${className}`} fill="#EACD2C"><path d="M34 0H20V14H27C27 19 24.500 21.500 20 22V26C29 25.500 34 21 34 12ZM14 0H0V14H7C7 19 4.500 21.500 0 22V26C9 25.500 14 21 14 12Z" /></svg>;

/** جملة التشجيع: سطر واحد طول ما هي مش معدّية الاسم اللي فوقها بأكتر من كلمتين، ولو عدّت بتنزل على سطرين */
function Say({ t, under }: { t: string; under: RefObject<HTMLSpanElement | null> }) {
  const box = useRef<HTMLParagraphElement>(null), probe = useRef<HTMLSpanElement>(null), [two, setTwo] = useState(false), [a, b] = lines(t);
  useLayoutEffect(() => {
    const fit = () => {
      const p = box.current, q = probe.current, n = under.current; if (!p || !q || !n) return;
      const text = (q.firstElementChild as HTMLElement).offsetWidth, two = text * (t.split(" ").slice(-2).join(" ").length / t.length);
      setTwo(q.offsetWidth > p.clientWidth || text > n.offsetWidth + two + 8);
    };
    fit(); const ro = new ResizeObserver(fit); ro.observe(box.current!); document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [t, under]);
  const row = "flex justify-center gap-2.5 whitespace-nowrap @min-[580px]:justify-start";
  return (
    <p ref={box} className="wd-say wb-t relative [overflow-x:clip] text-[19px] font-extrabold leading-[1.7] @min-[580px]:text-[21px] @min-[920px]:text-[25px]">
      <span ref={probe} aria-hidden className="pointer-events-none invisible absolute right-0 top-0 flex gap-2.5 whitespace-nowrap"><span>{t}</span><Quote className="" /><Quote className="" /></span>
      {two ? <><span className={`${row} items-start`}><Quote className="mt-[.2em]" />{a}</span><span className={`${row} items-end @min-[580px]:pr-9`}>{b}<Quote className="mb-[.2em] rotate-180" /></span></>
        : <span className={row}><Quote className="mt-[.2em]" />{t}<Quote className="mb-[.2em] rotate-180 self-end" /></span>}
    </p>
  );
}

/** أول الصفحة: المستر على الجبل والصورة دايبة في لون الصفحة، واسم الطالب كبير عليها، وتحته آخر درس والزراير */
function Stage({ name, say, last, fresh, go }: { name: string; say: string; last: LastLesson[] | null | undefined; fresh: boolean; go: (to: string) => void }) {
  const { user } = useApp(), { isDark } = useTheme(), phone = useIsPhone();
  const v = last?.[0], more = (last || []).slice(1, 4), len = Math.max(4, name.length), nameEl = useRef<HTMLSpanElement>(null);
  const all = user?.grade ? `/grade/${encodeURIComponent(user.grade)}` : "/#courses";
  const soft = "wb-btn wd-2 flex h-[54px] flex-1 items-center justify-center rounded-full px-5 text-[17px] font-black @min-[580px]:h-[58px] @min-[580px]:text-[18px]";
  return (
    <section>
      <div className="wd-top relative @min-[580px]:min-h-[430px] @min-[920px]:min-h-[510px]">
        <div aria-hidden className="wd-pic relative mx-auto w-[84%] max-w-[360px] @min-[580px]:absolute @min-[580px]:inset-y-0 @min-[580px]:left-0 @min-[580px]:mx-0 @min-[580px]:w-auto @min-[580px]:max-w-none">
          {phone ? <img src={isDark ? heroDark : heroLight} alt="" width={900} height={1051} fetchPriority="high" className="block h-auto w-full" draggable={false} />
            : <span className="wd-cut absolute inset-y-0 block overflow-hidden"><img src={isDark ? night : day} alt="" width={1432} height={900} fetchPriority="high" className="wd-wide absolute top-0 block h-full w-auto max-w-none" draggable={false} /></span>}
          <span className="wd-snow pointer-events-none absolute inset-0 overflow-hidden">{SNOW.map(([x, d, t, z]) => <i key={x} style={{ left: `${x}%`, width: z, height: z, animationDelay: `-${d}s`, animationDuration: `${t}s` }} />)}</span>
        </div>
        <div className="relative -mt-[15%] text-center @min-[580px]:mr-0 @min-[580px]:mt-0 @min-[580px]:flex @min-[580px]:min-h-[430px] @min-[580px]:w-[52%] @min-[580px]:flex-col @min-[580px]:justify-center @min-[580px]:text-right @min-[920px]:min-h-[510px] @min-[920px]:w-[50%]">
          <h1 className="wb-t text-[21px] font-black leading-[1.5] @min-[580px]:text-[25px] @min-[920px]:text-[30px]">{hello()}<b className="wd-name block font-black" data-tall={tall(name) || undefined} data-deep={deep(name) || undefined} style={{ ["--n" as string]: len }}><span ref={nameEl}>{name.length < 9 ? kashida(name, 1) : name}</span></b></h1>
          <Say t={say} under={nameEl} />
          <div className="mt-4 w-full @min-[580px]:mt-6 @min-[580px]:max-w-[500px]">
            {last === undefined ? <span aria-hidden className="wd-sk block h-[88px] animate-pulse rounded-[28px]" />
              : v ? <button type="button" onClick={() => go(url(v))} className="wb-btn wd-go2 flex w-full items-center gap-4 rounded-[28px] p-3.5 text-right @min-[580px]:p-4"><span className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-[20px] bg-[#EACD2C] text-[#17112B] @min-[580px]:h-[64px] @min-[580px]:w-[64px] @min-[580px]:rounded-[22px]"><PiPlayFill size={27} className="-mr-0.5" /></span><span className="min-w-0 flex-1"><b className="line-clamp-1 text-[19px] font-black leading-[1.6] @min-[580px]:text-[21px]">كمّل {v.title}</b><span className="mt-1.5 flex items-center gap-3"><Bar p={v.percent} className="h-2.5 flex-1" /><span className="shrink-0 text-[15px] font-extrabold leading-[1.5]">{v.leftMin > 0 ? `فاضل ${mins(v.leftMin)}` : "قرّبت تخلّصه"}</span></span></span></button>
              : <button type="button" onClick={() => go(fresh ? all : "/dashboard/courses")} className="wb-btn wd-go2 flex h-[66px] w-full items-center justify-center gap-3 rounded-[26px] text-[20px] font-black">{fresh ? "شوف كورسات صفّك" : "ابدأ أول درس"} <PiArrowLeftBold size={19} /></button>}
            <div className="mt-2.5 flex gap-2.5"><button type="button" onClick={() => go("/dashboard/courses")} className={soft}>كورساتي</button><button type="button" onClick={() => go("/dashboard/files")} className={soft}>الملفات</button></div>
          </div>
        </div>
      </div>
      {more.length > 0 && (
        <div className="wd-more no-scrollbar mt-3 @min-[580px]:mt-2">
          {more.map((x) => (
            <button key={x.lessonId} type="button" onClick={() => go(url(x))} className="wd-l group flex w-[84%] shrink-0 cursor-pointer snap-start items-center gap-3.5 rounded-[26px] p-2.5 text-right @min-[580px]:w-[46%] @min-[920px]:w-auto @min-[920px]:min-w-0 @min-[920px]:flex-1 @min-[920px]:rounded-[30px]">
              <span className="relative block w-[112px] shrink-0 @min-[920px]:w-[122px]"><Pic src={x.thumb} className="aspect-[16/10] w-full rounded-[18px] @min-[920px]:rounded-[21px]" /><PiPlayFill aria-hidden className="wd-p absolute inset-0 m-auto h-9 w-9 rounded-full bg-[#EACD2C] p-2.5 text-[#17112B]" /></span>
              <span className="min-w-0 flex-1 pl-2"><b className="wb-t line-clamp-1 text-[16.500px] font-black leading-[1.6] @min-[920px]:text-[17.500px]">{x.title}</b><span className="wb-m block text-[15px] font-bold leading-[1.6]">{x.leftMin > 0 ? `فاضل ${mins(x.leftMin)}` : "قرّبت تخلّصه"}</span><Bar p={x.percent} className="mt-1.5 h-[7px]" /></span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** كارت كورس: صورة وتحتها الكلام، ولو كورسين أو أقل الصورة بتبقى جنب الكلام على الشاشة الكبيرة */
function Tile({ c, owned, wide, solo, i, go }: { c: Course; owned: boolean; wide: boolean; solo: boolean; i: number; go: () => void }) {
  return (
    <motion.button type="button" onClick={go} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.5, delay: i * 0.07, ease: EASE }} className={`wd-c group flex shrink-0 cursor-pointer snap-center flex-col rounded-[32px] p-2.5 text-right @min-[580px]:snap-start @min-[580px]:rounded-[38px] @min-[580px]:p-3 ${wide ? "@min-[920px]:flex-row @min-[920px]:items-stretch" : ""}`}>
      <Pic lazy src={img(c.thumbnail) || img(c.cover_image)} className={`aspect-[16/9] w-full shrink-0 rounded-[24px] @min-[580px]:rounded-[28px] ${solo ? "@min-[920px]:w-[40%] @min-[920px]:self-center" : wide ? "@min-[920px]:w-[57%] @min-[920px]:self-center" : ""}`} />
      <span className={`flex w-full flex-1 flex-col px-3 pb-2.5 pt-3.5 @min-[580px]:px-4 ${wide ? "@min-[920px]:w-auto @min-[920px]:min-w-0 @min-[920px]:px-6 @min-[920px]:py-5" : ""}`}>
        <b className="wb-t line-clamp-2 text-[20px] font-black leading-[1.5] @min-[920px]:text-[22px]">{c.title}</b>
        <span className="mt-auto flex items-center justify-between gap-3 pt-3.5">
          {owned ? <b className="wd-own flex items-center gap-2 text-[18px] font-black"><PiCheckBold size={19} /> مشترك</b> : <b className="wb-t text-[23px] font-black tabular-nums @min-[920px]:text-[26px]">{c.is_free ? "مجاني" : c.price ? <>{Number(c.price)} <small className="wb-m text-[16px] font-bold">جنيه</small></> : ""}</b>}
          <span aria-hidden className="wd-go flex h-12 w-12 items-center justify-center rounded-full @min-[920px]:h-14 @min-[920px]:w-14"><PiArrowLeftBold size={21} /></span>
        </span>
      </span>
    </motion.button>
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
  const list = (courses || []).slice(0, 4), wide = list.length < 3;
  return (
    <MotionConfig reducedMotion="user">
      <StudentLayout><div className="wd-box @container"><div className="dk-in wb ws wd">
          <HomeLive when="now" className="mb-5 @min-[580px]:mb-7" />
          <Stage name={first} say={say} last={last} fresh={!!stats && !stats.courses} go={navigate} />

          <HomeLive when="later" className="mt-3 @min-[580px]:mt-5" />
          <div className="wd-now mt-3 @min-[580px]:mt-5">
            {!stats ? <div className="wd-wait animate-pulse" /> : stats.courses > 0 && <div className="wd-work"><HomeWork stats={stats} /></div>}
            <div className="wd-day no-scrollbar">
              {(!stats || stats.courses > 0) && <WeekTubes />}
              <ExamTrend />
              <FocusTimer />
              <DailyQuestion />
            </div>
          </div>

          <section className="wd-gap">
            <div className="mb-4 flex items-end justify-between gap-4 px-1 @min-[580px]:mb-6"><h2 className="wb-h text-[25px] font-black leading-[1.5] @min-[580px]:text-[34px]">{user?.grade ? <>كورسات {kashida(shortGrade(user.grade), 1)}</> : <>كورسات {kashida("مقترحة", 1)} ليك</>}</h2>{user?.grade && <button type="button" onClick={() => navigate(`/grade/${encodeURIComponent(user.grade!)}`)} className="ws-link flex min-h-[44px] shrink-0 items-center gap-2 text-[16.500px] font-extrabold @min-[580px]:text-[18px]">عرض الكل <PiArrowLeftBold size={16} /></button>}</div>
            {courses && !list.length ? <p className="wb-m px-1 text-[18px] font-bold">لسه مفيش كورسات لصفّك</p>
              : <div className={`wd-rail no-scrollbar wd-n${courses ? list.length : 3}`}>{!courses ? [0, 1, 2].map((i) => <span key={i} className="wd-img block aspect-[16/13] shrink-0 animate-pulse rounded-[32px]" />) : list.map((c, i) => <Tile key={c.id} c={c} i={i} wide={wide} solo={list.length === 1} owned={enrolledIds.has(String(c.id))} go={() => navigate(`/courses/${c.id}`, coursePeek(c))} />)}</div>}
          </section>

          <div className="wd-new"><WhatsNew /></div>
          <div className="wd-note"><NotesPeek /></div>
          <div className="wd-tools"><HomeTools /></div>
          <p className="wd-help wb-t flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[17px] font-bold">محتاج مساعدة؟ <a href="https://wa.me/201109414585" target="_blank" rel="noopener noreferrer" className="wd-wa flex h-[52px] items-center gap-2.5 rounded-full px-6 text-[17px] font-black"><PiWhatsappLogoFill size={24} /> كلّمنا على واتساب</a></p>
      </div></div></StudentLayout>
      <WebStyle /><HomeStyle />
      <style>{`
        .wd { background: none !important; } @media (min-width: 768px) { .wd-box { margin-top: -12px; } } .wd-help { margin-top: 44px; } .wd-wa { background: #F4F4F5; color: #0F7A4A; transition: background-color .2s; } html.dark .wd-wa { background: #17171B; color: #4ADE80; } @media (hover: hover) { .wd-wa:hover { background: #E8E8EB; } html.dark .wd-wa:hover { background: #26262B; } }
        @media (min-width: 768px) { @container (max-width: 919.9px) { .wd-note .np { width: 150px; height: 194px; } .wd-note h2 { font-size: 32px; } .wd-note .np-b { height: 50px; padding-inline: 20px; font-size: 16.5px; } } }
        .wd-name { line-height: 1.12; margin-top: -.1em; } .wd-name[data-tall] { line-height: 1.3; margin-top: -.06em; } .wd-say { margin-top: 2px; } .wd-name[data-deep="1"] { margin-bottom: .1em; } .wd-name[data-deep="2"] { margin-bottom: .27em; }
        .wd-name { color: #6323E6; font-size: clamp(50px, min(19cqw, calc(124cqw / var(--n))), 92px); } html.dark .wd-name { color: #FFFFFF; } .wd-cut { left: -28px; right: -300px; } .wd-wide { left: -64px; } @media (min-width: 1024px) { .wd-cut { left: -40px; } .wd-wide { left: -52px; } } .wd-pic { width: 84%; }
        @container (min-width: 580px) { .wd-name { font-size: clamp(52px, min(11cqw, calc(62cqw / var(--n))), 124px); } .wd-pic { width: 62%; } } @container (min-width: 920px) { .wd-cut { left: -40px; } .wd-wide { left: 0; } }
        .wd-snow i { position: absolute; top: -8px; border-radius: 50%; background: #FFFFFF; opacity: 0; } @media (prefers-reduced-motion: no-preference) { .wd-snow i { animation: wd-snow linear infinite; } } @keyframes wd-snow { 0% { transform: none; opacity: 0; } 10% { opacity: .9; } 80% { opacity: .75; } 100% { transform: translate(16px, 400px); opacity: 0; } }
        .wd-go2 { background: #6323E6; color: #FFFFFF; } html.dark .wd-go2 { background: #4E18BF; } .wd-2 { background: #F2F2F3; color: #6323E6; } html.dark .wd-2 { background: #1D1D21; color: #F5F5F7; } .wd-bar { background: #E0E0E5; } html.dark .wd-bar { background: #33333A; } .wd-go2 .wd-bar { background: #35108A; } .wd-sk { background: #EDEDF0; } html.dark .wd-sk { background: #1D1D21; }
        .wd-img { background: #E4E4E8; color: #A9A9B2; } html.dark .wd-img { background: #232328; color: #55555E; }
        .wd-more { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; margin-inline: -16px; padding-inline: 16px; scroll-padding: 0 16px; } @container (min-width: 580px) { .wd-more { gap: 20px; margin-inline: 0; padding-inline: 0; scroll-padding: 0; } } .wd-l { background: #F4F4F5; } html.dark .wd-l { background: #17171B; } .wd-l .wd-bar { background: #DCDCE1; } html.dark .wd-l .wd-bar { background: #33333A; } .wd-p { transition: transform .3s; } @media (hover: hover) { .wd-l { transition: background-color .25s; } .wd-l:hover { background: #ECECEE; } html.dark .wd-l:hover { background: #1F1F24; } .wd-l:hover .wd-p { transform: scale(1.14); } }
        .ws-link { color: #6323E6; } html.dark .ws-link { color: #EACD2C; } .ws-link svg { transition: transform .3s; } .ws-link:hover svg { transform: translateX(-5px); } .ws button { cursor: pointer; }
        .wd section { padding-inline: 0; margin-top: 0; } .wd .wd-gap, .wd-new:not(:empty), .wd-note, .wd-tools { margin-top: 44px; } @container (min-width: 580px) { .wd .wd-gap, .wd-new:not(:empty), .wd-note, .wd-tools { margin-top: 68px; } .wd-note { margin-top: 84px; } }
        .wd .hf-title { color: #6323E6; font-size: 25px; line-height: 1.5; } html.dark .wd .hf-title { color: #FFFFFF; } .wd .hf-link { color: #6323E6; font-size: 16px; min-height: 40px; } html.dark .wd .hf-link { color: #EACD2C; } @container (min-width: 580px) { .wd :is(.wd-new, .wd-tools) .hf-title { font-size: 34px; margin-bottom: 6px; } }

        /* يومك: كل قسم بقى كارت كامل بعنوانه جوه، والصف بيتملي لوحده */
        /* على الموبايل: اللي عليه الأول، والباقي بيتسحب جنب بعضه عشان ميطوّلش الصفحة */
        .wd-now { display: flex; flex-wrap: wrap; gap: 12px; } .wd-now > * { flex: 1 1 100%; min-width: 0; } .wd-day { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; margin-inline: -16px; padding-inline: 16px; scroll-padding: 0 16px; } .wd-day > * { flex: 0 0 88%; min-width: 0; scroll-snap-align: start; }
        @container (min-width: 580px) { .wd-now { gap: 20px; } .wd-now > *, .wd-day > * { flex: 1 1 280px; } .wd-day { display: contents; } } .wd-now > .wd-work:empty { display: none; }
        .wd-day > section, .wd-work > section { display: flex; flex-direction: column; background: #F4F4F5; border-radius: 34px; padding: 20px; overflow: hidden; } html.dark :is(.wd-day > section, .wd-work > section) { background: #17171B; } .wd-wait { min-height: 270px; border-radius: 34px; background: #F4F4F5; } html.dark .wd-wait { background: #17171B; } @container (min-width: 580px) { .wd-day > section, .wd-work > section { border-radius: 40px; padding: 26px 28px; } }
        .wd-now .hx-soft { flex: 1; background: none; border-radius: 0; padding: 0; } html.dark .wd-now .hx-soft { background: none; } .wd-now .hx-soft.items-end { align-items: center; } .wd-now section:has(> .hx-soft:not(.items-end)) > .hx-soft:not(button) { display: flex; flex-direction: column; justify-content: space-between; }
        .wd-now .hx-m { font-size: 15.5px; } .wd-now p, .wd-now .fo span, .wd-now .dqc span { text-wrap: pretty; } @container (max-width: 579.9px) { .wd-now .grid-cols-7 span > span { height: 38px; width: 38px; } .wd-now .grid-cols-7 > div > span:last-child { height: 38px; } } .wd-now .hx-m.mb-1, .wd-now .grid-cols-7 > div > span:first-child { font-size: 14px; } .wd-now .wk-off { background: #E4E4E8; } html.dark .wd-now .wk-off { background: #2A2A30; }
        .wd-work { display: flex; flex-direction: column; gap: 12px; } .wd-work > section { flex: 1; } .wd-work > section:has(.nc) { background: #EACD2C !important; } .wd-work section:has(.nc) .hf-title, .wd-work section:has(.nc) .hf-link { color: #17112B !important; }
        .wd-work .nc { background: none; color: #17112B; border-radius: 0; overflow: visible; flex: 1; display: flex; flex-direction: column; } .wd-work .nc > .relative { padding: 0; } .wd-work .nc-art { color: rgba(23,17,43,.13); left: -34px; top: -84px; } .wd-work .nc-tile { background: #17112B; color: #EACD2C; } .wd-work .nc .nc-b1 { background: #17112B; color: #FFFFFF; height: 56px; border-radius: 999px; font-size: 18px; } .wd-work .nc :is(p, span) { font-size: 15.5px; }
        .wd-work .nc > div:last-child:not(:nth-child(2)) { background: none; margin-top: 10px; } .wd-work .nc-row, .wd-work .nc-row + .nc-row { border-top: 0; } .wd-work .nc-row + .nc-row { border-top: 1.5px solid #CFB114; } .wd-work .nc-row svg { color: #17112B; } .wd-work .nc-row b { font-size: 16.5px; } .wd-work .nc h3 { font-size: 22px; }
        .wd-work > section > .hx-soft { padding: 0; } .wd-day > section:has(.fo) { background: #17112B; justify-content: center; } html.dark .wd-day > section:has(.fo) { background: #1F1F24; } .wd-now .fo { background: none !important; padding: 0; } .wd-now .fo b:not([role]) { font-size: 24px; } .wd-now .fo span { font-size: 15.5px; } .wd-now .fo > svg:first-child { height: 104px; width: 95px; } .wd-now .fo > button { height: 66px; width: 66px; } @container (max-width: 919.9px) { .wd-now .fo { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; column-gap: 16px; row-gap: 0; } .wd-now .fo > div { display: contents; } .wd-now .fo > svg:first-child { grid-area: 1 / 1 / 3; height: 80px; width: 68px; } .wd-now .fo > button { grid-area: 1 / 3 / 3; height: 58px; width: 58px; } .wd-now .fo > div > b { grid-area: 1 / 2; align-self: end; } .wd-now .fo > div > b:not([role]) { font-size: 22px; } .wd-now .fo > div > span:not([role]) { grid-area: 2 / 2; align-self: start; font-size: 15px; } .wd-now .fo > div > [role="group"] { grid-area: 3 / 1 / 4 / -1; margin-top: 18px; } .wd-now .fo [role="group"] button { flex: 1; height: 44px; border-radius: 15px; font-size: 17px; } }
        .wd-day > section:has(.dqc) { background: #6323E6; justify-content: center; transition: background-color .5s; } html.dark .wd-day > section:has(.dqc) { background: #4E18BF; } .wd-day > section:has(.dqc--ok) { background: #EACD2C !important; } .wd-now .dqc { background: none; border-radius: 0; } .wd-now .dqc > button { padding: 0; } .wd-now .dqc > button b { font-size: 24px; } .wd-now .dqc > button span:not([aria-hidden]) { font-size: 15.5px; } .wd-now .dqc-tile { height: 74px; width: 68px; border-radius: 23px; font-size: 40px; } .wd-now .dqc > button { gap: 18px; }

        .wd-c { background: #F4F4F5; transition: background-color .3s; } html.dark .wd-c { background: #17171B; } .wd-own { color: #0F7A4A; } html.dark .wd-own { color: #4ADE80; } .wd-go { background: #FFFFFF; color: #17112B; transition: background-color .3s, transform .3s; } html.dark .wd-go { background: #2A2A30; color: #FFFFFF; } @media (hover: hover) { .wd-c:hover { background: #ECECEE; } html.dark .wd-c:hover { background: #1F1F24; } .wd-c:hover .wd-go { background: #EACD2C; color: #17112B; transform: translateX(-4px); } }
        .wd-rail { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; margin-inline: -16px; padding-inline: 16px; scroll-padding: 0 16px; } .wd-rail > * { width: 82%; } .wd-n1 > * { width: 100%; } @container (min-width: 580px) { .wd-rail { gap: 20px; margin-inline: 0; padding-inline: 0; scroll-padding: 0; } .wd-rail > * { width: calc(50% - 10px); } .wd-n1 > * { width: 100%; } }
        @container (min-width: 920px) { .wd-rail { display: grid; margin-inline: 0; padding-inline: 0; overflow: visible; } .wd-rail > * { width: auto; } .wd-n1 { grid-template-columns: minmax(0, 1fr); } .wd-n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); } .wd-n3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } .wd-n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } } @container (min-width: 1080px) { .wd-n4 { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
        .wd-new .hx-soft { background: #F4F4F5; border-radius: 34px; padding: 6px 20px; } html.dark .wd-new .hx-soft { background: #17171B; } .wd-new .hx-m { font-size: 15px; } .wd-new .hx-t { font-size: 17px; } @container (min-width: 920px) { .wd-new .hx-soft { display: flex; border-radius: 40px; padding: 0; } .wd-new .st-row { flex: 1 1 0; min-width: 0; padding: 26px 28px; } .wd-new .st-row + .st-row { border-top: 0; border-right: 1.5px solid #E0E0E4; } html.dark .wd-new .st-row + .st-row { border-color: #2B2B31; } }
        .wd-tools .ht { margin-inline: -16px; padding-inline: 16px; } @container (min-width: 580px) { .wd-tools .ht { margin-inline: 0; padding-inline: 0; } .wd-tools .ht-card { border-radius: 40px; } } @container (min-width: 920px) { .wd-tools .ht { gap: 20px; } .wd-tools .ht-card { height: 312px; } }
      `}</style>
    </MotionConfig>
  );
}
