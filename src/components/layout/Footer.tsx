/** فوتر الموقع (تابلت وكمبيوتر): سايل بنفسجي بيتموّج، والدعوة للتسجيل بتظهر للزائر بس. الفون ليه آخره الخاص. */
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa";
import { PiWhatsappLogoFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { useMyGrade } from "@/lib/myGrade";
import { kashida } from "@/components/ui/KTitle";
import { Wave } from "@/components/ui/Liquid";
import { LiveFlask } from "@/features/auth/components/AuthFlask";

const SOCIAL = [
  { I: FaFacebookF, to: "https://www.facebook.com/zeyad.rabi3?locale=ar_AR", l: "فيسبوك" },
  { I: FaYoutube, to: "https://www.youtube.com/@zeyadrabie10", l: "يوتيوب" },
  { I: FaInstagram, to: "https://www.instagram.com/zeyad_rabi33/", l: "إنستجرام" },
  { I: FaTiktok, to: "https://www.tiktok.com/@zeyadrabie172?lang=en", l: "تيك توك" },
];
const GRADES = ["الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي", "الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي"];
const BUBBLES = [[6, 11, 0, 9], [19, 7, 3, 7], [38, 14, 5, 10], [55, 8, 1.5, 7.5], [71, 12, 6, 9], [84, 7, 2.5, 7], [94, 10, 4, 8]];

const Col = ({ t, children }: { t: string; children: ReactNode }) => <nav aria-label={t} className="flex flex-col items-start"><h3 className="mb-2 text-[22px] font-black leading-[1.5] text-[#EACD2C]">{t}</h3>{children}</nav>;
const Link = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <button type="button" onClick={onClick} className="ft-link min-h-[42px] whitespace-nowrap text-right text-[16.500px] font-bold md:text-[17.500px]">{children}</button>;

export function Footer() {
  const navigate = useNavigate();
  const { user, loading } = useApp(), mine = useMyGrade();
  const { pathname } = useLocation();
  const cta = !user && !loading && !/^\/(login|register|reset-password)/.test(pathname);
  return (
    <MotionConfig reducedMotion="user">
      <footer dir="rtl" className={`ft relative mt-[120px] bg-[#6323E6] text-white app:hidden ${user ? "" : "max-md:hidden"}`}>
        <Wave back color="#4814B0" w={520} h={64} dur={16} className="bottom-[calc(100%-2px)]" />
        <Wave color="#6323E6" w={420} h={44} dur={11} className="bottom-[calc(100%-2px)]" />
        {cta && (
          <div aria-hidden className="ft-flask lq-bob absolute -top-[150px] left-[11%] h-[186px] w-[172px]">
            <LiveFlask fill={0.66} corked={false} done={false} shake={0} drop={0} />
          </div>
        )}
        <div className="relative overflow-hidden">
          <span aria-hidden className="pointer-events-none absolute inset-0">{BUBBLES.map(([x, r, d, t]) => <i key={x} className="ft-bub absolute -bottom-8 block rounded-full border-2 border-white/25" style={{ left: `${x}%`, width: r * 2, height: r * 2, animationDelay: `-${d}s`, animationDuration: `${t}s` }} />)}</span>
          <div className="relative mx-auto max-w-[1240px] px-5 pb-8 pt-10 md:px-8 md:pt-12 md:max-[1420px]:pb-10">
            {cta && (
              <div className="flex flex-wrap items-end justify-between gap-8 pb-16 pt-6">
                <motion.h2 initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.24, 1] }} className="text-[clamp(54px,7.4vw,112px)] font-black leading-[1.3]">جاهز تبدأ<br />{kashida("التفاعل؟", 3)}</motion.h2>
                <div className="pb-4">
                  <p className="mb-5 text-[20px] font-bold">اعمل حسابك في خطوتين وابدأ على طول</p>
                  <button type="button" onClick={() => navigate("/register")} className="ft-btn h-[72px] rounded-full bg-[#EACD2C] px-14 text-[23px] font-black text-[#17112B]">{kashida("حساب جديد", 2)}</button>
                </div>
              </div>
            )}
            {/* الاسم والسوشيال */}
            <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-5 max-md:flex-col">
              <div className="max-md:text-center">
                <button type="button" onClick={() => navigate("/")} aria-label="الرئيسية" className="cursor-pointer"><img src="/images/brand/alkemiaei-white.svg?v=2" alt="منصة الكيميائي" className="h-[64px] w-auto md:-mr-3 md:h-[78px]" draggable={false} /></button>
                <p className="text-[17px] font-bold leading-[1.7] md:text-[18.500px]">كيمياء مع مستر زياد ربيع</p>
              </div>
              <div className="flex gap-1.5">{SOCIAL.map((s) => <a key={s.l} href={s.to} target="_blank" rel="noopener noreferrer" aria-label={s.l} className="ft-so relative flex h-[62px] w-[58px] items-center justify-center"><svg aria-hidden viewBox="0 0 58 62" className="absolute inset-0 h-full w-full"><path d="M29 7L49 18.500V43.500L29 55L9 43.500V18.500Z" fill="currentColor" stroke="currentColor" strokeWidth="9" strokeLinejoin="round" /></svg><s.I size={22} className="relative text-white" /></a>)}</div>
            </div>
            {/* اللينكات */}
            <div className={`mt-9 grid gap-x-4 gap-y-7 border-t-2 border-[#7C46EC] pt-8 ${mine ? "grid-cols-2 md:grid-cols-[1fr_1fr_auto]" : "grid-cols-3 md:grid-cols-[1fr_1fr_1fr_auto]"} md:gap-x-8 md:pt-9`}>
              {((mine ? [["كورسات صفّك", [mine]]] : [["ثانوي", GRADES.slice(0, 3)], ["إعدادي", GRADES.slice(3)]]) as [string, string[]][]).map(([t, l]) => <Col key={t} t={t}>{l.map((g) => <Link key={g} onClick={() => navigate(`/grade/${encodeURIComponent(g)}`)}>{mine ? g : g.replace(/ (الثانوي|الإعدادي)$/, "")}</Link>)}</Col>)}
              <Col t="المنصة">
                {(user ? [["كورساتي", "/dashboard/courses"], ["المعمل", "/dashboard/chemistry-lab"], ["الأبطال", "/dashboard/leaderboard"]] : [["ليه مستر زياد", "/#why"], ["التطبيق", "/#app"], ["أسئلة بتتكرر", "/#faq"]]).map(([t, to]) => <Link key={to} onClick={() => { const id = to.split("#")[1]; if (id && pathname === "/") document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); else navigate(to); }}>{t}</Link>)}
              </Col>
              <div className={`${mine ? "max-md:col-span-2" : "max-md:col-span-3"} md:text-left`}>
                <h3 className="mb-3 text-[22px] font-black leading-[1.5] max-md:text-center md:text-right">محتاج مساعدة؟</h3>
                <a href="https://wa.me/201109414585" target="_blank" rel="noopener noreferrer" className={`ft-btn flex h-[60px] items-center justify-center gap-3 rounded-full px-7 text-[17.500px] font-black ${cta ? "bg-[#4814B0]" : "bg-[#EACD2C] text-[#17112B]"}`}><PiWhatsappLogoFill size={27} /> كلّمنا على واتساب</a>
              </div>
            </div>
            <div className="mt-9 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[15.500px] font-bold md:max-[1420px]:pl-[72px] max-md:flex-col max-md:text-center">
              <span>© {Math.max(2027, new Date().getFullYear())} منصة الكيميائي</span>
              <span>تطوير <a href="https://wa.me/201064858547" target="_blank" rel="noopener noreferrer" dir="ltr" className="font-black underline decoration-[#EACD2C] decoration-2 underline-offset-4">Code Reapers</a></span>
            </div>
          </div>
        </div>
        <style>{`
          .ft-btn { cursor: pointer; transition: transform .35s cubic-bezier(.34,1.56,.64,1); } .ft-btn:hover { transform: translateY(-4px) scale(1.03); }
          .ft-so { color: #4814B0; transition: transform .3s cubic-bezier(.34,1.56,.64,1), color .25s; } .ft-so:hover { color: #17112B; transform: translateY(-5px) rotate(-8deg); }
          .ft-link { cursor: pointer; transition: color .2s, transform .3s; } .ft-link:hover { color: #EACD2C; transform: translateX(-6px); }
          .ft :is(a, button):focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; }
          .ft-flask .fl-glass { fill: #FFFFFF; } html.dark .ft-flask .fl-glass { fill: #17171B; } .ft-flask .fl-line { stroke: #17112B; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; } html.dark .ft-flask .fl-line { stroke: #FFFFFF; }
          .ft-flask .fl-back { fill: #B89F17; } .ft-flask .fl-liquid { fill: #EACD2C; } .ft-flask .fl-bubble { fill: #FFFFFF; } .ft-flask .fl-mark { stroke: #17112B; stroke-width: 3.5; stroke-linecap: round; } html.dark .ft-flask .fl-mark { stroke: #FFFFFF; }
          @media (prefers-reduced-motion: no-preference) { .ft-bub { animation: ft-rise linear infinite; } } @media (prefers-reduced-motion: reduce) { .ft-bub { display: none; } }
          @keyframes ft-rise { 0% { transform: translateY(0); opacity: 0; } 12% { opacity: 1; } 80% { opacity: .7; } 100% { transform: translateY(-640px) translateX(18px); opacity: 0; } }
        `}</style>
      </footer>
    </MotionConfig>
  );
}
