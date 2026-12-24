/**
 * رئيسية الموقع للزائر (تابلت وكمبيوتر):
 * أول شاشة بتتحرك مع الماوس → حلقة المراحل التفاعلية → الكورسات → المميزات بتتبدل مع النزول → التطبيق → الأسئلة. والدعوة في الفوتر.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { PiArrowLeftBold, PiDownloadSimpleBold, PiUsersThreeFill, PiWhatsappLogoFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { supabase } from "@/lib/supabase";
import heroDark from "@/assets/hero-dark.webp";
import heroLight from "@/assets/hero-light.webp";
import StagePicker from "@/features/home/components/StagePicker";
import { GuestFaq, useFreeCourse } from "@/features/home/components/GuestStart";
import { FEATURE_ART, FeatureArtStyles } from "@/features/home/components/FeatureArt";
import { PhoneBody, PhoneStyle } from "@/features/home/components/AppShowcase";
import CourseTile, { EASE } from "@/features/web/CourseTile";
import { WebStyle } from "@/features/web/WebStyle";

type Course = { id: string; title: string; thumbnail?: string | null; cover_image?: string | null; grade?: string | null; price?: number | null; is_free?: boolean | null };
type Feature = { title: string; description: string };
const Box = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`mx-auto w-full max-w-[1240px] px-6 lg:px-8 ${className}`}>{children}</div>;
/** العنوان بيطلع من تحت سطره */
const Title = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <motion.span initial="off" whileInView="on" viewport={{ once: true, amount: 0.5 }} className="block overflow-hidden"><motion.h2 variants={{ off: { y: "105%" }, on: { y: 0 } }} transition={{ duration: 0.8, ease: EASE }} className={`wb-h text-[clamp(40px,4.6vw,66px)] font-black leading-[1.45] ${className}`}>{children}</motion.h2></motion.span>
);

/** عناصر حقيقية من الجدول الدوري: [الرمز، العدد الذري، من الشمال%، من فوق%، العمق، الميل، أصفر؟، المقاس] */
const TILES: [string, number, number, number, number, number, boolean, number][] = [["Zr", 40, 3, 24, 34, -9, true, 112], ["C", 6, 83, 15, 22, 10, false, 82], ["O", 8, 87, 61, 42, -7, true, 74], ["H", 1, 1, 66, 18, 8, false, 66]];
function Tile({ t: [s, n, x, y, depth, tilt, yellow, size], mx, my, i }: { t: (typeof TILES)[number]; mx: MotionValue<number>; my: MotionValue<number>; i: number }) {
  const tx = useTransform(mx, (v) => v * depth), ty = useTransform(my, (v) => v * depth);
  return (
    <motion.span aria-hidden className="absolute z-10 max-lg:origin-center max-lg:[scale:.62]" style={{ left: `${x}%`, top: `${y}%`, x: tx, y: ty }}>
      <motion.span initial={{ scale: 0, rotate: tilt * 5 }} animate={{ scale: 1, rotate: tilt }} transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.5 + i * 0.12 }} className={`wh-float relative block rounded-[24%] ${yellow ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#6323E6] text-white"}`} style={{ width: size, height: size, animationDelay: `-${i * 1.3}s` }}>
        <span dir="ltr" className="absolute left-[13%] top-[9%] font-extrabold leading-none" style={{ fontSize: size * 0.17, fontFamily: "'Geist Variable', Arial, sans-serif" }}>{n}</span>
        <span dir="ltr" className="absolute inset-0 flex items-center justify-center pt-[12%] font-extrabold leading-none" style={{ fontSize: size * 0.46, fontFamily: "'Geist Variable', Arial, sans-serif" }}>{s}</span>
      </motion.span>
    </motion.span>
  );
}

function Hero({ onParent }: { onParent: () => void }) {
  const navigate = useNavigate();
  const still = useReducedMotion();
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const mx = useSpring(rx, { stiffness: 60, damping: 16 }), my = useSpring(ry, { stiffness: 60, damping: 16 });
  const box = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: box, offset: ["start start", "end start"] });
  const up = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 130]);
  const px = useTransform(mx, (v) => v * -10), py = useTransform(my, (v) => v * -6);
  const spin = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 70]);
  const rise = (d: number) => ({ initial: { opacity: 0, y: 34 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay: d, ease: EASE } });
  return (
    <section ref={box} onPointerMove={(e) => { if (still || e.pointerType === "touch") return; rx.set((e.clientX / window.innerWidth - 0.5) * 2); ry.set((e.clientY / window.innerHeight - 0.5) * 2); }} className="relative overflow-hidden">
      <Box className="grid min-h-[640px] items-center lg:min-h-[min(100svh,920px)] gap-4 pb-6 pt-[calc(96px+var(--nb-banner,0px))] md:grid-cols-[1.02fr_1fr]">
        <div className="relative z-20">
          <motion.p {...rise(0.05)} className="wb-t text-[clamp(26px,2.5vw,36px)] font-black leading-[1.6]">مرحـــبًا بيـك في</motion.p>
          <motion.h1 {...rise(0.12)}>
            <img src="/images/brand/alkemiaei-brand.svg?v=3" alt="منصة الكيميائي" width={2700} height={750} className="-mr-[2%] block h-auto w-[min(100%,620px)] max-w-none dark:hidden" draggable={false} />
            <img src="/images/brand/alkemiaei-white.svg?v=2" alt="منصة الكيميائي" width={2700} height={750} className="-mr-[2%] hidden h-auto w-[min(100%,620px)] max-w-none dark:block" draggable={false} />
          </motion.h1>
          <motion.p {...rise(0.2)} className="wb-m mt-2 max-w-[500px] text-[clamp(18px,1.5vw,21px)] font-bold leading-[1.95] [text-wrap:balance]">لا تستعجل النتيجة، فبعض التفاعلات تحتاج وقتًا، لكنها في النهاية تعطي أقوى النتائج.</motion.p>
          <motion.div {...rise(0.28)} className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => navigate("/register")} className="wb-btn wb-cta h-[66px] rounded-full px-11 text-[20px] font-black">{kashida("أنشئ حسابك", 2)}</button>
            <button type="button" onClick={() => document.getElementById("courses")?.scrollIntoView({ behavior: "smooth" })} className="wb-btn wb-soft h-[66px] rounded-full px-8 text-[18px] font-black">شوف الكورسات</button>
          </motion.div>
          <motion.button {...rise(0.36)} type="button" onClick={onParent} className="wh-parent mt-6 flex cursor-pointer items-center gap-2.5 text-[17px] font-extrabold"><PiUsersThreeFill size={24} className="wh-ic" /> <span>ولي أمر؟ تابع مستوى ابنك</span> <PiArrowLeftBold size={17} className="wh-arr" /></motion.button>
        </div>

        <motion.div style={{ y: up }} className="relative mx-auto w-full max-w-[min(640px,76svh)]">
          {/* حلقات بتلف ورا المستر */}
          <motion.svg aria-hidden viewBox="0 0 600 600" className="wh-rings absolute left-1/2 top-[45%] w-[118%] -translate-x-1/2 -translate-y-1/2" style={{ rotate: spin }} fill="none">
            <circle cx="300" cy="300" r="292" strokeWidth="2" strokeDasharray="2 16" strokeLinecap="round" />
            <path d="M300 40L525 170V430L300 560L75 430V170Z" strokeWidth="2.5" />
            <circle cx="525" cy="170" r="9" className="wh-dot" /><circle cx="75" cy="430" r="9" className="wh-dot" />
          </motion.svg>
          <motion.div initial={{ opacity: 0, y: 60, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, ease: EASE }}>
            <motion.div style={{ x: px, y: py }}>
              <img src={heroLight} alt="مستر زياد ربيع، مدرس مادة الكيمياء" width={900} height={1051} fetchPriority="high" className="relative block h-auto w-full mix-blend-multiply dark:hidden" draggable={false} />
              <img src={heroDark} alt="مستر زياد ربيع، مدرس مادة الكيمياء" width={900} height={1051} fetchPriority="high" className="relative hidden h-auto w-full dark:block" draggable={false} />
            </motion.div>
          </motion.div>
          {TILES.map((t, i) => <Tile key={t[0]} t={t} mx={mx} my={my} i={i} />)}
        </motion.div>
      </Box>
      <style>{`
        .wh-rings { stroke: #E3E3E7; } html.dark .wh-rings { stroke: #2B2B31; } .wh-dot { fill: #EACD2C; stroke: none; }
        .wh-parent { color: #14101F; } html.dark .wh-parent { color: #F5F5F7; } .wh-ic { color: #6323E6; } html.dark .wh-ic { color: #EACD2C; }
        .wh-arr { transition: transform .3s; } .wh-parent:hover .wh-arr { transform: translateX(-6px); }
        @media (prefers-reduced-motion: no-preference) { .wh-float { animation: wh-float 6s ease-in-out infinite; } } @keyframes wh-float { 50% { translate: 0 -12px; } }
      `}</style>
    </section>
  );
}

/** كام كورس في كل صف */
function useGradeCounts() {
  const [n, setN] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    let on = true;
    supabase.from("courses").select("grade").eq("is_published", true).eq("is_hidden", false).then(({ data }: { data: { grade: string | null }[] | null }) => {
      const m: Record<string, number> = {};
      (data || []).forEach((c) => { if (c.grade) m[c.grade] = (m[c.grade] || 0) + 1; });
      if (on) setN(m);
    });
    return () => { on = false; };
  }, []);
  return n;
}
const many = (n: number) => (n === 0 ? "الكورسات هتنزل قريب" : n === 1 ? "كورس واحد متاح" : n === 2 ? "كورسين متاحين" : n <= 10 ? `${n} كورسات متاحة` : `${n} كورس متاح`);

function Stages() {
  const [g, setG] = useState<string | null>(null);
  const counts = useGradeCounts();
  return (
    <section id="courses" className="scroll-mt-20 py-20 lg:py-24">
      <Box className="grid items-center gap-10 md:grid-cols-[1fr_1.15fr]">
        <div>
          <Title>اختار {kashida("مرحلتك", 2)}</Title>
          <div className="relative mt-2 h-[132px]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={g || "x"} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -26 }} transition={{ duration: 0.32, ease: EASE }} className="absolute inset-x-0">
                {g ? <><b className="wb-t block text-[clamp(26px,2.4vw,34px)] font-black leading-[1.6]">{g}</b><span className="wb-m text-[19px] font-bold">{counts ? many(counts[g] || 0) : ""}</span></> : <p className="wb-m max-w-[380px] text-[20px] font-bold leading-[1.9]">ست صفوف في حلقة واحدة. دوس على صفّك وشوف كورساته.</p>}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <StagePicker wide onPoint={setG} />
      </Box>
    </section>
  );
}

/** المميزات: القسم بيثبت، والرسمة والكلام بيتبدلوا مع النزول */
function Why({ features }: { features: Feature[] }) {
  const box = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const n = features.length;
  const { scrollYProgress } = useScroll({ target: box, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setAt(Math.max(0, Math.min(n - 1, Math.floor(v * n * 0.999)))));
  const jump = (i: number) => {
    const el = box.current;
    if (el) window.scrollTo({ top: el.offsetTop + ((el.offsetHeight - window.innerHeight) * (i + 0.5)) / n, behavior: "smooth" });
  };
  const Art = FEATURE_ART[at];
  const purple = at % 2 === 0;
  return (
    <section ref={box} id="why" className="wb-pin relative" style={{ height: `${100 + n * 48}vh` }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden pt-[70px]">
        <Box className="grid items-center gap-8 md:grid-cols-[1fr_1.1fr] lg:gap-14">
          <div>
            <h2 className="wb-h text-[clamp(34px,3.7vw,54px)] font-black leading-[1.4]">ليه تختار مستر زياد؟</h2>
            <ul className="mt-5">
              {features.map((f, i) => (
                <li key={f.title}>
                  <button type="button" onClick={() => jump(i)} aria-current={i === at} className="block w-full cursor-pointer py-2 text-right">
                    <span className={`flex items-center gap-3.5 text-[clamp(20px,1.85vw,27px)] font-black leading-[1.5] transition-colors duration-300 ${i === at ? "wb-t" : "wy-off"}`}>
                      <i aria-hidden className={`block h-3 shrink-0 rounded-full transition-all duration-500 ${i === at ? "w-10 bg-[#EACD2C]" : "wy-dot w-3"}`} />{f.title}
                    </span>
                    <AnimatePresence initial={false}>
                      {i === at && <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="block overflow-hidden"><span className="wb-m block max-w-[430px] pb-1 pr-[54px] pt-1 text-[17.5px] font-bold leading-[1.85]">{f.description}</span></motion.span>}
                    </AnimatePresence>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative h-[min(66vh,560px)] overflow-hidden rounded-[44px]">
            <AnimatePresence initial={false}>
              <motion.div key={at} initial={{ clipPath: "circle(0% at 50% 100%)" }} animate={{ clipPath: "circle(145% at 50% 100%)" }} exit={{ opacity: 1, transition: { duration: 0.75 } }} transition={{ duration: 0.8, ease: [0.45, 0, 0.15, 1] }} className={`fa-live absolute inset-0 ${purple ? "bg-[#6323E6]" : "bg-[#EACD2C]"}`}>
                <motion.div initial={{ y: 70, scale: 0.92 }} animate={{ y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.08, ease: EASE }} className="absolute inset-x-[7%] bottom-0 top-[10%]">{Art && <Art />}</motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        </Box>
      </div>
      <FeatureArtStyles />
      <style>{`.wy-off { color: #A7A7AF; } .wy-off:hover { color: #6323E6; } html.dark .wy-off { color: #6C6C75; } html.dark .wy-off:hover { color: #EACD2C; } .wy-dot { background: #DEDEE2; } html.dark .wy-dot { background: #303036; }`}</style>
    </section>
  );
}

/** التليفونات بتتفرد زي المروحة وانت نازل */
const FAN = [["exams", -2], ["grade", -1], ["home", 0], ["course", 1], ["profile", 2]] as const;
function FanPhone({ k, d, open }: { k: string; d: number; open: MotionValue<number> }) {
  const x = useTransform(open, (v) => `${d * 78 * v}%`), rotate = useTransform(open, (v) => d * 7.5 * v), y = useTransform(open, (v) => Math.abs(d) ** 1.7 * 17 * v + (1 - v) * 90);
  return (
    <motion.div style={{ x, rotate, y, zIndex: 3 - Math.abs(d), scale: 1 - Math.abs(d) * 0.05 }} className="absolute inset-x-0 top-0 mx-auto w-[196px]">
      <motion.div whileHover={{ y: -16 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="as-phone relative rounded-[36px] p-[7px]"><PhoneBody k={k} /></motion.div>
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
    <section id="app" className="scroll-mt-24 px-4 py-20 lg:px-6">
      <div ref={box} className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[52px] bg-[#EACD2C] px-8 pt-14 text-[#17112B] lg:pt-16">
        <div className="text-center">
          <h2 className="text-[clamp(38px,4.5vw,64px)] font-black leading-[1.4]">المنصة كلها في {kashida("موبايلك", 2)}</h2>
          <p className="mt-1 text-[20px] font-bold leading-[1.8]">نزّل التطبيق وافتحها بدوسة واحدة</p>
          <button type="button" onClick={onInstall} className="wb-btn mt-6 inline-flex h-[62px] items-center gap-3 rounded-full bg-[#6323E6] px-10 text-[19px] font-black text-white"><PiDownloadSimpleBold size={23} /> {kashida("نزّل التطبيق", 1)}</button>
        </div>
        <div className="relative mx-auto mt-14 h-[372px] max-w-[1000px]">{FAN.map(([k, d]) => <FanPhone key={k} k={k} d={d} open={still ? full : spring} />)}</div>
      </div>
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
