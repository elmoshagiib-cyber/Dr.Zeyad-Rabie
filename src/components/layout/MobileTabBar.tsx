/**
 * شريط التنقل اللي تحت على الموبايل (ستايل التطبيقات زي تطبيق الصيدلية):
 *  - شريط مصمت (أبيض في الفاتح، رمادي غامق في الداكن) بتجويف في النص.
 *  - زرار بارز في النص للأكشن الأهم:
 *      طالب سنتر  → مسح الحضور بالـ QR
 *      طالب أونلاين → الكورسات
 *      زائر        → حساب جديد
 *  - الرئيسية دايمًا أول زرار على اليمين.
 * بيظهر على الشاشات الصغيرة بس (أقل من lg)، ويستخبى في لوحة المدرس وصفحات الدخول وجوه الفيديو/الامتحان والماسح.
 */
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import type { IconType } from "react-icons";
import {
  PiHouseBold, PiHouseFill, PiGraduationCapBold, PiGraduationCapFill, PiSquaresFourBold, PiSquaresFourFill,
  PiClipboardTextBold, PiClipboardTextFill, PiScanBold, PiUserPlusBold, PiTrophyBold, PiTrophyFill,
  PiSignInBold, PiSignInFill, PiNotePencilBold, PiNotePencilFill,
} from "react-icons/pi";
import { useApp } from "@/context/AppContext";

type Tab = {
  key: string;
  label: string;
  /** أيقونة عادية + أيقونة مليانة للتاب المختار (Phosphor) */
  icon: IconType;
  iconOn?: IconType;
  to: string;
  match: (path: string, hash: string) => boolean;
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
  "/attendance/scan",
];

const HOME: Tab = { key: "home", label: "الرئيسية", icon: PiHouseBold, iconOn: PiHouseFill, to: "/", match: (p, h) => p === "/" && h !== "#courses" };
const MINE: Tab = { key: "mine", label: "كورساتي", icon: PiGraduationCapBold, iconOn: PiGraduationCapFill, to: "/dashboard/courses", match: (p) => p.startsWith("/dashboard/courses") };
const HW: Tab = { key: "hw", label: "الواجبات", icon: PiNotePencilBold, iconOn: PiNotePencilFill, to: "/dashboard/homework", match: (p) => p === "/dashboard/homework" };
const EXAMS: Tab = { key: "exams", label: "الامتحانات", icon: PiClipboardTextBold, iconOn: PiClipboardTextFill, to: "/dashboard/exams", match: (p) => p === "/dashboard/exams" };
const coursesMatch = (p: string, h: string) => (p === "/" && h === "#courses") || p.startsWith("/courses/") || p.startsWith("/grade/") || p.startsWith("/stage/");

// [يمين، يمين، الزرار البارز، شمال، شمال] — البروفايل في النافبار فوق
const ONLINE: Tab[] = [HOME, MINE, { key: "courses", label: "الكورسات", icon: PiSquaresFourFill, to: "@courses", match: coursesMatch }, HW, EXAMS];
const CENTER: Tab[] = [HOME, MINE, { key: "scan", label: "الحضور", icon: PiScanBold, to: "/attendance/scan", match: (p) => p === "/dashboard/attendance" }, HW, EXAMS];
const GUEST: Tab[] = [
  HOME,
  { key: "courses", label: "الكورسات", icon: PiSquaresFourBold, iconOn: PiSquaresFourFill, to: "/#courses", match: coursesMatch },
  { key: "join", label: "حساب جديد", icon: PiUserPlusBold, to: "/register", match: () => false },
  { key: "champs", label: "الأبطال", icon: PiTrophyBold, iconOn: PiTrophyFill, to: "/leaderboard", match: (p) => p === "/leaderboard" },
  { key: "login", label: "دخول", icon: PiSignInBold, iconOn: PiSignInFill, to: "/login", match: () => false },
];

export function MobileTabBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useApp();
  const isStudent = user?.role === "student";
  const tabs = isStudent ? (user?.studyType === "center" ? CENTER : ONLINE) : GUEST;

  const path = location.pathname;
  const hash = location.hash;
  const hidden = HIDDEN_PREFIXES.some((p) => path.startsWith(p));

  // مساحة تحت الصفحة عشان الشريط ميغطيش آخر المحتوى
  useEffect(() => {
    document.body.classList.toggle("has-tabbar", !hidden);
    return () => document.body.classList.remove("has-tabbar");
  }, [hidden]);

  if (hidden) return null;

  const goTo = (to: string) => {
    if (to === "@courses") to = user?.grade ? `/grade/${user.grade}` : "/#courses";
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
      className="fixed inset-x-0 bottom-0 z-[90] px-3 lg:hidden"
      style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}
    >
      {/* شريط عايم مصمت بحواف مدوّرة */}
      <div className="dock-bar relative mx-auto h-[66px] max-w-[460px] rounded-[24px]">
        <div className="relative flex h-full items-stretch">
          {tabs.map((t, i) => {
            const Icon = t.icon;
            const active = t.match(path, hash);
            if (i === 2) {
              return (
                <button
                  key={t.key}
                  onClick={() => goTo(t.to)}
                  aria-label={t.label}
                  aria-current={active ? "page" : undefined}
                  className="dock-btn relative flex flex-1 flex-col items-center justify-end pb-[11px]"
                >
                  <motion.span
                    whileTap={{ scale: 0.9 }}
                    className={`dock-fab absolute -top-[20px] left-1/2 flex h-[54px] w-[54px] -translate-x-1/2 items-center justify-center rounded-full ${active ? "dock-fab--on" : ""}`}
                  >
                    <Icon size={27} />
                  </motion.span>
                  <span className={`dock-label ${active ? "dock-label--on" : "dock-label--fab"}`}>{t.label}</span>
                </button>
              );
            }
            return (
              <button
                key={t.key}
                onClick={() => goTo(t.to)}
                aria-label={t.label}
                aria-current={active ? "page" : undefined}
                className={`dock-btn relative flex flex-1 flex-col items-center justify-center gap-[5px] ${active ? "dock-btn--on" : ""}`}
              >
                <span className="dock-ico-wrap relative flex h-[30px] w-[50px] items-center justify-center">
                  {active && <motion.span layoutId="dock-pill" className="dock-pill absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  {t.key === "profile" ? (
                    <span className={`dock-avatar relative h-[24px] w-[24px] overflow-hidden rounded-full ${active ? "dock-avatar--on" : ""}`}>
                      <img
                        src={user?.avatar_url || "/images/default-avatar.png"}
                        alt=""
                        className="h-full w-full object-cover"
                        onError={(e) => ((e.currentTarget as HTMLImageElement).src = "/images/default-avatar.png")}
                      />
                    </span>
                  ) : (
                    (() => {
                      const I = active && t.iconOn ? t.iconOn : Icon;
                      return (
                        <motion.span key={active ? "on" : "off"} initial={active ? { scale: 0.7, y: 2 } : false} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 500, damping: 22 }} className="relative flex">
                          <I size={24} />
                        </motion.span>
                      );
                    })()
                  )}
                </span>
                <span className={`dock-label ${active ? "dock-label--on" : ""}`}>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <style>{`
        .dock-bar { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC, 0 8px 24px -12px rgba(0,0,0,.18); }
        html.dark .dock-bar { background: #17171B; box-shadow: inset 0 0 0 1px #26262C, 0 10px 30px -10px rgba(0,0,0,.9); }
        .dock-pill { background: #F2F2F3; } html.dark .dock-pill { background: rgba(234,205,44,.12); }
        .dock-btn { color: #8E8A99; -webkit-tap-highlight-color: transparent; }
        html.dark .dock-btn { color: #8A8A93; }
        .dock-btn--on { color: #5800a9; }
        html.dark .dock-btn--on { color: #EACD2C; }
        .dock-dot { background: #5800a9; }
        html.dark .dock-dot { background: #EACD2C; }
        .dock-btn:active .dock-ico-wrap { transform: scale(.9); }
        .dock-avatar { box-shadow: 0 0 0 1.5px rgba(142,138,153,.55); }
        .dock-avatar--on { box-shadow: 0 0 0 2px #5800a9; }
        html.dark .dock-avatar--on { box-shadow: 0 0 0 2px #EACD2C; }
        .dock-ico-wrap { transition: transform .15s; }
        .dock-fab { background: #5800a9; color: #FFFFFF; box-shadow: 0 0 0 5px #FFFFFF; }
        html.dark .dock-fab { background: #EACD2C; color: #1A1033; box-shadow: 0 0 0 5px #17171B; }
        .dock-fab--on { box-shadow: 0 0 0 5px #FFFFFF, 0 0 0 7px rgba(88,0,169,.25); }
        html.dark .dock-fab--on { box-shadow: 0 0 0 5px #17171B, 0 0 0 7px rgba(234,205,44,.3); }
        .dock-label { font-size: 10.5px; font-weight: 700; line-height: 1; }
        .dock-label--fab { color: #1A1033; font-weight: 900; }
        html.dark .dock-label--fab { color: #F5F5F7; }
        .dock-label--on { font-weight: 900; color: #5800a9; }
        html.dark .dock-label--on { color: #EACD2C; }
        .dock-btn:focus-visible { outline: 2px solid #B348FE; outline-offset: -4px; border-radius: 16px; }
        @media (max-width: 1023px) {
          body.has-tabbar { padding-bottom: calc(96px + env(safe-area-inset-bottom)); }
        }
      `}</style>
    </nav>
  );
}
