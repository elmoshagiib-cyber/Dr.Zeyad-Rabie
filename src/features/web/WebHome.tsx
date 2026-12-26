import { CourseShow } from "@/features/web/CourseShow";
/**
 * رئيسية الموقع للزائر (تابلت وكمبيوتر):
 * أول شاشة بتتحرك مع الماوس → حلقة المراحل التفاعلية → الكورسات → المميزات كروت بتتكوّم مع النزول → التطبيق → الأسئلة. والدعوة في الفوتر.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, MotionConfig, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { PiArrowLeftBold, PiDownloadSimpleBold, PiUsersThreeFill, PiWhatsappLogoFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import StagePicker from "@/features/home/components/StagePicker";
import { GuestFaq, useFreeCourse } from "@/features/home/components/GuestStart";
import FeatureStack from "@/features/home/components/FeatureStack";
import { AppQr } from "@/components/ui/AppQr";
import { BarPattern } from "@/components/layout/BarArt";
import { AppDevices } from "@/features/home/components/AppShowcase";
import LiveDevices, { LiveTabs, useLive } from "@/features/home/components/LiveDevices";
import { useUi } from "@/lib/ui";
import { gradeUrl, useMyGrade } from "@/lib/myGrade";
import { useSlab } from "@/components/ui/Slab";
import { EASE } from "@/features/web/CourseTile";
import TeacherArt from "@/features/web/TeacherArt";
import { WebStyle } from "@/features/web/WebStyle";

type Course = { id: string; title: string; thumbnail?: string | null; cover_image?: string | null; grade?: string | null; price?: number | null; is_free?: boolean | null };
type Feature = { title: string; description: string };
const Box = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`mx-auto w-full max-w-[1240px] px-6 lg:px-8 ${className}`}>{children}</div>;
/** العنوان بيطلع من تحت سطره */
const Title = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <motion.span initial="off" whileInView="on" viewport={{ once: true, amount: 0.5 }} className="-mb-[.18em] block overflow-hidden pb-[.18em]"><motion.h2 variants={{ off: { y: "122%" }, on: { y: 0 } }} transition={{ duration: 0.8, ease: EASE }} className={`wb-h text-[clamp(40px,4.6vw,66px)] font-black leading-[1.45] ${className}`}>{children}</motion.h2></motion.span>
);

const QUOTE = "M34 0H20V14H27C27 19 24.500 21.500 20 22V26C29 25.500 34 21 34 12ZM14 0H0V14H7C7 19 4.500 21.500 0 22V26C9 25.500 14 21 14 12Z";

function Hero({ onParent }: { onParent: () => void }) {
  const navigate = useNavigate();
  const still = useReducedMotion();
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const mx = useSpring(rx, { stiffness: 60, damping: 16 }), my = useSpring(ry, { stiffness: 60, damping: 16 });
  const box = useRef<HTMLElement>(null), top = useSlab<HTMLSpanElement>(0, 0, 1, 0), low = useSlab<HTMLSpanElement>(0.78, 0, 0, 0.3);
  const { scrollYProgress } = useScroll({ target: box, offset: ["start start", "end start"] });
  const up = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 130]);
  const spin = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 70]);
  const rise = (d: number) => ({ initial: { opacity: 0, y: 34 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay: d, ease: EASE } });
  return (
    <section ref={box} onPointerMove={(e) => { if (still || e.pointerType === "touch") return; rx.set((e.clientX / window.innerWidth - 0.5) * 2); ry.set((e.clientY / window.innerHeight - 0.5) * 2); }} className="relative overflow-hidden">
      <Box className="grid min-h-[640px] items-center lg:min-h-[min(100svh,920px)] gap-4 pb-6 pt-[calc(122px+var(--nb-banner,0px))] lg:pt-[calc(96px+var(--nb-banner,0px))] md:grid-cols-[1.02fr_1fr]">
        <div className="relative z-20">
          {/* الاسمين على لوحين راكبين في بعض، نفس شكل كروت «ليه مستر زياد» */}
          <h1 className="wh-title font-black">
            <motion.span {...rise(0.06)} className="wb-t wh-hi block">مرحبًا بيك في</motion.span>
            <motion.span initial={{ opacity: 0, x: 70 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.85, delay: 0.14, ease: EASE }} className="block"><span ref={top} data-c=".05" data-r=".068" className="wh-s wh-s1">منصة الكيميائي</span></motion.span>
            <motion.span initial={{ opacity: 0, x: -70 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.85, delay: 0.26, ease: EASE }} className="wh-lap block"><span ref={low} data-c=".0641" data-r=".078" className="wh-s wh-s2">مستر زياد ربيع</span></motion.span>
          </h1>
          <motion.blockquote {...rise(0.32)} className="wh-say relative pr-[52px]">
            <svg aria-hidden viewBox="0 0 34 26" fill="#EACD2C" className="absolute right-0 top-[7px] w-[35px]"><path d={QUOTE} /></svg>
            <p className="wb-t text-[clamp(18px,1.55vw,22px)] font-bold leading-[1.9] [text-wrap:balance]">لا تستعجل النتيجة، فبعض التفاعلات تحتاج وقتًا، لكنها في النهاية تعطي أقوى النتائج.</p>
          </motion.blockquote>
          <motion.div {...rise(0.4)} className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => navigate("/register")} className="wb-btn wb-cta h-[66px] rounded-full px-11 text-[20px] font-black">{kashida("أنشئ حسابك", 2)}</button>
            <button type="button" onClick={() => document.getElementById("courses")?.scrollIntoView({ behavior: "smooth" })} className="wb-btn wb-soft h-[66px] rounded-full px-8 text-[18px] font-black">شوف الكورسات</button>
          </motion.div>
          <motion.button {...rise(0.48)} type="button" onClick={onParent} className="wh-parent mt-6 flex cursor-pointer items-center gap-2.5 text-[17px] font-extrabold"><PiUsersThreeFill size={24} className="wh-ic" /> <span>ولي أمر؟ تابع مستوى ابنك</span> <PiArrowLeftBold size={17} className="wh-arr" /></motion.button>
        </div>

        <motion.div style={{ y: up }} className="relative mx-auto w-full max-w-[min(640px,76svh)]">
          <TeacherArt mx={mx} my={my} spin={spin} />
        </motion.div>
      </Box>
      <style>{`
        .wh-title { --w: clamp(330px, 42vw, 580px); width: var(--w); } .wh-say { max-width: var(--w); --w: clamp(330px, 42vw, 580px); margin-top: calc(var(--w) * .05); }
        .wh-hi { font-size: calc(var(--w) * .062); line-height: 1.6; font-weight: 700; padding-bottom: calc(var(--w) * .022); }
        .wh-s { display: flex; align-items: center; justify-content: center; white-space: nowrap; line-height: 1; }
        .wh-s1 { width: 100%; height: calc(var(--w) * .285); padding-bottom: calc(var(--w) * .03); font-size: calc(var(--w) * .138); background: #6323E6; color: #FFFFFF; }
        .wh-lap { margin-top: calc(var(--w) * -.036); } .wh-s2 { width: 78%; height: calc(var(--w) * .222); padding-bottom: calc(var(--w) * .004); font-size: calc(var(--w) * .096); background: #EACD2C; color: #17112B; }
        .wh-parent { color: #14101F; } html.dark .wh-parent { color: #F5F5F7; } .wh-ic { color: #6323E6; } html.dark .wh-ic { color: #EACD2C; }
        .wh-arr { transition: transform .3s; } .wh-parent:hover .wh-arr { transform: translateX(-6px); }
      `}</style>
    </section>
  );
}

function Stages() {
  return (
    <section id="courses" className="scroll-mt-24 py-14 lg:py-16">
      <Box>
        <div className="mb-8 text-center"><Title>اختار {kashida("مرحلتك", 2)}</Title><p className="wb-m mt-1 text-[20px] font-bold leading-[1.8]">دوس على صفّك وشوف كورساته</p></div>
        <StagePicker />
      </Box>
    </section>
  );
}

/** المميزات: كروت بعرض الصفحة بتتكوّم فوق بعض، وكل كارت فيه مشهد من جوه المنصة */
const Why = ({ features }: { features: Feature[] }) => (
  <section id="why" className="wb-pin scroll-mt-20 py-14 lg:py-16">
    <Box>
      <div className="mb-8 text-center"><Title>ليه تختار مستر {kashida("زياد؟", 2)}</Title></div>
      <FeatureStack features={features} web />
    </Box>
  </section>
);

/** التطبيق: الكلام والتحميل يمين، والمنصة شغالة على التابلت والتليفون شمال */
function App({ onInstall }: { onInstall: () => void }) {
  const live = useLive();
  return (
    <section id="app" className="scroll-mt-20 px-4 pb-20 pt-14 lg:px-6 lg:pt-16">
      <div className="relative mx-auto max-w-[1380px] overflow-hidden rounded-[44px] bg-[#EACD2C] text-[#17112B] lg:rounded-[56px]">
        <svg aria-hidden className="absolute inset-0 h-full w-full"><defs><BarPattern id="wa-art" color="#17112B" /></defs><rect width="100%" height="100%" fill="url(#wa-art)" opacity=".3" /></svg>
        <div className="relative grid gap-10 px-7 py-11 lg:grid-cols-[minmax(0,.6fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:px-[clamp(36px,4vw,64px)] lg:py-14">
          <div className="max-lg:text-center">
            <h2 className="text-[clamp(50px,4.500vw,70px)] font-black leading-[1.32]">المنصة كلها <br className="max-lg:hidden" />في {kashida("إيدك", 1)}</h2>
            <p className="mt-3 text-[clamp(18px,1.450vw,21px)] font-bold leading-[1.8] text-balance">بتنزل تطبيق على موبايلك وعلى التابلت، وتفتحها بدوسة واحدة</p>
            <AppDevices className="mt-5 gap-x-7 max-lg:justify-center" />
            <div className="mt-7 flex items-center gap-4 max-lg:justify-center">
              {/* على الكمبيوتر: الكود بيوصّله لجهازه. على التابلت بينزّل على طول */}
              <div className="shrink-0 rounded-[24px] bg-white p-3 max-lg:hidden"><AppQr className="block w-[clamp(96px,7.800vw,116px)]" /></div>
              <div>
                <b className="mb-2.5 block text-[clamp(16.500px,1.300vw,19px)] font-black leading-[1.6] max-lg:hidden">صوّر الكود بجهازك</b>
                <button type="button" onClick={onInstall} className="wb-btn inline-flex h-[56px] items-center gap-2.5 whitespace-nowrap rounded-full bg-[#6323E6] px-6 text-[17px] font-black text-white max-lg:h-[66px] max-lg:px-11 max-lg:text-[20px]"><PiDownloadSimpleBold size={23} /> <span className="lg:hidden">{kashida("نزّل التطبيق", 1)}</span><span className="max-lg:hidden">نزّله على الجهاز ده</span></button>
              </div>
            </div>
          </div>
          <div className="min-w-0">
            <LiveDevices live={live} className="aspect-[100/69]" />
            <LiveTabs live={live} className="mx-auto mt-5 max-w-[620px] rounded-full bg-[#CFB114] p-1.5" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function WebHome({ courses, features, onParent, onInstall }: { courses: Course[]; features: Feature[]; onParent: () => void; onInstall: () => void }) {
  const free = useFreeCourse();
  const app = useUi() === "app";
  const { hash } = useLocation(), navigate = useNavigate(), mine = useMyGrade();
  // المجاني الأول، وبعده اللي متاح
  const list = [...(free && !courses.some((c) => c.id === free.id) ? [{ ...free, is_free: true } as Course] : []), ...courses].filter((c) => !mine || c.grade === mine).slice(0, 6);
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 500);
    return () => clearTimeout(t);
  }, [hash]);
  return (
    <MotionConfig reducedMotion="user">
      <main dir="rtl" className="wb">
        <Hero onParent={onParent} />
        {/* المسجّل بيشوف كورسات صفّه على طول من غير اختيار مراحل */}
        {!mine && <Stages />}
        {(mine || list.length > 0) && (
          <section id={mine ? "courses" : undefined} className="scroll-mt-24 py-16 lg:py-20">
            <Box>
              {mine ? <div className="flex flex-wrap items-center justify-between gap-4"><Title>كورسات {kashida(mine.replace("الصف ", ""), 1)}</Title><button type="button" onClick={() => navigate(gradeUrl(mine))} className="wb-btn wb-soft h-[56px] rounded-full px-8 text-[17.500px] font-black">عرض الكل</button></div> : <Title>كورسات {kashida("متاحة", 2)} دلوقتي</Title>}
              {mine && !list.length && <p className="wb-m mt-3 text-[19px] font-bold">أول ما ينزل كورس لصفّك هتلاقيه هنا</p>}
              <div className={`mt-8 grid gap-5 md:grid-cols-2 lg:gap-6 ${list.length === 6 ? "lg:grid-cols-3" : ""}`}>{list.map((c, i) => { const w = !i && list.length % 2 === 1; return <CourseShow key={c.id} c={c} wide={w} className={w ? "md:col-span-2" : ""} />; })}</div>
            </Box>
          </section>
        )}
        <Why features={features} />
        {!app && <App onInstall={onInstall} />}
        <section id="faq" className="scroll-mt-20 pb-24 pt-10">
          <Box className="grid gap-8 md:grid-cols-[1fr_1.6fr] lg:gap-16">
            <div className="md:sticky md:top-28 md:self-start">
              <Title>أسئلة {kashida("بتتكرر", 2)}</Title>
              <a href="https://wa.me/201109414585" target="_blank" rel="noopener noreferrer" className="wb-btn wb-soft mt-5 inline-flex h-[58px] items-center gap-3 rounded-full px-7 text-[17px] font-black"><PiWhatsappLogoFill size={25} className="text-[#1FA855]" /> سؤالك مش هنا؟ كلّمنا</a>
            </div>
            <GuestFaq free={!!free} bare />
          </Box>
        </section>
      </main>
      <WebStyle />
    </MotionConfig>
  );
}
