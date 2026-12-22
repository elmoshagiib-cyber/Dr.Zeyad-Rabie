/**
 * شريط التنقل اللي تحت على الموبايل — بيخلي المنصة تحس إنها تطبيق.
 *  - فيه الحاجات اللي الطالب بيستخدمها كتير بس.
 *  - الزرار اللي في النص: "كورساتي" (الكورسات اللي الطالب مشترك فيها).
 *  - باقي الصفحات في القايمة الجانبية (زرار ☰ في النافبار — StudentDrawer).
 * بيظهر على الشاشات الصغيرة بس (أقل من lg)، ويستخبى في لوحة المدرس وصفحات الدخول وجوه الفيديو/الامتحان.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, useSpring, useTransform } from "framer-motion";
import { Home, LayoutGrid, FileText, ClipboardList, GraduationCap, LogIn, UserPlus, Trophy } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Atom, Benzene, Flask, Formula } from "@/components/ui/ChemDoodles";

type Tab = {
  key: string;
  label: string;
  icon: typeof Home;
  to?: string;
  match?: (path: string, hash: string) => boolean;
  /** الزرار البارز اللي في النص */
  center?: boolean;
};

const HIDDEN_PREFIXES = [
  "/instructor",
  "/staff-login",
  "/login",
  "/register",
  "/reset-password",
  "/dashboard/lesson/",
  "/dashboard/exams/",
  "/dashboard/homework/",
  "/dashboard/mistakes-review",
];

// الترتيب (يمين ← شمال): التعلّم على اليمين، الرئيسية في النص، التقييم على الشمال
const STUDENT_TABS: Tab[] = [
  {
    key: "mine",
    label: "كورساتي",
    icon: GraduationCap,
    to: "/dashboard/courses",
    match: (p) => p.startsWith("/dashboard/courses"),
  },
  {
    key: "courses",
    label: "الكورسات",
    icon: LayoutGrid,
    to: "@courses",
    match: (p, h) => (p === "/" && h === "#courses") || p.startsWith("/courses/") || p.startsWith("/grade/"),
  },
  { key: "home", label: "الرئيسية", icon: Home, to: "/", center: true, match: (p, h) => p === "/" && h !== "#courses" },
  { key: "hw", label: "الواجبات", icon: FileText, to: "/dashboard/homework", match: (p) => p === "/dashboard/homework" },
  { key: "exams", label: "الامتحانات", icon: ClipboardList, to: "/dashboard/exams", match: (p) => p === "/dashboard/exams" },
];

const GUEST_TABS: Tab[] = [
  { key: "champs", label: "الأبطال", icon: Trophy, to: "/leaderboard", match: (p) => p === "/leaderboard" },
  {
    key: "courses",
    label: "الكورسات",
    icon: LayoutGrid,
    to: "/#courses",
    match: (p, h) => (p === "/" && h === "#courses") || p.startsWith("/courses/") || p.startsWith("/grade/") || p.startsWith("/stage/"),
  },
  { key: "home", label: "الرئيسية", icon: Home, to: "/", center: true, match: (p, h) => p === "/" && h !== "#courses" },
  { key: "join", label: "حساب جديد", icon: UserPlus, to: "/register" },
  { key: "login", label: "دخول", icon: LogIn, to: "/login", match: () => false },
];

export function MobileTabBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useApp();
  const isStudent = user?.role === "student";
  const tabs = isStudent ? STUDENT_TABS : GUEST_TABS;


  const path = location.pathname;
  const hash = location.hash;
  const hidden = HIDDEN_PREFIXES.some((p) => path.startsWith(p));

  // مكان التاب المختار: الدايرة والتجويف اللي في الشريط بيتحركوا لمكانه (زي الريفرنس)
  const barRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const activeIndex = Math.max(0, tabs.findIndex((t) => t.match?.(path, hash)));
  const hasActive = tabs.some((t) => t.match?.(path, hash));
  const targetX = w ? w - (activeIndex + 0.5) * (w / tabs.length) : 0; // RTL: أول تاب على اليمين
  const x = useSpring(targetX, { stiffness: 380, damping: 32, mass: 0.9 });
  useEffect(() => {
    x.set(targetX);
  }, [targetX, x]);
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, [hidden]);
  const mask = useTransform(x, (v) =>
    hasActive ? `radial-gradient(circle 37px at ${v}px 6px, transparent 36px, #000 37.5px)` : "none"
  );
  const circleX = useTransform(x, (v) => v - 28);

  // مساحة تحت الصفحة عشان الشريط ميغطيش آخر المحتوى
  useEffect(() => {
    document.body.classList.toggle("has-tabbar", !hidden);
    return () => document.body.classList.remove("has-tabbar");
  }, [hidden]);

  if (hidden) return null;

  const goTo = (to: string) => {
    // الطالب: صفحة كورسات صفّه (أحدث الكورسات) — الرئيسية بقت فيها ملخصه بس
    if (to === "@courses") {
      to = user?.grade ? `/grade/${user.grade}` : "/#courses";
    }
    if (to === "/#courses") {
      const scroll = () => document.getElementById("courses")?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (path === "/") {
        navigate("/#courses", { replace: true });
        scroll();
      } else {
        navigate("/#courses");
        setTimeout(scroll, 450);
      }
      return;
    }
    if (to === "/" && path === "/") {
      navigate("/", { replace: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    navigate(to);
  };

  return (
    <nav
      aria-label="التنقل الرئيسي"
      dir="rtl"
      className="dock-wrap fixed inset-x-0 bottom-0 z-[90] px-3 lg:hidden"
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
    >
      <div ref={barRef} className="relative mx-auto h-[66px] max-w-[460px]">
        {/* الشريط نفسه (بتجويف عند التاب المختار) */}
        <motion.div
          className="dock absolute inset-0 overflow-hidden rounded-[24px]"
          style={{ WebkitMaskImage: mask, maskImage: mask }}
        >
          {/* رسومات كيميا خفيفة جوه الشريط */}
          <span aria-hidden className="dock-doodles pointer-events-none absolute inset-0">
            <span className="absolute" style={{ width: 34, right: "17%", top: -6, transform: "rotate(14deg)" }}><Benzene /></span>
            <span className="absolute" style={{ width: 30, right: "46%", bottom: -9, transform: "rotate(-18deg)" }}><Atom /></span>
            <span className="absolute" style={{ width: 22, left: "21%", top: 4, transform: "rotate(-10deg)" }}><Flask /></span>
            <span className="absolute text-[11px]" style={{ left: "6%", bottom: 5, transform: "rotate(-6deg)" }}><Formula>H₂O</Formula></span>
            <span className="absolute text-[10px]" style={{ right: "4%", bottom: 4, transform: "rotate(8deg)" }}><Formula>CO₂</Formula></span>
          </span>
        </motion.div>

        {/* الدايرة اللي بتتحرك */}
        {hasActive && w > 0 && (
          <motion.span
            aria-hidden
            className="dock-ball absolute -top-[22px] left-0 flex h-[56px] w-[56px] items-center justify-center rounded-full"
            style={{ x: circleX }}
          >
            {(() => {
              const Icon = tabs[activeIndex].icon;
              return (
                <motion.span
                  key={tabs[activeIndex].key}
                  initial={{ scale: 0.4, rotate: -30, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  className="flex"
                >
                  <Icon size={23} strokeWidth={2.2} />
                </motion.span>
              );
            })()}
          </motion.span>
        )}

        <div className="relative flex h-full items-stretch">
          {tabs.map((t, i) => {
            const Icon = t.icon;
            const active = hasActive && i === activeIndex;
            return (
              <button
                key={t.key}
                onClick={() => t.to && goTo(t.to)}
                aria-label={t.label}
                aria-current={active ? "page" : undefined}
                className="dock-btn relative flex flex-1 flex-col items-center justify-end gap-1 pb-[11px]"
              >
                <Icon
                  size={21}
                  strokeWidth={1.9}
                  className="dock-ico transition-all duration-300"
                  style={{ opacity: active ? 0 : 1, transform: active ? "translateY(-8px) scale(.6)" : "none" }}
                />
                <span className={`dock-label ${active ? "dock-label--on" : ""}`}>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <style>{`
        .dock { background: #5800a9; box-shadow: 0 16px 30px -16px rgba(60,0,120,.6); }
        html.dark .dock { background: #161618; box-shadow: 0 16px 30px -14px rgba(0,0,0,.9), inset 0 0 0 1px rgba(255,255,255,.07); }
        .dock-doodles { color: rgba(255,255,255,.11); }
        html.dark .dock-doodles { color: rgba(255,255,255,.06); }
        .dock-ball { background: #EACD2C; color: #2E0A57; box-shadow: 0 8px 18px -8px rgba(234,205,44,.7); }
        html.dark .dock-ball { background: #F5F5F7; color: #111113; box-shadow: 0 8px 20px -8px rgba(0,0,0,.9); }
        .dock-btn { color: rgba(255,255,255,.62); -webkit-tap-highlight-color: transparent; }
        html.dark .dock-btn { color: #8A8A93; }
        .dock-btn:active .dock-ico { transform: scale(.85) !important; }
        .dock-label { font-size: 10.5px; font-weight: 700; line-height: 1; transition: color .2s; }
        .dock-label--on { color: #FFFFFF; font-weight: 900; }
        html.dark .dock-label--on { color: #FFFFFF; }
        .dock-btn:focus-visible { outline: 2px solid #EACD2C; outline-offset: -4px; border-radius: 16px; }
        @media (max-width: 1023px) {
          body.has-tabbar { padding-bottom: calc(92px + env(safe-area-inset-bottom)); }
        }
      `}</style>
    </nav>
  );
}
