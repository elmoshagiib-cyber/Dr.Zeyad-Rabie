/**
 * شريط التنقل اللي تحت على الموبايل: شريط بعرض الشاشة (بنفسجي في الفاتح وغامق في الداكن)، وفيه تجويف قاعدة فيه دايرة صفرا بأيقونة الصفحة المفتوحة.
 * التجويف والدايرة بيتزحلقوا مع بعض للتاب اللي اتداس عليه. صفحة مش في الشريط (زي البروفايل) = الشريط سادة.
 * بيظهر في التطبيق المثبّت بس (موبايل وتابلت)، ويستخبى في لوحة المدرس وصفحات الدخول وجوه الفيديو/الامتحان والماسح.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import type { IconType } from "react-icons";
import {
  PiHouseBold, PiHouseFill, PiGraduationCapBold, PiGraduationCapFill, PiSquaresFourBold, PiSquaresFourFill,
  PiClipboardTextBold, PiClipboardTextFill, PiScanBold, PiNotePencilBold, PiNotePencilFill,
} from "react-icons/pi";
import { useUi } from "@/lib/ui";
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
  "/checkout",
  "/staff-login",
  "/login",
  "/register",
  "/reset-password",
  "/dashboard/lesson/",
  "/dashboard/live/",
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

// من اليمين للشمال — البروفايل في النافبار فوق
const ONLINE: Tab[] = [HOME, MINE, { key: "courses", label: "الكورسات", icon: PiSquaresFourBold, iconOn: PiSquaresFourFill, to: "@courses", match: coursesMatch }, HW, EXAMS];
const CENTER: Tab[] = [HOME, MINE, { key: "scan", label: "الحضور", icon: PiScanBold, to: "/attendance/scan", match: (p) => p === "/dashboard/attendance" }, HW, EXAMS];

/** ارتفاع الشريط، والهامش اللي على الجنبين عشان تجويف أول وآخر تاب ميخرجش من الشاشة */
const H = 72, PAD = 14;
/** حافة الشريط من فوق: k = عمق التجويف (0 سادة، 1 كامل) */
const edge = (x: number, w: number, k: number) => {
  const p = (dx: number, y: number) => `${(x + dx).toFixed(2)} ${(y * k).toFixed(2)}`;
  return `M-4 0L${p(-43.3, 0)}C${p(-38.4, 0)} ${p(-34.3, 3.4)} ${p(-33.4, 8.2)}C${p(-30.5, 24.3)} ${p(-16.4, 36)} ${p(0, 36)}C${p(16.4, 36)} ${p(30.5, 24.3)} ${p(33.4, 8.2)}C${p(34.3, 3.4)} ${p(38.4, 0)} ${p(43.3, 0)}L${w + 4} 0V200H-4Z`;
};

export function MobileTabBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useApp();
  const isStudent = user?.role === "student";
  const tabs = user?.studyType === "center" ? CENTER : ONLINE;

  const path = location.pathname;
  const hash = location.hash;
  // اللي معملش حساب بيتنقل من النافبار بس
  const app = useUi() === "app";
  const hidden = !app || !isStudent || HIDDEN_PREFIXES.some((p) => path.startsWith(p));

  // مساحة تحت الصفحة عشان الشريط ميغطيش آخر المحتوى
  useEffect(() => {
    document.body.classList.toggle("has-tabbar", !hidden);
    return () => document.body.classList.remove("has-tabbar");
  }, [hidden]);

  const on = tabs.findIndex((t) => t.match(path, hash));
  const bar = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const x = useMotionValue(0);
  const k = useMotionValue(0);
  const d = useTransform([x, k], ([a, b]: number[]) => edge(a, w, b));
  const still = useReducedMotion();
  const last = useRef({ w: 0, on: -1 });

  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    const read = () => setW(el.offsetWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hidden]);

  useLayoutEffect(() => {
    if (!w) return;
    const inner = Math.min(w, w >= 768 ? 760 : 560) - PAD * 2;
    const to = (w + inner) / 2 - ((on < 0 ? 0 : on) + 0.5) * (inner / tabs.length);
    // أول ظهور، تغيير مقاس، أو راجع من صفحة مش في الشريط: يقف في مكانه على طول
    const jump = still || last.current.w !== w || last.current.on < 0;
    const fresh = last.current.w === 0;
    last.current = { w, on };
    const a = on < 0 ? null : jump ? (x.set(to), null) : animate(x, to, { type: "spring", stiffness: 260, damping: 27 });
    const b = still || fresh ? (k.set(on < 0 ? 0 : 1), null) : animate(k, on < 0 ? 0 : 1, { duration: 0.28, ease: [0.22, 0.8, 0.24, 1] });
    return () => { a?.stop(); b?.stop(); };
  }, [w, on, tabs.length, still, x, k]);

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

  const Now = on < 0 ? null : tabs[on].iconOn || tabs[on].icon;
  return (
    <nav aria-label="التنقل الرئيسي" dir="rtl" className="dock fixed inset-x-0 bottom-0 z-[90]" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div ref={bar} className="relative w-full" style={{ height: H }}>
        <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%+env(safe-area-inset-bottom))] w-full" style={{ clipPath: "inset(-12px 0 0 0)", overflow: "visible" }}>
          {/* اللي ورا التجويف لون الصفحة سادة، فالكلام مبيبانش مقصوص جواه */}
          <rect width="100%" height="100%" className="dock-back" />
          <motion.path d={d} className="dock-shape" />
        </svg>

        {/* الدايرة اللي قاعدة في التجويف */}
        <motion.span aria-hidden className="pointer-events-none absolute left-0 top-0 z-10" style={{ x, scale: k }}>
          <span className="dock-ball absolute -left-[27px] -top-[25px] flex h-[54px] w-[54px] items-center justify-center rounded-full">
            <AnimatePresence initial={false} mode="popLayout">
              {Now && (
                <motion.span key={tabs[on].key} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 14, opacity: 0 }} transition={{ duration: 0.22 }} className="flex">
                  <Now size={27} />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </motion.span>

        <div className="relative mx-auto flex h-full max-w-[560px] md:max-w-[760px]" style={{ paddingInline: PAD }}>
          {tabs.map((t, i) => {
            const Icon = t.icon;
            const active = i === on;
            return (
              <button key={t.key} type="button" onClick={() => goTo(t.to)} aria-label={t.label} aria-current={active ? "page" : undefined} className={`dock-btn relative flex min-w-0 flex-1 flex-col items-center justify-end pb-[10px] ${active ? "dock-btn--on" : ""}`}>
                {/* مساحة لمس الدايرة اللي طالعة فوق الشريط */}
                {active && <span aria-hidden className="absolute inset-x-1 -top-[26px] h-[26px]" />}
                <span className="dock-ico mb-[5px] flex"><Icon size={25} /></span>
                <span className="dock-label whitespace-nowrap">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <style>{`
        .dock-shape { fill: #6323E6; stroke: #FFFFFF; stroke-width: 6; paint-order: stroke; }
        html.dark .dock-shape { fill: #17171B; stroke: #000000; }
        .dock-back { fill: #FFFFFF; } html.dark .dock-back { fill: #000000; }
        .dock-ball { background: #EACD2C; color: #17112B; }
        .dock-btn { color: #FFFFFF; -webkit-tap-highlight-color: transparent; }
        .dock-ico { transition: transform .3s cubic-bezier(.22,.8,.24,1), opacity .18s; }
        .dock-btn--on .dock-ico { transform: translateY(-16px) scale(.6); opacity: 0; }
        .dock-btn:active .dock-ico { transform: scale(.88); }
        .dock-label { font-size: 12.5px; font-weight: 700; line-height: 1.35; opacity: .88; transition: opacity .2s; }
        .dock-btn--on .dock-label { font-weight: 900; opacity: 1; }
        .dock-btn:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: -4px; border-radius: 16px; }
        body.has-tabbar { padding-bottom: calc(108px + env(safe-area-inset-bottom)); }
        @media (min-width: 768px) { .dock-label { font-size: 15px; } .dock-ico svg { width: 28px; height: 28px; } }
      `}</style>
    </nav>
  );
}
