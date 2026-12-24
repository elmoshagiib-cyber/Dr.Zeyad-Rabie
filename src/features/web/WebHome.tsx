/**
 * رئيسية الموقع للزائر (تابلت وكمبيوتر):
 * أول شاشة بتتحرك مع الماوس → حلقة المراحل التفاعلية → الكورسات → المميزات كروت بتتكوّم مع النزول → التطبيق → الأسئلة. والدعوة في الفوتر.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, MotionConfig, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { PiArrowLeftBold, PiDownloadSimpleBold, PiUsersThreeFill, PiWhatsappLogoFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import StagePicker from "@/features/home/components/StagePicker";
import { GuestFaq, useFreeCourse } from "@/features/home/components/GuestStart";
import FeatureStack from "@/features/home/components/FeatureStack";
import { AppQr } from "@/components/ui/AppQr";
import { BarPattern } from "@/components/layout/BarArt";
import { AppSystems, PhoneBody, PhoneStyle } from "@/features/home/components/AppShowcase";
import CourseTile, { EASE } from "@/features/web/CourseTile";
import TeacherArt from "@/features/web/TeacherArt";
import { WebStyle } from "@/features/web/WebStyle";

type Course = { id: string; title: string; thumbnail?: string | null; cover_image?: string | null; grade?: string | null; price?: number | null; is_free?: boolean | null };
type Feature = { title: string; description: string };
const Box = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`mx-auto w-full max-w-[1240px] px-6 lg:px-8 ${className}`}>{children}</div>;
/** العنوان بيطلع من تحت سطره */
const Title = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <motion.span initial="off" whileInView="on" viewport={{ once: true, amount: 0.5 }} className="block overflow-hidden"><motion.h2 variants={{ off: { y: "105%" }, on: { y: 0 } }} transition={{ duration: 0.8, ease: EASE }} className={`wb-h text-[clamp(40px,4.6vw,66px)] font-black leading-[1.45] ${className}`}>{children}</motion.h2></motion.span>
);

const QUOTE = "M34 0H20V14H27C27 19 24.500 21.500 20 22V26C29 25.500 34 21 34 12ZM14 0H0V14H7C7 19 4.500 21.500 0 22V26C9 25.500 14 21 14 12Z";

function Hero({ onParent }: { onParent: () => void }) {
  const navigate = useNavigate();
  const still = useReducedMotion();
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const mx = useSpring(rx, { stiffness: 60, damping: 16 }), my = useSpring(ry, { stiffness: 60, damping: 16 });
  const box = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: box, offset: ["start start", "end start"] });
  const up = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 130]);
  const spin = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 70]);
  const rise = (d: number) => ({ initial: { opacity: 0, y: 34 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay: d, ease: EASE } });
  return (
    <section ref={box} onPointerMove={(e) => { if (still || e.pointerType === "touch") return; rx.set((e.clientX / window.innerWidth - 0.5) * 2); ry.set((e.clientY / window.innerHeight - 0.5) * 2); }} className="relative overflow-hidden">
      <Box className="grid min-h-[640px] items-center lg:min-h-[min(100svh,920px)] gap-4 pb-6 pt-[calc(96px+var(--nb-banner,0px))] md:grid-cols-[1.02fr_1fr]">
        <div className="relative z-20">
          {/* السطرين بنفس الحجم ونفس العرض، والكشيدة هي اللي بتظبطهم على بعض */}
          <motion.h1 {...rise(0.08)} className="wh-title font-black">
            <span className="wb-t block text-[.42em] leading-[1.7]">مرحـــبًا بيك في</span>
            <span className="wh-name block">منصة الكيميـــائي</span>
            <span className="wb-t block">مستر زيــــاد ربيــــع</span>
          </motion.h1>
          <motion.blockquote {...rise(0.2)} className="relative mt-6 max-w-[540px] pr-[52px]">
            <svg aria-hidden viewBox="0 0 34 26" fill="#EACD2C" className="absolute right-0 top-[7px] w-[35px]"><path d={QUOTE} /></svg>
            <p className="wb-t inline text-[clamp(18px,1.55vw,22px)] font-bold leading-[1.95]">لا تستعجل النتيجة، فبعض التفاعلات تحتاج وقتًا، لكنها في النهاية تعطي أقوى النتائج.</p>
            <svg aria-hidden viewBox="0 0 34 26" fill="#EACD2C" className="mr-2.5 inline-block w-[22px] rotate-180 align-middle"><path d={QUOTE} /></svg>
          </motion.blockquote>
          <motion.div {...rise(0.28)} className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => navigate("/register")} className="wb-btn wb-cta h-[66px] rounded-full px-11 text-[20px] font-black">{kashida("أنشئ حسابك", 2)}</button>
            <button type="button" onClick={() => document.getElementById("courses")?.scrollIntoView({ behavior: "smooth" })} className="wb-btn wb-soft h-[66px] rounded-full px-8 text-[18px] font-black">شوف الكورسات</button>
          </motion.div>
          <motion.button {...rise(0.36)} type="button" onClick={onParent} className="wh-parent mt-6 flex cursor-pointer items-center gap-2.5 text-[17px] font-extrabold"><PiUsersThreeFill size={24} className="wh-ic" /> <span>ولي أمر؟ تابع مستوى ابنك</span> <PiArrowLeftBold size={17} className="wh-arr" /></motion.button>
        </div>

        <motion.div style={{ y: up }} className="relative mx-auto w-full max-w-[min(640px,76svh)]">
          <TeacherArt mx={mx} my={my} spin={spin} />
        </motion.div>
      </Box>
      <style>{`
        .wh-title { width: max-content; white-space: nowrap; font-size: clamp(41px, 5.6vw, 83px); line-height: 1.36; }
        .wh-name { color: #6323E6; } html.dark .wh-name { color: #FFFFFF; }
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

/** تلات تليفونات بتتفرد وانت نازل */
const FAN = [["grade", -1], ["home", 0], ["course", 1]] as const;
function FanPhone({ k, d, open }: { k: string; d: number; open: MotionValue<number> }) {
  const x = useTransform(open, (v) => `${d * 55 * v}%`), rotate = useTransform(open, (v) => d * 8 * v), y = useTransform(open, (v) => Math.abs(d) * 62 * v + (1 - v) * 110);
  return (
    <motion.div style={{ x, rotate, y, zIndex: 3 - Math.abs(d), scale: 1 - Math.abs(d) * 0.08 }} className="absolute inset-x-0 top-0 mx-auto w-[290px] lg:-bottom-[48px] lg:top-auto lg:w-[min(330px,50%)]">
      <motion.div whileHover={{ y: -16 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="as-phone relative rounded-[42px] p-[7px]"><PhoneBody k={k} /></motion.div>
    </motion.div>
  );
}
function App({ onInstall }: { onInstall: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 95%", "center 60%"] });
  const spring = useSpring(scrollYProgress, { stiffness: 90, damping: 22 });
  const full = useMotionValue(1);
  return (
    <section id="app" className="scroll-mt-24 px-4 pb-20 pt-24 lg:px-6 lg:pt-32">
      {/* التليفون اللي في النص طالع من فوق اللوح، والتلاتة بيتقصوا مع حافته اللي تحت */}
      <div ref={box} className="wa-box relative mx-auto max-w-[1320px] text-[#17112B]">
        <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[44px] bg-[#EACD2C] lg:rounded-[60px]"><svg className="absolute inset-0 h-full w-full"><defs><BarPattern id="wa-art" color="#17112B" /></defs><rect width="100%" height="100%" fill="url(#wa-art)" opacity=".34" /></svg></span>
        <div className="relative grid lg:grid-cols-[1fr_1.12fr] lg:items-center lg:pr-[clamp(48px,6vw,92px)]">
          <div className="px-8 pt-14 text-center lg:px-0 lg:py-12 lg:text-right">
            <h2 className="text-[clamp(56px,5.3vw,78px)] font-black leading-[1.32]">المنصة كلها <br className="max-lg:hidden" />في {kashida("موبايلك", 2)}</h2>
            <p className="mt-2 text-[clamp(20px,1.6vw,23px)] font-bold leading-[1.8]">نزّل التطبيق وافتحها بدوسة واحدة</p>
            {/* على الكمبيوتر: الكود بيوصّله لموبايله. على التابلت بينزّل على طول */}
            <div className="mt-8 flex items-center gap-6 max-lg:hidden">
              <motion.div initial={{ opacity: 0, scale: 0.7, rotate: -14 }} whileInView={{ opacity: 1, scale: 1, rotate: -3 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.8, ease: EASE }} className="shrink-0 rounded-[28px] bg-white p-4"><AppQr className="block w-[clamp(112px,9.500vw,140px)]" /></motion.div>
              <div>
                <b className="block text-[clamp(19px,1.65vw,23px)] font-black leading-[1.6]">صوّر الكود بموبايلك</b>
                <AppSystems className="mt-1 whitespace-nowrap text-[clamp(14.500px,1.15vw,16.500px)]" />
              </div>
            </div>
            <button type="button" onClick={onInstall} className="wb-btn mt-8 inline-flex h-[66px] items-center gap-3 rounded-full bg-[#6323E6] px-10 text-[20px] font-black text-white"><PiDownloadSimpleBold size={25} /> <span className="lg:hidden">{kashida("نزّل التطبيق", 1)}</span><span className="max-lg:hidden">نزّله على الجهاز ده</span></button>
            <AppSystems className="mt-4 justify-center text-[17px] lg:hidden" />
          </div>
          <div className="relative mx-auto mt-9 h-[470px] w-full max-w-[640px] lg:mt-0 lg:h-auto lg:translate-x-6 lg:self-stretch xl:translate-x-16">{FAN.map(([k, d]) => <FanPhone key={k} k={k} d={d} open={still ? full : spring} />)}</div>
        </div>
      </div>
      <style>{`.wa-box { clip-path: inset(-90px 0 0 0 round 44px); } @media (min-width: 1024px) { .wa-box { clip-path: inset(-90px 0 0 0 round 60px); } }`}</style>
      <PhoneStyle />
    </section>
  );
}

export default function WebHome({ courses, features, onParent, onInstall }: { courses: Course[]; features: Feature[]; onParent: () => void; onInstall: () => void }) {
  const free = useFreeCourse();
  const { hash } = useLocation();
  // المجاني الأول، وبعده اللي متاح
  const list = [...(free && !courses.some((c) => c.id === free.id) ? [{ ...free, is_free: true } as Course] : []), ...courses].slice(0, 6);
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 500);
    return () => clearTimeout(t);
  }, [hash]);
  return (
    <MotionConfig reducedMotion="user">
      <main dir="rtl" className="wb">
        <Hero onParent={onParent} />
        <Stages />
        {list.length > 0 && (
          <section className="py-16 lg:py-20">
            <Box>
              <Title>كورسات {kashida("متاحة", 2)} دلوقتي</Title>
              <div className={`mt-8 grid gap-5 md:grid-cols-2 ${list.length > 2 ? "lg:grid-cols-3" : ""}`}>{list.map((c, i) => <CourseTile key={c.id} c={c} i={i} big={list.length < 3} />)}</div>
            </Box>
          </section>
        )}
        <Why features={features} />
        <App onInstall={onInstall} />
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
