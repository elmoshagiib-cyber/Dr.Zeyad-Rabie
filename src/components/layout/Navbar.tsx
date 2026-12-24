import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { kashida } from "@/components/ui/KTitle";
import { PiBellBold, PiCaretLeftBold } from "react-icons/pi";

import { motion, AnimatePresence } from "framer-motion";

import { X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { ModeIcon } from "@/components/ui/ModeIcon";
import { ModeSwitch } from "@/components/ui/ModeSwitch";
import { LiquidEdge } from "@/components/ui/Liquid";
import { WebNav } from "@/components/layout/WebNav";
import { useBarColor } from "@/lib/systemBars";
import { GuestMenu, MenuGlyph } from "@/components/layout/navbar/GuestMenu";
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

export function Navbar(_: { brand?: boolean } = {}) {


  const [mobileOpen, setMobileOpen] = useState(false);
  const [parentOpen, setParentOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const navigate = useNavigate();
  const { pathname } = useLocation();
  // الموبايل: الصفحات الداخلية بيظهر فيها رجوع + اسم الصفحة بس
  const pageTitle = mobilePageTitle(pathname);
  const { user, loading: authLoading } = useApp();
  const guest = !user && !authLoading;
// الموبايل: النافبار بيستخبى وانت نازل، ويرجع أول ما تطلع لفوق
const [navHidden, setNavHidden] = useState(false);
const [phoneProgress, setPhoneProgress] = useState(0);
// اسم الجزء اللي الزائر واقف عنده (من data-nav في الصفحة) — بيظهر في الكبسولة الصغيرة
const [spot, setSpot] = useState("");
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
    if (page) {
      let name = "";
      document.querySelectorAll<HTMLElement>("[data-nav]:not(.route-enter)").forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight * 0.45) name = el.dataset.nav || ""; });
      setSpot(name);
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



  // الزائر وهو نازل: النافبار بيتلم لكبسولة صغيرة بتتملي مع القراءة، وأول ما يطلع لفوق ترجع كاملة
  const mini = guest && navHidden && !mobileOpen;
  useBarColor();
  const tube = spot || pageTitle || "منصة الكيميائي";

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
            className="w-full overflow-hidden bg-[#0B0E17] max-md:bg-[#4814B0] text-white"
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

<WebNav unread={unreadCount} />

<div ref={menuBox} data-guest={guest || undefined} data-mini={mini || undefined} data-open={(guest && mobileOpen) || undefined} className="nb-holder relative md:hidden">
  <nav aria-label="النافبار" className="nav-app relative">
    <div className="nb-row relative flex h-[62px] items-center justify-between px-3">
      <div className="flex items-center">
        <button type="button" onClick={() => (guest ? setMobileOpen((o) => !o) : setDrawerOpen(true))} aria-label="فتح القايمة" aria-expanded={drawerOpen || mobileOpen} className="nb-round">
          <MenuGlyph open={guest ? mobileOpen : drawerOpen || mobileOpen} />
        </button>
        {(user || pageTitle) && <ModeIcon />}
      </div>

      {/* في النص: اللوجو في الرئيسية، واسم الصفحة في الباقي */}
      {pageTitle ? (
        <h1 className="nb-ptitle absolute left-1/2 max-w-[64%] -translate-x-1/2 whitespace-nowrap py-1 text-[19px] font-black leading-[1.6]">{kashida(pageTitle, 3)}</h1>
      ) : (
        <button type="button" onClick={() => navigate("/")} aria-label="الرئيسية" className="absolute left-1/2 -translate-x-1/2 transition-transform active:scale-[.97]">
          <img src="/images/brand/alkemiaei-white.svg?v=2" alt="منصة الكيميائي" className="h-[clamp(33px,10.8vw,42px)] w-auto max-w-none" draggable={false} />
        </button>
      )}

      {pageTitle ? (
        <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} aria-label="رجوع" className="nb-round"><PiCaretLeftBold size={22} /></button>
      ) : user ? (
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={() => navigate("/dashboard/announcements")} aria-label="الإشعارات" className="nb-round relative">
            <PiBellBold size={24} />
            {unreadCount > 0 && <span className="absolute right-[9px] top-[9px] h-2.5 w-2.5 rounded-full bg-[#EACD2C]" />}
          </button>
          <button type="button" onClick={() => navigate("/profile")} aria-label="ملفي الشخصي" className="nb-round">
            <span className="flex h-[34px] w-[34px] items-center justify-center overflow-hidden rounded-full bg-[#EACD2C] text-[16px] font-black leading-none text-[#17112B]">
              {user.avatar_url ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" /> : (user.name || "ط").trim().charAt(0)}
            </span>
          </button>
        </div>
      ) : (
        <ModeSwitch />
      )}
    </div>
    <LiquidEdge />

    {guest && (
  <button type="button" onClick={() => setNavHidden(false)} tabIndex={mini ? 0 : -1} aria-hidden={!mini} aria-label={`${tube}، افتح النافبار`} className="nb-tube absolute inset-0 overflow-hidden md:hidden">
    <span className="nb-tt nb-tt--a"><AnimatePresence initial={false} mode="popLayout"><motion.b key={tube} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.3 }}>{tube}</motion.b></AnimatePresence></span>
    {/* السائل، ونفس الكلام فوقه بلون تاني */}
    <span aria-hidden className="nb-liq" style={{ clipPath: `inset(0 0 0 ${100 - Math.max(phoneProgress, 7)}%)` }}>
      <span className="nb-tt nb-tt--b"><AnimatePresence initial={false} mode="popLayout"><motion.b key={tube} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.3 }}>{tube}</motion.b></AnimatePresence></span>
    </span>
    <svg aria-hidden viewBox="0 0 10 96" preserveAspectRatio="none" className="nb-head" style={{ right: `calc(${Math.max(phoneProgress, 7)}% - 1px)` }}><path d="M10 -24Q0 -12 10 0T10 24Q0 36 10 48T10 72Q0 84 10 96T10 120" /></svg>
  </button>
    )}
  </nav>

    {guest && <GuestMenu open={mobileOpen} onClose={() => setMobileOpen(false)} onParent={() => setParentOpen(true)} className="inset-x-0 top-[36px]" />}
    </div>
    </div>

    {guest && <ParentAccessModal open={parentOpen} onClose={() => setParentOpen(false)} />}
    {!guest && <StudentDrawer open={drawerOpen} onClose={closeDrawer} />}
    </>
  );
}