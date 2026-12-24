/**
 * الرئيسية على الموبايل للي لسه معملش حساب:
 * ترحيب (تسجيل، دخول، ولي أمر) → المراحل → كورسات متاحة → ليه المنصة → التطبيق → دعوة للتسجيل → تواصل.
 */
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { useEffect, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { PiUsersThreeFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import heroDark from "@/assets/hero-dark.webp";
import heroLight from "@/assets/hero-light.webp";
import StagePicker from "@/features/home/components/StagePicker";
import FeatureStack from "@/features/home/components/FeatureStack";
import AppShowcase from "@/features/home/components/AppShowcase";
import { FreeTry, GuestFaq, useFreeCourse } from "@/features/home/components/GuestStart";
import HomeFinale from "@/features/home/components/HomeFinale";
import { Flask } from "@/components/ui/ChemDoodles";

type Course = { id: string; title: string; thumbnail?: string | null; cover_image?: string | null; grade?: string | null; price?: number | null; is_free?: boolean | null };
type Feature = { title: string; description: string };

const R2 = import.meta.env.VITE_R2_PUBLIC_URL;
const img = (t?: string | null) => (t ? (/^https?:\/\//i.test(t) ? t : `${R2}/${t}`) : "");
const EASE = [0.22, 0.8, 0.24, 1] as const;
/** تلج هادي على أول كارت: المكان، التأخير، المدة، الحجم */
const SNOW = [[7, 2, 13, 4], [18, 9, 16, 3], [29, 5, 12, 5], [41, 12, 17, 3], [54, 1, 14, 4], [66, 7, 15, 3], [77, 4, 12, 5], [88, 10, 16, 4], [95, 6, 14, 3]];

/** بيظهر بهدوء لما يوصله الاسكرول */
const Rise = ({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.45, delay, ease: EASE }}>{children}</motion.div>
);
const Head = ({ title, sub }: { title: string; sub?: string }) => (
  <Rise className="mb-4 px-5">
    <h2 className="gh-h text-[24px] font-black leading-[1.5]">{kashida(title, 2)}</h2>
    {sub && <p className="gh-m text-[14px] font-bold leading-6">{sub}</p>}
  </Rise>
);

export default function GuestHome({ courses, features, onParent, onInstall }: {
  courses: Course[]; features: Feature[]; onParent: () => void; onInstall: () => void;
}) {
  const navigate = useNavigate();
  const free = useFreeCourse();
  // المجاني ليه مكانه لوحده
  const paid = courses.filter((c) => c.id !== free?.id);
  // فاتح من التطبيق نفسه؟ يبقى مفيش داعي نقوله نزّله
  const inApp = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

  // صفحة الصف بتتحمّل في الخلفية عشان تفتح على طول أول ما يدوس
  useEffect(() => {
    const t = setTimeout(() => {
      import("@/features/home/pages/GradeCoursesPage").catch(() => {});
      import("@/features/home/pages/CourseDetailPage").catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <main className="gh page-doodles overflow-x-clip" dir="rtl">
        {/* ── الترحيب: كله في شاشة واحدة ── */}
        <section className="relative px-5 pt-[calc(74px+var(--nb-banner,0px))]">
          {/* الصورة دايبة في لون الصفحة: نهار على الأبيض، وليل بنفسجي على الأسود */}
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="relative -mx-5 [@media(max-height:680px)]:mx-4">
            <img src={heroLight} alt="مستر زياد ربيع، مدرس مادة الكيمياء" width={900} height={1051} fetchPriority="high" className="block h-auto w-full dark:hidden" draggable={false} />
            <img src={heroDark} alt="مستر زياد ربيع، مدرس مادة الكيمياء" width={900} height={1051} fetchPriority="high" className="hidden h-auto w-full dark:block" draggable={false} />
            <span aria-hidden className="gh-snow pointer-events-none absolute inset-0 overflow-hidden">{SNOW.map(([x, d, t, z], i) => <i key={i} style={{ left: `${x}%`, width: z, height: z, animationDelay: `-${d}s`, animationDuration: `${t}s` }} />)}</span>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: EASE }} className="relative -mt-[15%] text-center">
            <h1 className="gh-t text-[15px] font-black leading-6">
              <span className="block text-[19px] leading-[1.7] [@media(max-height:680px)]:hidden">مرحـــبًا بيـك في</span>
              <img src="/images/brand/alkemiaei-brand.svg?v=3" alt="منصة الكيميائي" width={2700} height={750} className="-my-[2.5%] mx-auto block h-auto w-[min(84%,330px)] dark:hidden" draggable={false} />
              <img src="/images/brand/alkemiaei-white.svg?v=2" alt="منصة الكيميائي" width={2700} height={750} className="-my-[2.5%] mx-auto hidden h-auto w-[min(84%,330px)] dark:block" draggable={false} />
            </h1>
            <blockquote className="relative mx-auto mt-3 w-fit px-[32px]">
              <svg aria-hidden viewBox="0 0 34 26" className="absolute right-0 top-[3px] h-[20px] w-[26px]" fill="#EACD2C"><path d="M34 0H20V14H27C27 19 24.500 21.500 20 22V26C29 25.500 34 21 34 12ZM14 0H0V14H7C7 19 4.500 21.500 0 22V26C9 25.500 14 21 14 12Z" /></svg>
              <p className="gh-t text-[clamp(13.5px,3.85vw,15px)] font-black leading-[26px] [text-wrap:balance]">لا تستعجل النتيجة، فبعض التفاعلات تحتاج وقتًا، لكنها في النهاية تعطي أقوى النتائج.</p>
              <svg aria-hidden viewBox="0 0 34 26" className="absolute bottom-[3px] left-0 h-[20px] w-[26px] rotate-180" fill="#EACD2C"><path d="M34 0H20V14H27C27 19 24.500 21.500 20 22V26C29 25.500 34 21 34 12ZM14 0H0V14H7C7 19 4.500 21.500 0 22V26C9 25.500 14 21 14 12Z" /></svg>
            </blockquote>
            <button type="button" onClick={() => navigate("/register")} className="gh-cta mt-4 h-[58px] w-full rounded-[20px] text-[17.5px] font-black active:scale-[.985]">{kashida("أنشئ حسابك", 2)}</button>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.12, ease: EASE }} className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => navigate("/login")} className="gh-soft h-[52px] rounded-[18px] text-[15px] font-black active:scale-[.985]">{kashida("تسجيل الدخول", 1)}</button>
            <button type="button" onClick={onParent} className="gh-soft flex h-[52px] items-center justify-center gap-2 rounded-[18px] text-[15px] font-black active:scale-[.985]"><PiUsersThreeFill size={20} /> ولي الأمر</button>
          </motion.div>
        </section>

        {/* ── المراحل ── */}
        <section id="courses" data-nav="اختار مرحلتك" className="scroll-mt-20 pt-11">
          <Head title="اختار مرحلتك" sub="دوس على صفّك وشوف كورساته" />
          <StagePicker />
        </section>

        {/* ── كورسات ── */}
        {paid.length > 0 && (
          <section data-nav="الكورسات" className="pt-12">
            <Head title="كورسات متاحة دلوقتي" />
            <div className="gh-row flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1">
              {paid.map((c) => {
                const src = img(c.thumbnail) || img(c.cover_image);
                return (
                  <button key={c.id} type="button" onClick={() => navigate(`/courses/${c.id}`, coursePeek(c))} className={`gh-card shrink-0 snap-center overflow-hidden rounded-[24px] text-right active:scale-[.985] ${paid.length === 1 ? "w-full" : "w-[78vw] max-w-[310px]"}`}>
                    <span className="gh-thumb relative block aspect-[16/9.4] overflow-hidden">
                      <span aria-hidden className="gh-thumb-d absolute inset-0 m-auto h-16 w-16"><Flask /></span>
                      {src && <img src={src} alt="" loading="lazy" className="relative h-full w-full object-cover" onError={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = "hidden")} />}
                    </span>
                    <span className="block p-4">
                      <span className="gh-t line-clamp-1 text-[16px] font-black leading-7">{c.title}</span>
                      <span className="mt-1.5 flex items-center justify-between">
                        <span className="gh-m text-[13px] font-bold">{(c.grade || "").replace("الصف ", "")}</span>
                        <span className="gh-price rounded-[10px] px-2.5 py-1 text-[13px] font-black tabular-nums">{c.is_free ? "مجاني" : c.price ? `${Number(c.price)} جنيه` : "التفاصيل"}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {free && <FreeTry course={free} />}

        {/* ── ليه ── */}
        <section data-nav="ليه مستر زياد؟" className="pt-12">
          <Head title="ليه تختار مستر زياد؟" />
          <FeatureStack features={features} />
        </section>

        {/* ── التطبيق: صفحات المنصة جوه تليفونات ── */}
        {!inApp && <AppShowcase onInstall={onInstall} />}
        <GuestFaq free={!!free} />

        {/* ── الدعوة والتواصل ── */}
        <HomeFinale />
      </main>
      <style>{`
        .gh { min-height: 100dvh; background-color: #FFFFFF; } html.dark .gh { background-color: #000000; }
        .gh button, .gh a { -webkit-tap-highlight-color: transparent; transition: transform .15s; } .gh :is(button, a):focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
        .gh-h { color: #6323e6; } html.dark .gh-h { color: #FFFFFF; }
        .gh-t { color: #14101F; } html.dark .gh-t { color: #F5F5F7; }
        .gh-m { color: #6B6B73; } html.dark .gh-m { color: #9A9AA4; }
        .gh-cta { background: #6323e6; color: #FFFFFF; } html.dark .gh-cta { background: #EACD2C; color: #1F1A05; }
        .gh-snow i { position: absolute; top: -8px; border-radius: 50%; background: #FFFFFF; opacity: 0; } @media (prefers-reduced-motion: no-preference) { .gh-snow i { animation: gh-snow linear infinite; } }
        @keyframes gh-snow { 0% { transform: none; opacity: 0; } 10% { opacity: .9; } 85% { opacity: .8; } 100% { transform: translate(16px, 420px); opacity: 0; } }
        .gh-dot { background: #D9D9DE; } html.dark .gh-dot { background: #3A3A42; } .gh-dot--on { background: #6323e6; } html.dark .gh-dot--on { background: #EACD2C; }
        .gh-soft { background: #F2F2F3; color: #6323e6; } html.dark .gh-soft { background: #1D1D21; color: #F5F5F7; }
        .gh-card { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .gh-card { background: #141417; box-shadow: inset 0 0 0 1px #26262B; }
        .gh-go, .gh-ic { background: #F2F2F3; color: #6323e6; } html.dark .gh-go, html.dark .gh-ic { background: #1F1F24; color: #EACD2C; }
        .gh-price { background: #6323e6; color: #FFFFFF; } html.dark .gh-price { background: #EACD2C; color: #1F1A05; }
        .gh-thumb { background: #F2F2F3; color: #C9C9D0; } html.dark .gh-thumb { background: #1D1D21; color: #3A3A42; }
        .gh-fi { background: #F4F4F5; } html.dark .gh-fi { background: #ECECEF; }
        .gh-so { background: #F2F2F3; color: #14101F; } html.dark .gh-so { background: #1D1D21; color: #F5F5F7; }
        .gh-row { scrollbar-width: none; scroll-padding-inline: 20px; } .gh-row::-webkit-scrollbar { display: none; }
      `}</style>
    </MotionConfig>
  );
}
