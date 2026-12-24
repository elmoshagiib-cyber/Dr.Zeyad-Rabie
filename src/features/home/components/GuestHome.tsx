/**
 * الرئيسية على الموبايل للي لسه معملش حساب:
 * ترحيب (تسجيل، دخول، ولي أمر) → المراحل → كورسات متاحة → ليه المنصة → التطبيق → دعوة للتسجيل → تواصل.
 */
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import type { IconType } from "react-icons";
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa";
import { PiCaretLeftBold, PiDeviceMobileFill, PiUsersThreeFill, PiWhatsappLogoFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import FeatureSlider from "@/features/home/components/FeatureSlider";
import { Atom, Benzene, Flask, Molecule } from "@/components/ui/ChemDoodles";

type Course = { id: string; title: string; thumbnail?: string | null; cover_image?: string | null; grade?: string | null; price?: number | null; is_free?: boolean | null };
type Feature = { title: string; description: string };

const R2 = import.meta.env.VITE_R2_PUBLIC_URL;
const img = (t?: string | null) => (t ? (/^https?:\/\//i.test(t) ? t : `${R2}/${t}`) : "");
const EASE = [0.22, 0.8, 0.24, 1] as const;

const SOCIAL: { I: IconType; to: string; l: string }[] = [
  { I: FaFacebookF, to: "https://www.facebook.com/zeyad.rabi3?locale=ar_AR", l: "فيسبوك" },
  { I: FaYoutube, to: "https://www.youtube.com/@zeyadrabie10", l: "يوتيوب" },
  { I: FaInstagram, to: "https://www.instagram.com/zeyad_rabi33/", l: "إنستجرام" },
  { I: FaTiktok, to: "https://www.tiktok.com/@zeyadrabie172?lang=en", l: "تيك توك" },
];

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
  return (
    <MotionConfig reducedMotion="user">
      <main className="gh page-doodles overflow-hidden pb-8" dir="rtl">
        {/* ── الترحيب: كله في شاشة واحدة ── */}
        <section className="gh-hero flex flex-col items-center px-5 pt-[calc(82px+var(--nb-banner,0px))] text-center">
          <motion.img initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} src="/images/m/teacher.webp" alt="مستر زياد ربيع، مدرس مادة الكيمياء" width={730} height={599} fetchPriority="high" className="gh-photo block" draggable={false} />
          <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.12, ease: EASE }} className="w-full">
            <h1 className="mt-5">
              <span className="gh-t block text-[18px] font-black leading-7">مرحبًا بيك في</span>
              <span className="gh-h relative mt-0.5 inline-block text-[35px] font-black leading-[1.45]">
                منصة الكيميــائي
                <svg aria-hidden viewBox="0 0 220 16" className="absolute -bottom-[7px] left-0 h-[13px] w-full" preserveAspectRatio="none" fill="none" stroke="#EACD2C" strokeWidth="5" strokeLinecap="round">
                  <motion.path d="M216 9C172 3 128 3 90 7C58 10 30 12 4 8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.55, duration: 0.6, ease: EASE }} />
                </svg>
              </span>
            </h1>
            <p className="gh-m mx-auto mt-4 max-w-[305px] text-[14.5px] font-bold leading-[25px]">لا تستعجل النتيجة، فبعض التفاعلات تحتاج وقتًا، لكنها في النهاية تعطي أقوى النتائج.</p>
            <button type="button" onClick={() => navigate("/register")} className="gh-cta mt-5 h-[56px] w-full rounded-[18px] text-[17px] font-black active:scale-[.985]">{kashida("أنشئ حسابك", 2)}</button>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => navigate("/login")} className="gh-soft h-[52px] rounded-[17px] text-[15px] font-black active:scale-[.985]">{kashida("تسجيل الدخول", 1)}</button>
              <button type="button" onClick={onParent} className="gh-soft flex h-[52px] items-center justify-center gap-2 rounded-[17px] text-[15px] font-black active:scale-[.985]"><PiUsersThreeFill size={20} /> ولي الأمر</button>
            </div>
          </motion.div>
        </section>

        {/* ── المراحل ── */}
        <section id="courses" className="scroll-mt-20 pt-11">
          <Head title="اختار مرحلتك" sub="دوس على صفّك وشوف كورساته على طول" />
          <div className="flex flex-col gap-4 px-5">
            {[
              { k: "secondary", t: "المرحلة الثانوية", full: "الثانوي" },
              { k: "prep", t: "المرحلة الإعدادية", full: "الإعدادي" },
            ].map((x, n) => (
              <Rise key={x.k} delay={n * 0.07} className="gh-card overflow-hidden rounded-[26px] p-2">
                <button type="button" aria-label={x.t} onClick={() => navigate(`/stage/${x.k}`)} className="block w-full active:scale-[.985]">
                  <img src={`/images/m/${x.k}-stage.webp`} alt={x.t} width={860} height={484} loading="lazy" className="block h-auto w-full rounded-[19px]" />
                </button>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[["الأول", "أولى"], ["الثاني", "تانية"], ["الثالث", "تالتة"]].map(([g, w]) => (
                    <button key={g} type="button" aria-label={`الصف ${g} ${x.full}`} onClick={() => navigate(`/grade/${encodeURIComponent(`الصف ${g} ${x.full}`)}`)} className="gh-yr flex h-12 items-center justify-center rounded-[18px] text-[16px] font-black active:scale-95">{w}</button>
                  ))}
                </div>
              </Rise>
            ))}
          </div>
        </section>

        {/* ── كورسات ── */}
        {courses.length > 0 && (
          <section className="pt-12">
            <Head title="كورسات متاحة دلوقتي" />
            <div className="gh-row flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1">
              {courses.map((c) => {
                const src = img(c.thumbnail) || img(c.cover_image);
                return (
                  <button key={c.id} type="button" onClick={() => navigate(`/courses/${c.id}`)} className={`gh-card shrink-0 snap-center overflow-hidden rounded-[24px] text-right active:scale-[.985] ${courses.length === 1 ? "w-full" : "w-[78vw] max-w-[310px]"}`}>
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

        {/* ── ليه ── */}
        <section className="pt-12">
          <Head title="ليه تختار مستر زياد؟" />
          <FeatureSlider features={features} />
        </section>

        {/* ── التطبيق ── */}
        <section className="px-5 pt-6">
          <Rise>
            <button type="button" onClick={onInstall} className="gh-card flex w-full items-center gap-3.5 rounded-[22px] p-3.5 text-right active:scale-[.985]">
              <span className="gh-ic flex h-12 w-12 items-center justify-center rounded-[15px]"><PiDeviceMobileFill size={25} /></span>
              <span className="flex-1">
                <span className="gh-t block text-[16px] font-black leading-6">نزّل التطبيق</span>
                <span className="gh-m block text-[13px] font-bold leading-5">وافتح المنصة من شاشة موبايلك</span>
              </span>
              <PiCaretLeftBold size={16} className="gh-m" />
            </button>
          </Rise>
        </section>

        {/* ── الدعوة ── */}
        <section className="px-5 pt-4">
          <Rise className="gh-join relative overflow-hidden text-center text-white">
            <span aria-hidden className="pointer-events-none absolute inset-0 text-white/15">
              <span className="absolute -right-5 -top-4 w-24 rotate-12"><Benzene /></span>
              <span className="absolute -left-6 top-12 w-24 -rotate-12"><Atom /></span>
              <span className="absolute -bottom-3 right-10 w-24 rotate-6"><Molecule /></span>
            </span>
            <h2 className="relative text-[25px] font-black leading-[1.55]">جاهز تبدأ {kashida("التفاعل؟", 2)}</h2>
            <p className="relative mt-1 text-[14.5px] font-bold leading-6 text-white/85">اعمل حسابك في خطوتين</p>
            <button type="button" onClick={() => navigate("/register")} className="relative mt-5 h-[54px] w-full rounded-[17px] bg-[#EACD2C] text-[16.5px] font-black text-[#1F1A05] active:scale-[.985]">{kashida("حساب جديد", 2)}</button>
          </Rise>
        </section>

        {/* ── التواصل ── */}
        <footer className="px-5 pt-9 text-center">
          <a href="https://wa.me/201109414585" target="_blank" rel="noopener noreferrer" className="gh-soft inline-flex h-12 items-center gap-2 rounded-full px-5 text-[14.5px] font-black"><PiWhatsappLogoFill size={21} /> عندك سؤال؟ كلّمنا</a>
          <div className="mt-6 flex justify-center gap-2.5">
            {SOCIAL.map((s) => <a key={s.l} href={s.to} target="_blank" rel="noopener noreferrer" aria-label={s.l} className="gh-so flex h-11 w-11 items-center justify-center rounded-[14px]"><s.I size={18} /></a>)}
          </div>
          <p className="gh-m mt-5 text-[12.5px] font-bold">منصة الكيميائي · مستر زياد ربيع · {new Date().getFullYear()}</p>
        </footer>
      </main>
      <style>{`
        .gh { min-height: 100dvh; background-color: #FFFFFF; } html.dark .gh { background-color: #000000; }
        .gh button, .gh a { -webkit-tap-highlight-color: transparent; transition: transform .15s; } .gh :is(button, a):focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
        .gh-h { color: #6323e6; } html.dark .gh-h { color: #FFFFFF; }
        .gh-t { color: #14101F; } html.dark .gh-t { color: #F5F5F7; }
        .gh-m { color: #6B6B73; } html.dark .gh-m { color: #9A9AA4; }
        .gh-cta { background: #6323e6; color: #FFFFFF; } html.dark .gh-cta { background: #EACD2C; color: #1F1A05; }
        .gh .gh-join { background: #6323e6; border-radius: 30px; padding: 32px 24px 24px; }
        .gh-photo { width: auto; max-width: 100%; height: clamp(186px, calc(100dvh - 424px), 296px); object-fit: contain; }
        .gh-dot { background: #D9D9DE; } html.dark .gh-dot { background: #3A3A42; } .gh-dot--on { background: #6323e6; } html.dark .gh-dot--on { background: #EACD2C; }
        .gh-soft { background: #F2F2F3; color: #6323e6; } html.dark .gh-soft { background: #1D1D21; color: #F5F5F7; }
        .gh-card { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .gh-card { background: #141417; box-shadow: inset 0 0 0 1px #26262B; }
        .gh-yr { background: #F2F2F3; color: #6323e6; } html.dark .gh-yr { background: #232328; color: #EACD2C; } .gh .gh-yr:active { background: #6323e6; color: #FFFFFF; }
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
