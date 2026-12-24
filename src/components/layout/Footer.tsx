/** فوتر الموقع (تابلت وكمبيوتر): سايل بنفسجي بيتموّج، والدعوة للتسجيل بتظهر للزائر بس. الفون ليه آخره الخاص. */
import { useLocation, useNavigate } from "react-router-dom";
import { motion, MotionConfig } from "framer-motion";
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa";
import { PiWhatsappLogoFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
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

export function Footer() {
  const navigate = useNavigate();
  const { user, loading } = useApp();
  const { pathname } = useLocation();
  const cta = !user && !loading && !/^\/(login|register|reset-password)/.test(pathname);
  return (
    <MotionConfig reducedMotion="user">
      <footer dir="rtl" className="ft relative mt-[120px] bg-[#6323E6] text-white max-md:hidden">
        <Wave back color="#4814B0" w={520} h={64} dur={16} className="bottom-[calc(100%-2px)]" />
        <Wave color="#6323E6" w={420} h={44} dur={11} className="bottom-[calc(100%-2px)]" />
        {cta && (
          <motion.div aria-hidden className="ft-flask absolute -top-[150px] left-[11%] h-[186px] w-[172px]" animate={{ y: [0, -10, 0], rotate: [-9, -3, -9] }} transition={{ duration: 5, ease: "easeInOut", repeat: Infinity }}>
            <LiveFlask fill={0.66} corked={false} done={false} shake={0} drop={0} />
          </motion.div>
        )}
        <div className="relative overflow-hidden">
          <span aria-hidden className="pointer-events-none absolute inset-0">{BUBBLES.map(([x, r, d, t]) => <i key={x} className="ft-bub absolute -bottom-8 block rounded-full border-2 border-white/25" style={{ left: `${x}%`, width: r * 2, height: r * 2, animationDelay: `-${d}s`, animationDuration: `${t}s` }} />)}</span>
          <div className="relative mx-auto max-w-[1240px] px-8 pb-8 pt-12">
            {cta && (
              <div className="flex flex-wrap items-end justify-between gap-8 pb-16 pt-6">
                <motion.h2 initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.24, 1] }} className="text-[clamp(54px,7.4vw,112px)] font-black leading-[1.3]">جاهز تبدأ<br />{kashida("التفاعل؟", 3)}</motion.h2>
                <div className="pb-4">
                  <p className="mb-5 text-[20px] font-bold">اعمل حسابك في خطوتين وابدأ على طول</p>
                  <button type="button" onClick={() => navigate("/register")} className="ft-btn h-[72px] rounded-full bg-[#EACD2C] px-14 text-[23px] font-black text-[#17112B]">{kashida("حساب جديد", 2)}</button>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-10">
              <div>
                <button type="button" onClick={() => navigate("/")} aria-label="الرئيسية" className="cursor-pointer"><img src="/images/brand/alkemiaei-white.svg?v=2" alt="منصة الكيميائي" className="-mr-3 h-[74px] w-auto" draggable={false} /></button>
                <p className="mt-1 text-[17px] font-bold text-white/85">كيمياء مع مستر زياد ربيع</p>
                <div className="mt-6 flex gap-2.5">{SOCIAL.map((s) => <a key={s.l} href={s.to} target="_blank" rel="noopener noreferrer" aria-label={s.l} className="ft-so flex h-[50px] w-[50px] items-center justify-center rounded-full"><s.I size={20} /></a>)}</div>
              </div>
              <nav aria-label="الصفوف" className="grid grid-flow-col grid-rows-3 gap-x-12 gap-y-1">{GRADES.map((g) => <button key={g} type="button" onClick={() => navigate(`/grade/${encodeURIComponent(g)}`)} className="ft-link py-1.5 text-right text-[17px] font-bold">{g}</button>)}</nav>
              <a href="https://wa.me/201109414585" target="_blank" rel="noopener noreferrer" className="ft-btn flex h-[62px] items-center gap-3 rounded-full bg-[#4814B0] px-8 text-[18px] font-black"><PiWhatsappLogoFill size={26} /> كلّم الدعم على واتساب</a>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-6 text-[15px] font-bold text-white/85">
              <span>منصة الكيميائي · مستر زياد ربيع · {Math.max(2027, new Date().getFullYear())}</span>
              <span>تطوير <a href="https://wa.me/201064858547" target="_blank" rel="noopener noreferrer" dir="ltr" className="font-black text-white underline decoration-[#EACD2C] decoration-2 underline-offset-4">Code Reapers</a></span>
            </div>
          </div>
        </div>
        <style>{`
          .ft-btn { cursor: pointer; transition: transform .35s cubic-bezier(.34,1.56,.64,1); } .ft-btn:hover { transform: translateY(-4px) scale(1.03); }
          .ft-so { background: #4814B0; transition: transform .3s cubic-bezier(.34,1.56,.64,1), background-color .25s, color .25s; } .ft-so:hover { background: #EACD2C; color: #17112B; transform: translateY(-5px) rotate(-8deg); }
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
