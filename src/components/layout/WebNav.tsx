/**
 * نافبار الموقع (تابلت وكمبيوتر): كبسولة عايمة بتلم نفسها وانت نازل.
 * العلامة البنفسجي بتمشي ورا الماوس وترجع لمكان الصفحة، وخط أصفر رفيع تحت بيمشي مع القراءة.
 */
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { PiBellBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { ModeSwitch } from "@/components/ui/ModeSwitch";
import { UserMenu } from "@/components/layout/navbar/UserMenu";

type L = { t: string; to: string; on?: (p: string) => boolean };
const GUEST: L[] = [
  { t: "الرئيسية", to: "/", on: (p) => p === "/" },
  { t: "المراحل", to: "/#courses", on: (p) => p.startsWith("/grade/") },
  { t: "ليه مستر زياد", to: "/#why" },
  { t: "التطبيق", to: "/#app" },
  { t: "الأسئلة", to: "/#faq" },
];
const STUDENT: L[] = [
  { t: "الرئيسية", to: "/", on: (p) => p === "/" },
  { t: "كورساتي", to: "/dashboard/courses", on: (p) => p.startsWith("/dashboard/courses") || p.startsWith("/courses/") },
  { t: "الواجبات", to: "/dashboard/homework", on: (p) => p.startsWith("/dashboard/homework") },
  { t: "الامتحانات", to: "/dashboard/exams", on: (p) => p.startsWith("/dashboard/exams") },
  { t: "المعمل", to: "/dashboard/chemistry-lab", on: (p) => p.startsWith("/dashboard/chemistry-lab") },
];

export function WebNav({ unread }: { unread: number }) {
  const { user, loading } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const read = useMotionValue(0);
  const bar = useSpring(read, { stiffness: 140, damping: 28 });
  const [small, setSmall] = useState(false);
  const [hover, setHover] = useState(-1);
  const links = user ? STUDENT : GUEST;
  const here = links.findIndex((l) => l.on?.(pathname));
  const at = hover >= 0 ? hover : here;

  useEffect(() => {
    const on = () => {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      read.set(range > 200 ? Math.min(1, window.scrollY / range) : 0);
      setSmall(window.scrollY > 60);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [read, pathname]);

  const go = (to: string) => {
    const id = to.split("#")[1];
    if (id && pathname === "/") return document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    if (to === "/" && pathname === "/") return window.scrollTo({ top: 0, behavior: "smooth" });
    navigate(to);
  };

  return (
    <div dir="rtl" className="pointer-events-none px-5 pt-3.5 max-md:hidden">
      <nav aria-label="القايمة الرئيسية" className={`wn pointer-events-auto relative mx-auto flex items-center justify-between rounded-full pl-3 pr-6 ${small ? "wn--s" : ""}`}>
        <button type="button" onClick={() => go("/")} aria-label="منصة الكيميائي، الرئيسية" className="shrink-0 cursor-pointer transition-transform duration-300 hover:scale-[1.04]">
          <img src="/images/brand/alkemiaei-brand.svg?v=3" alt="" className="h-[44px] w-auto dark:hidden" draggable={false} />
          <img src="/images/brand/alkemiaei-white.svg?v=2" alt="" className="hidden h-[44px] w-auto dark:block" draggable={false} />
        </button>

        <ul className="flex items-center max-lg:hidden" onMouseLeave={() => setHover(-1)}>
          {links.map((l, i) => (
            <li key={l.t}>
              <button type="button" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(-1)} onClick={() => go(l.to)} aria-current={i === here ? "page" : undefined}
                className={`relative h-10 cursor-pointer whitespace-nowrap rounded-full px-[15px] text-[15.5px] xl:px-[18px] font-extrabold transition-colors duration-200 ${i === at ? "text-white" : "wn-l"}`}>
                {i === at && <motion.span layoutId="wn-ink" className="absolute inset-0 rounded-full bg-[#6323E6]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative">{l.t}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 items-center gap-2">
          <ModeSwitch className="mx-1 cursor-pointer" />
          {user ? (
            <>
              <button type="button" onClick={() => navigate("/dashboard/announcements")} aria-label={unread ? `الإشعارات، ${unread} جديد` : "الإشعارات"} className="wn-b relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-transform hover:-rotate-12">
                <PiBellBold size={22} />
                {unread > 0 && <span className="absolute right-[10px] top-[9px] h-2.5 w-2.5 rounded-full bg-[#EF4444]" />}
              </button>
              <div className="wn-me"><UserMenu /></div>
            </>
          ) : !loading && (
            <>
              <button type="button" onClick={() => navigate("/login")} className="wn-l h-11 cursor-pointer whitespace-nowrap rounded-full px-4 text-[15.5px] font-extrabold hover:underline hover:decoration-[#EACD2C] hover:decoration-[3px] hover:underline-offset-8">تسجيل الدخول</button>
              <button type="button" onClick={() => navigate("/register")} className="wn-cta h-11 cursor-pointer whitespace-nowrap rounded-full px-6 text-[15.5px] font-black transition-transform duration-300 hover:scale-[1.05] active:scale-95">حساب جديد</button>
            </>
          )}
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"><motion.i className="absolute inset-x-0 bottom-0 block h-[3px] origin-right bg-[#EACD2C]" style={{ scaleX: bar }} /></span>
      </nav>
      <style>{`
        .wn { height: 68px; max-width: 1240px; background: rgba(255,255,255,.9); -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); box-shadow: inset 0 0 0 1px #E6E6E9, 0 14px 34px -22px rgba(0,0,0,.35); transition: max-width .6s cubic-bezier(.45,0,.15,1), height .5s cubic-bezier(.45,0,.15,1), background-color .3s; }
        html.dark .wn { background: rgba(20,20,23,.88); box-shadow: inset 0 0 0 1px #2B2B31, 0 14px 34px -18px rgba(0,0,0,.9); }
        .wn--s { max-width: 1060px; height: 60px; }
        .wn-l { color: #14101F; } html.dark .wn-l { color: #F5F5F7; }
        .wn-b { background: #F2F2F3; color: #6323E6; } html.dark .wn-b { background: #26262B; color: #EACD2C; }
        .wn-cta { background: #6323E6; color: #FFFFFF; } html.dark .wn-cta { background: #EACD2C; color: #17112B; }
        .wn-me > div > button { width: 44px; height: 44px; }
        .wn :is(button, a):focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
      `}</style>
    </div>
  );
}
