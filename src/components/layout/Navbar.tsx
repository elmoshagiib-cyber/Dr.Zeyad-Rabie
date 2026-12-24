import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { GuestActions } from "@/components/layout/navbar/GuestActions";
import { ThemeSwitch } from "@/components/layout/navbar/ThemeSwitch";
import { kashida } from "@/components/ui/KTitle";
import { PiBellBold, PiSunDimBold, PiMoonStarsBold, PiUserBold, PiCaretLeftBold, PiListBold, PiXBold, PiUsersThreeFill } from "react-icons/pi";

import { motion, AnimatePresence } from "framer-motion";
import { UserMenu } from "@/components/layout/navbar/UserMenu";

import { FaReact } from "react-icons/fa6";
import { Bell, Search, Users, Timer, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useTheme } from "@/context/ThemeContext";
import { supabase } from "@/lib/supabase";
import { LoginButton } from "@/components/layout/navbar/LoginButton";
import { RegisterButton } from "@/components/layout/navbar/RegisterButton";
import { ModeSwitch } from "@/components/ui/ModeSwitch";
import { ParentAccessModal } from "@/components/layout/navbar/ParentAccessModal";
import { StudentDrawer } from "@/components/layout/StudentDrawer";
/** brand: على الموبايل النافبار بياخد لون المنصة ويتصل بهيدر الصفحة اللي تحته (الرئيسية للطالب، كورساتي، الكورسات) */
const PAGE_TITLES: [RegExp, string][] = [
  [/^\/dashboard\/courses/, "كورساتي"],
  [/^\/dashboard\/exams$/, "الامتحانات"],
  [/^\/dashboard\/homework$/, "الواجبات"],
  [/^\/dashboard\/homework\//, "الواجب"],
  [/^\/dashboard\/exams\//, "الامتحان"],
  [/^\/dashboard\/mistakes-review/, "مراجعة أخطائي"],
  [/^\/dashboard\/announcements/, "الإشعارات"],
  [/^\/dashboard\/mistakes$/, "أخطائي"],
  [/^\/dashboard\/attendance/, "حضوري"],
  [/^\/dashboard\/forum/, "المسابقة"],
  [/^\/dashboard\/leaderboard|^\/leaderboard/, "الأبطال"],
  [/^\/dashboard\/chemistry-lab/, "المعمل"],
  [/^\/dashboard\/home/, "لوحتي"],
  [/^\/profile/, "حسابي"],
  [/^\/grade\//, "الكورسات"],
  [/^\/stage\//, "الصفوف"],
  [/^\/courses\//, "تفاصيل الكورس"],
];
function mobilePageTitle(path: string) {
  for (const [re, t] of PAGE_TITLES) if (re.test(path)) return t;
  return null;
}

export function Navbar({ brand = false }: { brand?: boolean } = {}) {
const [scrollProgress, setScrollProgress] = useState(0);


  const [mobileOpen, setMobileOpen] = useState(false);
  const [parentOpen, setParentOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const navigate = useNavigate();
  const { pathname } = useLocation();
  // الموبايل: الصفحات الداخلية بيظهر فيها رجوع + اسم الصفحة بس
  const pageTitle = mobilePageTitle(pathname);
  const { user, loading: authLoading } = useApp();
  const guest = !user && !authLoading;
  const { isDark, toggleTheme } = useTheme();
const [isScrolled, setIsScrolled] = useState(false);
// الموبايل: النافبار بيستخبى وانت نازل، ويرجع أول ما تطلع لفوق
const [navHidden, setNavHidden] = useState(false);
const [phoneProgress, setPhoneProgress] = useState(0);
const menuBox = useRef<HTMLDivElement>(null);
useEffect(() => {
  let last = 0;
  let lastEl: EventTarget | null = null;
  const onScroll = (e: Event) => {
    if (window.innerWidth >= 768) return setNavHidden(false);
    const t = e.target as any;
    const page = t === document || t === window;
    const y = page ? window.scrollY : t?.scrollTop ?? 0;
    // شريط التقدّم: الصفحة نفسها أو أي صفحة بتتحرك جوه صندوق كبير
    const box = page ? document.documentElement : t;
    if (page || (box?.clientHeight || 0) > window.innerHeight * 0.6) {
      const range = box.scrollHeight - box.clientHeight;
      setPhoneProgress(range > 80 ? Math.min(100, Math.max(0, (y / range) * 100)) : 0);
    }
    if (t !== lastEl) { lastEl = t; last = y; return; }
    const d = y - last;
    if (Math.abs(d) < 6) return;
    setNavHidden(d > 0 && y > 80);
    last = y;
  };
  document.addEventListener("scroll", onScroll, { capture: true, passive: true });
  return () => document.removeEventListener("scroll", onScroll, { capture: true } as any);
}, []);
useEffect(() => { setNavHidden(false); setPhoneProgress(0); setMobileOpen(false); }, [pathname]);
// قايمة الزائر بتقفل لما يدوس بره أو Escape
useEffect(() => {
  if (!mobileOpen) return;
  const out = (e: PointerEvent) => !menuBox.current?.contains(e.target as Node) && setMobileOpen(false);
  const esc = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
  document.addEventListener("pointerdown", out);
  document.addEventListener("keydown", esc);
  return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
}, [mobileOpen]);
const [unreadCount, setUnreadCount] = useState(0);

const [bannerNotif, setBannerNotif] = useState<{ id: number; title: string; is_pinned: boolean; banner_end_at: string | null } | null>(null);
const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);
const [bannerVisible, setBannerVisible] = useState(false);

const loadBanner = useCallback(async () => {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, title, is_pinned, is_banner, banner_end_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return;

  if (!data) {
    setBannerNotif(null);
    setBannerVisible(false);
    return;
  }

  // لو ده إشعار "شريط عداد" وانتهى وقته، اعتبره غير موجود
  if (data.is_banner && data.banner_end_at && new Date(data.banner_end_at).getTime() <= Date.now()) {
    setBannerNotif(null);
    setBannerVisible(false);
    return;
  }

  const dismissedId = localStorage.getItem("dismissed_banner_id");
  const wasDismissed = dismissedId === String(data.id);

  setBannerNotif(data);
  // المثبّت: لو الطالب قفله يفضل مقفول لحد ما يفتح المنصة تاني (كان بيرجع كل 20 ثانية)
  const closedNow = sessionStorage.getItem("closed_banner_id") === String(data.id);
  setBannerVisible(data.is_pinned ? !closedNow : !wasDismissed);
}, []);

// الموبايل: نعرّف باقي الصفحة بطول الشريط عشان المحتوى ينزل تحته
useEffect(() => {
  const root = document.documentElement;
  root.style.setProperty("--nb-banner", bannerVisible && bannerNotif ? "48px" : "0px");
  return () => root.style.setProperty("--nb-banner", "0px");
}, [bannerVisible, bannerNotif]);

useEffect(() => {
  loadBanner();

  const interval = setInterval(loadBanner, 20000);

  const handleVisibility = () => {
    if (document.visibilityState === "visible") loadBanner();
  };
  document.addEventListener("visibilitychange", handleVisibility);

  return () => {
    clearInterval(interval);
    document.removeEventListener("visibilitychange", handleVisibility);
  };
}, [loadBanner]);

useEffect(() => {
  if (!bannerNotif?.banner_end_at) {
    setTimeLeft(null);
    return;
  }

  const updateCountdown = () => {
    const diff = new Date(bannerNotif.banner_end_at as string).getTime() - Date.now();

    if (diff <= 0) {
      setBannerVisible(false);
      setTimeLeft(null);
      return;
    }

    setTimeLeft({
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
    });
  };

  updateCountdown();
  const interval = setInterval(updateCountdown, 1000);

  return () => clearInterval(interval);
}, [bannerNotif]);

const dismissBanner = () => {
  if (bannerNotif) {
    localStorage.setItem("dismissed_banner_id", String(bannerNotif.id));
    sessionStorage.setItem("closed_banner_id", String(bannerNotif.id));
  }
  setBannerVisible(false);
};

useEffect(() => {
  const loadUnreadCount = async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    const { count, error } = await supabase
      .from("notification_reads")
      .select("id", { count: "exact", head: true })
      .eq("student_id", user.studentId)
      .is("read_at", null);

    if (!error) {
      setUnreadCount(count || 0);
    }
  };

  loadUnreadCount();
}, [user]);

useEffect(() => {
const handleScroll = () => {
  const scrollY = window.scrollY;

  const totalHeight =
    document.documentElement.scrollHeight -
    document.documentElement.clientHeight;

  const progress = (scrollY / totalHeight) * 100;

  setScrollProgress(progress);

  // على الموبايل: شكل الكبسولة يفضل ثابت طول الوقت (مش مرتبط بالسكرول)
  // على التابلت والدسكتوب: يفضل زي ما هو من غير أي تغيير
  const isMobileView = window.innerWidth < 768;
  setIsScrolled(isMobileView);
  setAtTop(scrollY < 8);
};

  handleScroll();

  window.addEventListener("scroll", handleScroll);
  window.addEventListener("resize", handleScroll);

  return () => {
    window.removeEventListener("scroll", handleScroll);
    window.removeEventListener("resize", handleScroll);
  };
}, []);


  return (
    <>
    {/* النافبار مستخبي؟ شريط التقدّم يفضل باين فوق */}
    <div aria-hidden className={`fixed inset-x-0 top-0 z-50 h-[3px] transition-opacity duration-300 md:hidden ${navHidden && !drawerOpen && user ? "opacity-100" : "opacity-0"}`}>
      <span className="nb-prog block h-full" style={{ width: `${phoneProgress}%` }} />
    </div>
    <div className={`fixed top-0 left-0 right-0 z-50 w-full flex flex-col transition-transform duration-300 ease-out ${navHidden && !drawerOpen && user ? "max-md:-translate-y-full" : ""}`}>

      <AnimatePresence>
        {bannerVisible && bannerNotif && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full overflow-hidden bg-[#0B0E17] max-md:bg-[#6323e6] text-white"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 max-md:h-12 sm:h-16 md:h-16 flex items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-red-500 max-md:bg-[#EACD2C] flex-shrink-0" />
                <span className="truncate text-[13px] sm:text-[16px] font-extrabold">
                  {bannerNotif.title}
                </span>
              </div>

              {timeLeft && (
                <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                  {[
                    { value: timeLeft.seconds, label: "ث" },
                    { value: timeLeft.minutes, label: "د" },
                    { value: timeLeft.hours, label: "س" },
                    { value: timeLeft.days, label: "يوم", highlight: true },
                  ].map((unit, i) => (
                    <div key={i} className="flex items-center gap-1.5 sm:gap-2">
                      {i > 0 && <span className="text-white/30 font-bold text-sm">:</span>}
                      <div
                        className={`flex flex-col items-center rounded-lg px-2 py-1.5 sm:px-3 sm:py-2 min-w-[38px] sm:min-w-[50px] ${
                          unit.highlight ? "bg-red-500" : "bg-white/10"
                        }`}
                      >
                        <span className="text-[14px] sm:text-[18px] font-black leading-none tabular-nums text-white">
                          {String(unit.value).padStart(2, "0")}
                        </span>
                        <span className={`text-[8px] sm:text-[9px] leading-none mt-0.5 ${unit.highlight ? "text-white/85" : "text-white/60"}`}>
                          {unit.label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={dismissBanner}
                aria-label="قفل الإعلان"
                className="flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-white/15 hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

<div ref={menuBox} className="nb-holder relative max-md:px-3 max-md:pt-2">
<nav
  className={`
    ${brand ? "nav-brand" : "nav-app"}
    ${pageTitle ? "nav-inner" : ""}
    relative
    bg-white
    dark:bg-[#09090B]
    transition-all
    duration-300
    ease-out
    ${
      isScrolled
        ? `w-full mt-0 rounded-none border-b shadow-none ${atTop ? "border-transparent" : "max-md:border-transparent border-[#F0EDF4] dark:border-[#1C1C20]"}`
        : "w-full mt-0 rounded-none border-b border-transparent shadow-none"
    }
  `}
>

      <div
        className={`
          w-full max-w-7xl mx-auto transition-[padding] duration-300
          ${isScrolled ? "px-4 sm:px-5" : "px-5 sm:px-6 lg:px-8"}
        `}
      >
        <div
          className={`
            relative flex items-center justify-between
            transition-[height] duration-300
            ${isScrolled ? "h-[60px] md:h-20" : "h-[60px] md:h-24"}
          `}
        >
{pageTitle && (
  <>
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}
      aria-label="رجوع"
      className="nb-ib nb-back md:hidden absolute left-0 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center"
    >
      <PiCaretLeftBold size={22} />
    </button>
    <h1 className="nb-ptitle md:hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 max-w-[64%] whitespace-nowrap py-1 text-[19px] font-black leading-[1.6]">
      {kashida(pageTitle, 3)}
    </h1>
    <button
      type="button"
      onClick={() => (guest ? setMobileOpen((o) => !o) : setDrawerOpen(true))}
      aria-label="فتح القايمة"
      className="nb-ib nb-imenu md:hidden absolute right-0 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center"
    >
      {mobileOpen ? <PiXBold size={21} /> : <PiListBold size={22} />}
    </button>
  </>
)}
<div className="flex items-center gap-1.5 pr-0 sm:pr-3 md:gap-3">
  {/* القايمة (موبايل) — على اليمين من غير خلفية */}
  <button
    type="button"
    onClick={() => (guest ? setMobileOpen((o) => !o) : setDrawerOpen(true))}
    aria-label="فتح القايمة"
    aria-expanded={drawerOpen || mobileOpen}
    className="nb-ib nb-menu md:hidden flex items-center justify-center"
  >
    {/* ٣ شرط بيتحولوا لـ X لما القايمة تفتح، وبيضغطوا لما تدوس */}
    <motion.svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden whileTap={{ scale: 0.86 }}>
      <motion.path
        initial={false}
        animate={drawerOpen || mobileOpen ? { d: "M5.5 5.5 L18.5 18.5" } : { d: "M3.5 6 L20.5 6" }}
        transition={{ type: "spring", stiffness: 420, damping: 30 }}
      />
      <motion.path
        d="M8.5 12 L20.5 12"
        initial={false}
        animate={drawerOpen || mobileOpen ? { opacity: 0, x: 6 } : { opacity: 1, x: 0 }}
        transition={{ duration: 0.18 }}
      />
      <motion.path
        initial={false}
        animate={drawerOpen || mobileOpen ? { d: "M5.5 18.5 L18.5 5.5" } : { d: "M3.5 18 L20.5 18" }}
        transition={{ type: "spring", stiffness: 420, damping: 30 }}
      />
    </motion.svg>
  </button>

  {/* زرار الوضع (موبايل): جنب القايمة */}
  <button
    type="button"
    onClick={(e) => toggleTheme(e.currentTarget)}
    aria-label={isDark ? "التبديل للوضع الفاتح" : "التبديل للوضع الغامق"}
    className={`nb-ib nb-mode md:hidden relative ${user ? "" : "!hidden"} flex items-center justify-center overflow-hidden`}
  >
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={isDark ? "sun" : "moon"}
        initial={{ rotate: -120, scale: 0.3, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        exit={{ rotate: 120, scale: 0.3, opacity: 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 24 }}
        className="flex"
      >
        {isDark ? <PiSunDimBold size={24} /> : <PiMoonStarsBold size={23} />}
      </motion.span>
    </AnimatePresence>
  </button>

  {/* شعار المنصة في النص (موبايل): بنفسجي في الفاتح وأبيض في الداكن */}
  <button
    type="button"
    onClick={() => navigate("/")}
    aria-label="الرئيسية"
    className="nb-logo md:hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center active:scale-[.98] transition-transform"
  >
    <img src="/images/brand/alkemiaei-brand.svg?v=3" alt="منصة الكيميائي" className="h-[40px] w-auto dark:hidden" draggable={false} />
    <img src="/images/brand/alkemiaei-white.svg?v=2" alt="منصة الكيميائي" className="hidden h-[40px] w-auto dark:block" draggable={false} />
  </button>

<div className={`flex items-center transition-[gap] duration-300 ${isScrolled ? "gap-1" : "gap-2"}`}>
  <button
    type="button"
    onClick={() => navigate("/")}
    className="
    hidden
    md:flex
    items-center
    justify-center
    cursor-pointer
    transition-all
    duration-200
    hover:scale-105
    "
  >
    <img
      src={isDark ? "/images/logo-dark.png" : "/images/logo-light.png"}
      alt="د. زياد ربيع"
      className="
      h-11
      lg:h-14
      object-contain
      "
    />
  </button>

  <div className="hidden md:block">
    <ThemeSwitch isDark={isDark} toggleTheme={toggleTheme} size="lg" />
  </div>
</div>

  

</div>
          {/* Right Side */}
         <div className={`flex items-center gap-1.5 transition-[gap] duration-300 ${isScrolled ? "md:gap-3" : "md:gap-3"}`}>

  {/* موبايل: الإشعارات + البروفايل */}
  <div className="nb-actions flex items-center gap-1 md:hidden">
    {user && (
      <button
        type="button"
        onClick={() => navigate("/dashboard/announcements")}
        aria-label="الإشعارات"
        className="nb-ib relative flex items-center justify-center"
      >
        <PiBellBold size={23} />
        {unreadCount > 0 && <span className="nb-dot absolute top-[9px] right-[10px] h-2.5 w-2.5 rounded-full" />}
      </button>
    )}
    {user ? (
      <button type="button" onClick={() => navigate("/profile")} aria-label="ملفي الشخصي" className="nb-ib relative flex items-center justify-center">
        <PiUserBold size={23} />
      </button>
    ) : (
      <ModeSwitch className="ml-1" />
    )}
  </div>


  {user ? (
    <>
{/* Notification */}
      <button
        onClick={() => navigate("/dashboard/announcements")}
        aria-label="الإشعارات"
        className={`
          nb-icon
          max-md:hidden
          relative
          flex
          items-center
          justify-center
          rounded-full
          border
          border-gray-200
          dark:border-[#2A2A2A]
          bg-white
          dark:bg-[#111111]
          hover:border-[#6323E6]
          hover:text-[#7B4BF2]
          transition-all
          duration-300
          w-10 h-10 ${isScrolled ? "md:w-10 md:h-10" : "md:w-12 md:h-12"}
        `}
      >
        <Bell className="w-5 h-5" strokeWidth={2.1} fill="currentColor" fillOpacity={0.14} />

        {/* Badge */}
        {unreadCount > 0 && (
          <span
            className="
              absolute
              nb-dot
              top-[9px]
              right-[9px]

              w-2.5
              h-2.5

              rounded-full
              bg-red-500
            "
          />
        )}
      </button>

      <div className="hidden md:block">
        <UserMenu />
      </div>
    </>
  ) : (
    <>
      <GuestActions navigate={navigate} />
    </>
  )}

          </div>
        </div>
      </div>



<div
  className={`
    absolute inset-0 pointer-events-none overflow-hidden
    ${isScrolled ? "rounded-[22px]" : "rounded-none"}
  `}
>
  <span aria-hidden className={`nb-track absolute inset-x-0 bottom-0 h-[4px] transition-opacity duration-300 md:hidden ${phoneProgress > 0.5 ? "opacity-100" : "opacity-0"}`}>
    <span className="nb-prog block h-full rounded-l-full" style={{ width: `${phoneProgress}%` }} />
  </span>
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: scrollProgress > 0 ? 1 : 0 }}
    transition={{
      duration: 0.25,
      ease: [0.4, 0, 0.2, 1],
    }}
    className="
      absolute
      bottom-0
      left-0
      w-full
      h-[5px]
      bg-[#6323E6]/15
      max-md:hidden
    "
  >
    <motion.div
      className="h-full bg-[#6323e6] dark:bg-[#6323e6]"
      initial={{ width: "0%" }}
      animate={{ width: `${scrollProgress}%` }}
      transition={{
        duration: 0.1,
        ease: "linear",
      }}
    />
  </motion.div>
</div>

    </nav>

    <AnimatePresence>
      {guest && mobileOpen && (
        <motion.div
          dir="rtl"
          initial={{ clipPath: "inset(0 0 100% 0 round 24px)", opacity: 0.6 }}
          animate={{ clipPath: "inset(0 0 0% 0 round 24px)", opacity: 1 }}
          exit={{ clipPath: "inset(0 0 100% 0 round 24px)", opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 0.8, 0.24, 1] }}
          className="nb-guest absolute inset-x-3 top-10 z-0 space-y-2.5 rounded-[24px] px-4 pb-4 pt-[46px] md:hidden"
        >
          <button type="button" onClick={() => navigate("/register")} className="nb-g1 h-[52px] w-full rounded-[16px] text-[16px] font-black">{kashida("حساب جديد", 2)}</button>
          <button type="button" onClick={() => navigate("/login")} className="nb-g2 h-[52px] w-full rounded-[16px] text-[16px] font-black">{kashida("تسجيل الدخول", 2)}</button>
          <button type="button" onClick={() => { setMobileOpen(false); setParentOpen(true); }} className="nb-g2 flex h-[52px] w-full items-center justify-center gap-2 rounded-[16px] text-[16px] font-black"><PiUsersThreeFill size={21} /> ولي الأمر</button>
        </motion.div>
      )}
    </AnimatePresence>
    </div>
    </div>

    {guest && <ParentAccessModal open={parentOpen} onClose={() => setParentOpen(false)} />}
    {!guest && <StudentDrawer open={drawerOpen} onClose={closeDrawer} />}
    {brand && (
      <style>{`
        @media (max-width: 767px) {
          .nav-brand { background: #6323e6 !important; border-color: transparent !important; }
          html.dark .nav-brand { background: #1F0A50 !important; }
          .nav-brand .nb-icon { background: transparent !important; border-color: transparent !important; color: #FFFFFF !important; }
          .nav-brand .nb-bar { background: #FFFFFF !important; }
          .nav-brand .nb-avatar { --tw-ring-color: rgba(255,255,255,.4) !important; }
          .nav-brand .nb-icon:active { background: rgba(255,255,255,.12) !important; }
          .nav-brand .nb-dot { background: #EACD2C !important; box-shadow: 0 0 0 2px #6323e6; }
          html.dark .nav-brand .nb-dot { box-shadow: 0 0 0 2px #1F0A50; }
        }
      `}</style>
    )}
    </>
  );
}