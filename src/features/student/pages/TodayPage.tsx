/**
 * «يومي»: أول صفحة في لوحة الطالب، وبتفتحله أول ما يسجّل دخول من المتصفح (التطبيق المتثبّت ليه رئيسيته).
 *  1) المسرح: السلام وآخر درس بزرار واحد، وتحته الدروس اللي قبله
 *  2) يومك: كروت بتملى الصف مهما كان عددها
 *  3) الكورسات، والجديد، والنوتة، والأدوات
 * المقاسات بتتحسب على عرض المحتوى نفسه (@container) لأن السيدبار ممكن يبقى واسع أو ضيق.
 */
import { Navigate, useNavigate } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { PiArrowLeftBold, PiCheckBold, PiPlayFill, PiWhatsappLogoFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { Chem } from "@/components/ui/Chem";
import { LabArt } from "@/components/ui/LabArt";
import { Flask } from "@/components/ui/ChemDoodles";
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { img, shortGrade, useHomeFeed, type Course, type LastLesson } from "@/features/home/components/HomeFeed";
import { DailyQuestion, HomeStyle, HomeTools, HomeWork, useHomeStats, WeekTubes } from "@/features/home/components/HomeExtras";
import { ExamTrend, FocusTimer, WhatsNew } from "@/features/home/components/HomeStudy";
import { NotesPeek } from "@/features/notebook/NotesPeek";
import { EASE } from "@/features/web/CourseTile";
import { WebStyle } from "@/features/web/WebStyle";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useUi } from "@/lib/ui";

const hello = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? "صباح الخير" : h >= 12 && h < 17 ? "أهلًا" : "مساء الخير"; };
const url = (v: LastLesson) => (v.courseId ? `/courses/${v.courseId}?lesson=${v.lessonId}` : `/dashboard/lesson/${v.lessonId}`);
const mins = (n: number) => (n === 1 ? "دقيقة" : n === 2 ? "دقيقتين" : n <= 10 ? `${n} دقايق` : `${n} دقيقة`);

const Pic = ({ src, className = "", lazy }: { src: string; className?: string; lazy?: boolean }) => (
  <span className={`wd-img relative block overflow-hidden ${className}`}><span aria-hidden className="absolute inset-0 m-auto h-[45%] w-[45%]"><Flask /></span>{src && <img src={src} alt="" loading={lazy ? "lazy" : undefined} className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}</span>
);
const Bar = ({ p, className = "" }: { p: number; className?: string }) => <span className={`wd-bar relative block overflow-hidden rounded-full ${className}`}><motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(4, p))}%` }} transition={{ duration: 1, delay: 0.35, ease: EASE }} className="absolute inset-y-0 right-0 block rounded-full bg-[#EACD2C]" /></span>;

/** المسرح */
function Stage({ name, say, last, fresh, go }: { name: string; say: string; last: LastLesson[] | null | undefined; fresh: boolean; go: (to: string) => void }) {
  const { user } = useApp();
  const v = last?.[0], more = (last || []).slice(1, 4);
  const all = user?.grade ? `/grade/${encodeURIComponent(user.grade)}` : "/#courses";
  return (
    <section className="wd-top overflow-hidden rounded-[34px] text-white @min-[580px]:rounded-[46px]">
      <div className="relative">
        <Chem o={0.15} k={1.5} />
        <div className="relative grid grid-cols-[minmax(0,1fr)] gap-5 p-5 @min-[580px]:grid-cols-2 @min-[580px]:items-center @min-[580px]:gap-8 @min-[580px]:p-8 @min-[920px]:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] @min-[920px]:gap-12 @min-[920px]:p-10">
          <div className="contents @min-[580px]:flex @min-[580px]:flex-col">
            <header className="@max-[580px]:order-1"><h1 className="text-[clamp(30px,5.200cqw,56px)] font-black leading-[1.4] [text-wrap:balance]">{hello()} يا {name}</h1><p className="min-h-[1.8em] text-[17px] font-bold leading-[1.8] text-white/90 @min-[580px]:text-[19px] @min-[920px]:text-[21px]">{say}</p></header>
            {last === undefined ? <span aria-hidden className="wd-sk block h-[150px] animate-pulse rounded-[26px] @max-[580px]:order-3 @min-[580px]:mt-7" />
              : v ? <div className="@max-[580px]:order-3 @min-[580px]:mt-6 @min-[920px]:mt-9">
                <b className="line-clamp-2 text-[22px] font-black leading-[1.5] @min-[580px]:text-[25px] @min-[920px]:text-[30px]">{v.title}</b>
                <div className="mt-2.5 flex items-center gap-4"><Bar p={v.percent} className="h-3 flex-1" /><span className="shrink-0 text-[16px] font-extrabold @min-[580px]:text-[17.500px]">{v.leftMin > 0 ? `فاضل ${mins(v.leftMin)}` : "قرّبت تخلّصه"}</span></div>
                <div className="mt-5 flex flex-wrap gap-2.5 @min-[920px]:mt-7"><button type="button" onClick={() => go(url(v))} className="wb-btn flex h-[60px] flex-1 items-center justify-center gap-3 whitespace-nowrap rounded-full bg-[#EACD2C] px-7 text-[19px] font-black text-[#17112B] @min-[920px]:h-[66px] @min-[920px]:flex-none @min-[920px]:px-10 @min-[920px]:text-[21px]"><PiPlayFill size={20} /> كمّل الدرس</button><button type="button" onClick={() => go("/dashboard/courses")} className="wb-btn wd-2 flex h-[60px] max-[374px]:hidden items-center justify-center rounded-full px-6 text-[18px] font-black @min-[580px]:@max-[920px]:hidden @min-[920px]:h-[66px] @min-[920px]:px-8 @min-[920px]:text-[19px]">كورساتي</button></div>
              </div>
              : <div className="@max-[580px]:order-3 @min-[580px]:mt-7"><button type="button" onClick={() => go(fresh ? all : "/dashboard/courses")} className="wb-btn flex h-[62px] w-full items-center justify-center gap-3 rounded-full bg-[#EACD2C] px-9 text-[19px] font-black text-[#17112B] @min-[580px]:w-auto @min-[580px]:text-[20px]">{fresh ? "شوف كورسات صفّك" : "ابدأ أول درس"} <PiArrowLeftBold size={19} /></button></div>}
          </div>
          {last === undefined ? <span aria-hidden className="wd-sk block aspect-[16/9] animate-pulse rounded-[26px] @max-[580px]:order-2 @min-[580px]:rounded-[34px]" />
            : v ? <button type="button" onClick={() => go(url(v))} aria-label={`كمّل ${v.title}`} className="group relative block cursor-pointer @max-[580px]:order-2"><Pic src={v.thumb} className="aspect-[16/9] w-full rounded-[26px] @min-[580px]:rounded-[34px]" /><span className="absolute inset-0 m-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B] transition-transform duration-300 group-hover:scale-110 @min-[920px]:h-[92px] @min-[920px]:w-[92px]"><PiPlayFill className="-mr-1 h-[42%] w-[42%]" /></span></button>
            : <LabArt className="mx-auto h-auto w-full max-w-[470px] @max-[580px]:order-2 @max-[580px]:max-w-[300px]" />}
        </div>
      </div>
      {more.length > 0 && (
        <div className="wd-more no-scrollbar flex snap-x snap-mandatory overflow-x-auto">
          {more.map((x) => (
            <button key={x.lessonId} type="button" onClick={() => go(url(x))} className="wd-l group flex w-[84%] shrink-0 cursor-pointer snap-start items-center gap-3.5 p-4 text-right @min-[580px]:w-[45%] @min-[920px]:w-auto @min-[920px]:flex-1 @min-[920px]:basis-0 @min-[920px]:gap-4 @min-[920px]:px-6 @min-[920px]:py-5">
              <span className="relative block w-[112px] shrink-0 @min-[920px]:w-[116px]"><Pic src={x.thumb} className="aspect-[16/10] w-full rounded-[16px] @min-[920px]:rounded-[20px]" /><PiPlayFill aria-hidden className="wd-p absolute inset-0 m-auto h-8 w-8 rounded-full bg-[#EACD2C] p-2 text-[#17112B] @min-[920px]:h-10 @min-[920px]:w-10 @min-[920px]:p-[11px]" /></span>
              <span className="min-w-0 flex-1"><b className="line-clamp-1 text-[16.500px] font-black leading-[1.6] @min-[920px]:text-[18.500px]">{x.title}</b><span className="block text-[15px] font-bold leading-[1.6] text-white/85">{x.leftMin > 0 ? `فاضل ${mins(x.leftMin)}` : "قرّبت تخلّصه"}</span><Bar p={x.percent} className="mt-1.5 h-[7px]" /></span>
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
  const say = !stats ? "" : !stats.courses ? "اختار كورسك الأول وابدأ" : n === 0 ? "مفيش حاجة متأخرة عليك" : n === 1 ? "عليك حاجة واحدة بس تخلّصها" : n === 2 ? "عليك حاجتين تخلّصهم" : `عليك ${n} ${n <= 10 ? "حاجات" : "حاجة"} تخلّصها`;
  const list = (courses || []).slice(0, 4), wide = list.length < 3;
  return (
    <MotionConfig reducedMotion="user">
      <StudentLayout><div className="wd-box @container"><div className="dk-in wb ws wd">
          <Stage name={first} say={say} last={last} fresh={!!stats && !stats.courses} go={navigate} />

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
        .wd-top { background: #6323E6; } html.dark .wd-top { background: #35108A; } .wd-more { background: #4814B0; } html.dark .wd-more { background: #25096A; } .wd-l + .wd-l { border-right: 1.5px solid #6A3BD0; } html.dark .wd-l + .wd-l { border-color: #451D9C; } .wd-bar, .wd-sk { background: #35108A; } html.dark :is(.wd-bar, .wd-sk) { background: #1B0650; } .wd-more .wd-bar { background: #2C0A75; } html.dark .wd-more .wd-bar { background: #150340; }
        .wd-2 { background: #4814B0; color: #FFFFFF; } html.dark .wd-2 { background: #4E18BF; } .wd-img { background: #E4E4E8; color: #A9A9B2; } html.dark .wd-img { background: #232328; color: #55555E; } .wd-top .wd-img { background: #35108A; color: #8B63E0; } .wd-p { transition: transform .3s; } @media (hover: hover) { .wd-l { transition: background-color .25s; } .wd-l:hover { background: #3B0F94; } .wd-l:hover .wd-p { transform: scale(1.14); } }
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
