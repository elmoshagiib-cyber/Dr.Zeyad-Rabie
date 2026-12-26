import { getUi, isInstalled } from "@/lib/ui";
import { PiWalletDuotone, PiExamDuotone, PiGaugeDuotone, PiGraduationCapDuotone, PiNotePencilDuotone } from "react-icons/pi";
import { useOnAir } from "@/features/live/LiveCard";
import { OnAir } from "@/features/live/bits";
import { unseen, useQuestions } from "@/features/notebook/askStore";
/**
 * القايمة الجانبية على الموبايل (بتفتح من زرار ☰ اللي في النافبار).
 * للطالب: كارته، كل صفحات المنصة، نوتته، الإعدادات، الدعم، الخروج.
 * للزائر: دخول/حساب جديد، صفحات الموقع، الإعدادات، الدعم.
 * وتحت: حسابات المستر على السوشيال + الحقوق (الفوتر مش ظاهر على الموبايل).
 */
import { openNotebook } from "@/features/notebook/open";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  AlertCircle,
  MessageCircle,
  Trophy,
  FlaskConical,
  BookOpen,
  Sun,
  Moon,
  LogOut,
  ChevronLeft,
  X,
  Headphones,
  Home,
  NotebookPen,
  Download,
  LogIn,
  UserPlus,
  CalendarCheck,
  FileText
} from "lucide-react";
import { FaFacebookF, FaInstagram, FaYoutube, FaTiktok, FaWhatsapp } from "react-icons/fa";
import { useApp } from "@/context/AppContext";
import { useWallet } from "@/features/wallet/store";
import { PiGraduationCapFill, PiBuildingsFill, PiGlobeHemisphereEastFill, PiHashBold, PiSealCheckFill, PiCaretLeftBold, PiHouseDuotone, PiBooksDuotone, PiTrophyDuotone, PiBellDuotone, PiWarningCircleDuotone, PiChatsCircleDuotone, PiFlaskDuotone, PiFolderOpenDuotone, PiBroadcastDuotone, PiCalendarCheckDuotone, PiNotebookDuotone, PiFilmSlateDuotone, PiChalkboardTeacherDuotone } from "react-icons/pi";
import { useTheme } from "@/context/ThemeContext";

const SUPPORT_WA = "https://wa.me/201109414585";

const SOCIALS = [
  { label: "فيسبوك", href: "https://www.facebook.com/zeyad.rabi3?locale=ar_AR", icon: FaFacebookF, bg: "#1877F2" },
  { label: "إنستجرام", href: "https://www.instagram.com/zeyad_rabi33/", icon: FaInstagram, bg: "linear-gradient(45deg,#F58529,#DD2A7B 55%,#5934AF)" },
  { label: "يوتيوب", href: "https://www.youtube.com/@zeyadrabie10", icon: FaYoutube, bg: "#FF0033" },
  { label: "تيك توك", href: "https://www.tiktok.com/@zeyadrabie172?lang=en", icon: FaTiktok, bg: "#111111" },
];

/* زرار "ثبّت التطبيق": المتصفح بيبعت الحدث ده مرة واحدة، فبنحفظه من أول ما الموقع يفتح */
type InstallEvt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let installEvt: InstallEvt | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    installEvt = e as InstallEvt;
  });
  window.addEventListener("appinstalled", () => {
    installEvt = null;
  });
}
const isStandalone = () =>
  typeof window !== "undefined" &&
  (isInstalled() || window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

/** بيفتح نوتة الطالب اللي في الصفحة الرئيسية */

const GUEST_PAGES = [
  { label: "الرئيسية", icon: PiHouseDuotone, to: "/", tint: "#6323e6" },
  { label: "الكورسات", icon: PiBooksDuotone, to: "/#courses", tint: "#7C3AED" },
  { label: "الأبطال", icon: PiTrophyDuotone, to: "/dashboard/leaderboard", tint: "#CA8A04" },
];

const PAGES = [
  { label: "البث المباشر", icon: PiBroadcastDuotone, to: "/dashboard/live", tint: "#E0312A" },
  { label: "الإشعارات", icon: PiBellDuotone, to: "/dashboard/announcements", tint: "#E11D48" },
  { label: "أخطائي", icon: PiWarningCircleDuotone, to: "/dashboard/mistakes", tint: "#EA580C" },
  { label: "البطولة", icon: PiChatsCircleDuotone, to: "/dashboard/forum", tint: "#0891B2" },
  { label: "الأبطال", icon: PiTrophyDuotone, to: "/dashboard/leaderboard", tint: "#CA8A04" },
  { label: "الملفات", icon: PiFolderOpenDuotone, to: "/dashboard/files", tint: "#6323E6" },
  { label: "المعمل", icon: PiFlaskDuotone, to: "/dashboard/chemistry-lab", tint: "#059669" },
];

export function StudentDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useApp();
  const wallet = useWallet();
  const isStudent = user?.role === "student";
  const fresh = unseen(useQuestions()), air = useOnAir();
  const [canInstall, setCanInstall] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const first = (user?.name || "").trim().split(/\s+/)[0];

  // اقفل لما الصفحة تتغير
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // قفل سكرول الصفحة + Esc
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) setCanInstall(!!installEvt && !isStandalone());
  }, [open]);

  const go = (to: string) => {
    onClose();
    if (to === "/#courses") {
      const scroll = () => document.getElementById("courses")?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (location.pathname === "/") scroll();
      else {
        navigate("/#courses");
        setTimeout(scroll, 450);
      }
      return;
    }
    navigate(to);
  };

  const openNotes = () => {
    onClose();
    openNotebook();
  };

  const install = async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    await installEvt.userChoice.catch(() => null);
    installEvt = null;
    setCanInstall(false);
  };

  // طالب السنتر: "حضوري" أول حاجة
  const base = isStudent
    ? user?.studyType === "center"
      ? [
          { label: "حضوري", icon: PiCalendarCheckDuotone, to: "/dashboard/attendance", tint: "#16A34A" },
          { label: "الكورسات", icon: PiBooksDuotone, to: user?.grade ? `/grade/${user.grade}` : "/#courses", tint: "#7C3AED" },
          ...PAGES,
        ]
      : PAGES
    : GUEST_PAGES;
  // في الموقع مفيش شريط تحت، فالصفحات الأساسية بتبقى أول القايمة
  const pages = isStudent && getUi() === "web"
    ? [
        { label: "لوحتي", icon: PiGaugeDuotone, to: "/dashboard/home", tint: "#6323E6" },
        { label: "كورساتي", icon: PiGraduationCapDuotone, to: "/dashboard/courses", tint: "#6323E6" },
        { label: "الواجبات", icon: PiNotePencilDuotone, to: "/dashboard/homework", tint: "#6323E6" },
        { label: "الامتحانات", icon: PiExamDuotone, to: "/dashboard/exams", tint: "#6323E6" },
        ...base,
      ]
    : base;

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[200] web:md:hidden" dir="rtl">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={onClose}
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="القايمة"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 40 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0, right: 0.5 }}
            onDragEnd={(_, info) => {
              if (info.offset.x > 90 || info.velocity.x > 500) onClose();
            }}
            className="sd-panel absolute inset-y-0 right-0 flex w-[86vw] max-w-[350px] flex-col overflow-hidden rounded-l-[28px]"
          >
            {/* راس القايمة */}
            <div className="relative z-10 flex items-center justify-between px-4 pb-2 pt-[max(16px,env(safe-area-inset-top))]">
              {isStudent ? (
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="sd-hd-ava shrink-0 rounded-full p-[2px]">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt="" className="sd-hd-img block h-11 w-11 rounded-full object-cover" />
                    ) : (
                      <span className="sd-hd-img sd-hd-fb flex h-11 w-11 items-center justify-center rounded-full text-[17px] font-black">{first.charAt(0) || "ط"}</span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="sd-hd-name block truncate text-[15.5px] font-black leading-[1.45]">أهلاً، {first || "يا بطل"}</span>
                    <span className="sd-hd-sub flex items-center gap-1 truncate text-[13.5px] font-bold">
                      {user?.studyType === "center" ? <PiBuildingsFill size={12} className="sd-hd-i" /> : <PiGlobeHemisphereEastFill size={12} className="sd-hd-i" />}
                      {[user?.grade ? String(user.gradeLabel || user.grade).replace("الصف ", "") : "", user?.studyType === "center" ? "سنتر" : "أونلاين"].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </div>
              ) : (
                <>
                  <img src="/images/brand/alkemiaei-brand.svg?v=3" alt="منصة الكيميائي" className="h-9 w-auto dark:hidden" draggable={false} />
                  <img src="/images/brand/alkemiaei-white.svg?v=2" alt="" aria-hidden className="hidden h-9 w-auto dark:block" draggable={false} />
                </>
              )}
              <button onClick={onClose} aria-label="قفل القايمة" className="sd-icon flex h-10 w-10 items-center justify-center rounded-full">
                <X size={20} />
              </button>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
              {/* كارت الطالب / الزائر */}
              {isStudent ? null : (
                <div className="sd-hero mt-1 rounded-[22px] p-4 text-white">
                  <p className="text-[17px] font-black">أهلاً بيك في منصة مستر زياد ربيع</p>
                  <p className="mt-1 text-[14px] font-bold text-white/75">سجّل دخولك عشان توصل لكورساتك وواجباتك وامتحاناتك</p>
                  <div className="mt-3.5 grid grid-cols-2 gap-2">
                    <button onClick={() => go("/login")} className="flex h-11 items-center justify-center gap-1.5 rounded-[14px] bg-white text-[14px] font-black text-[#6323e6]">
                      <LogIn size={16} /> دخول
                    </button>
                    <button onClick={() => go("/register")} className="flex h-11 items-center justify-center gap-1.5 rounded-[14px] bg-white/15 text-[14px] font-black text-white">
                      <UserPlus size={16} /> حساب جديد
                    </button>
                  </div>
                </div>
              )}

              {/* الصفحات */}
              <p className={`sd-sec mb-2 px-1 text-[13.5px] font-bold ${isStudent ? "mt-2" : "mt-5"}`}>صفحات المنصة</p>
              <div className="sd-list overflow-hidden rounded-[20px]">
                {[
                  ...(isStudent && wallet ? [{ label: "محفظتي", icon: PiWalletDuotone, to: "/dashboard/wallet", tint: "#6323E6" }] : []),
                  ...(isStudent ? [{ label: "نوتتي", icon: PiNotebookDuotone, to: "#notes", tint: "#6323E6" }, { label: "نوت الحصص", icon: PiFilmSlateDuotone, to: "/dashboard/notes", tint: "#2563EB" }, { label: "أسئلتي للمستر", icon: PiChalkboardTeacherDuotone, to: "/dashboard/questions", tint: "#C026D3" }] : []),
                  ...pages,
                ].map((it, idx) => {
                  const Icon = it.icon;
                  const on = location.pathname === it.to;
                  return (
                    <button
                      key={it.to}
                      onClick={() => (it.to === "#notes" ? openNotes() : go(it.to))}
                      aria-current={on ? "page" : undefined}
                      className={`sd-li relative flex h-[54px] w-full items-center gap-3 px-3 text-right ${on ? "sd-li--on" : ""} ${idx ? "sd-li-sep" : ""}`}
                      style={{ ["--c" as string]: it.tint }}
                    >
                      <span className="sd-li-ico flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[12px]">
                        <Icon size={21} />
                      </span>
                      <span className="sd-li-lbl flex-1 text-[14.5px] font-black">{it.label}</span>
                      {it.to === "/dashboard/questions" && fresh > 0 && <bdi className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#E5484D] px-1.5 text-[13px] font-black text-white">{fresh}</bdi>}
                      {it.to === "/dashboard/live" && air && <OnAir />}
                      {on ? <span className="sd-li-dot h-2 w-2 rounded-full" /> : <PiCaretLeftBold size={14} className="sd-muted shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* إعدادات سريعة */}
              <p className="sd-sec mb-2 mt-5 px-1 text-[13.5px] font-bold">الإعدادات</p>
              <div className="sd-card overflow-hidden rounded-[20px]">
                <div className="flex items-center justify-between gap-2 p-3">
                  <span className="flex items-center gap-2.5 text-[14px] font-black">
                    <span className="sd-chip flex h-9 w-9 items-center justify-center rounded-xl">{isDark ? <Moon size={17} /> : <Sun size={17} />}</span>
                    شكل المنصة
                  </span>
                  <div role="radiogroup" aria-label="شكل المنصة" className="sd-seg flex rounded-full p-1">
                    {[
                      { dark: false, label: "فاتح" },
                      { dark: true, label: "غامق" },
                    ].map((o) => {
                      const on = isDark === o.dark;
                      return (
                        <button
                          key={o.label}
                          role="radio"
                          aria-checked={on}
                          onClick={(e) => !on && toggleTheme(e.currentTarget)}
                          className={`h-8 rounded-full px-3.5 text-[14px] font-black transition-colors ${on ? "sd-seg-on" : "sd-muted"}`}
                        >
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {canInstall && (
                  <button onClick={install} className="sd-row flex w-full items-center justify-between gap-2 border-t p-3 text-[14px] font-black">
                    <span className="flex items-center gap-2.5">
                      <span className="sd-chip flex h-9 w-9 items-center justify-center rounded-xl"><Download size={17} /></span>
                      ثبّت المنصة كتطبيق
                    </span>
                    <ChevronLeft size={17} className="sd-muted" />
                  </button>
                )}
              </div>

              {/* الدعم الفني */}
              <a
                href={SUPPORT_WA}
                target="_blank"
                rel="noopener noreferrer"
                className="sd-wa mt-3 flex items-center gap-3 rounded-[20px] p-3"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#25D366] text-white">
                  <FaWhatsapp size={22} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-black">الدعم الفني</span>
                  <span className="sd-muted block text-[13.5px] font-bold">عندك مشكلة؟ كلمنا على واتساب</span>
                </span>
                <Headphones size={18} className="shrink-0 text-[#16A34A]" />
              </a>

              {isStudent && (
                <button
                  onClick={async () => {
                    onClose();
                    await logout();
                    navigate("/", { replace: true });
                  }}
                  className="sd-out mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[18px] text-[14px] font-black"
                >
                  <LogOut size={17} />
                  تسجيل الخروج
                </button>
              )}

              {/* السوشيال + الحقوق (بدل الفوتر على الموبايل) */}
              <div className="mt-6 flex flex-col items-center gap-3">
                <p className="sd-sec text-[13.5px] font-bold">تابع مستر زياد ربيع</p>
                <div className="flex items-center gap-2.5">
                  {SOCIALS.map((sItem) => {
                    const Icon = sItem.icon;
                    return (
                      <a
                        key={sItem.label}
                        href={sItem.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={sItem.label}
                        className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform active:scale-90"
                        style={{ background: sItem.bg }}
                      >
                        <Icon size={18} />
                      </a>
                    );
                  })}
                </div>
                <p className="sd-sec text-[13px] font-bold" dir="ltr">
                  © 2026 Zeyad Rabie ·{" "}
                  <a href="https://wa.me/201064858547" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
                    Code Reapers
                  </a>
                </p>
              </div>
            </div>
          </motion.aside>

          <style>{`
            .sd-panel { background: #FFFFFF; color: #0F172A; box-shadow: -20px 0 50px -20px rgba(30,0,60,.35); }
            .sd-sec { color: #74747C; } html.dark .sd-sec { color: #8E8E98; }
            .sd-hd-sub { color: #74747C; } html.dark .sd-hd-sub { color: #8E8E98; }
            html.dark .sd-panel { background: #0E0E11; color: #F5F3F7; }
            .sd-hero { background: #6323e6; position: relative; overflow: hidden; }
            .sd-hero::after { content: ""; position: absolute; inset: auto -30px -40px auto; width: 120px; height: 120px; border-radius: 999px; border: 18px solid rgba(255,255,255,.07); pointer-events: none; }
            html.dark .sd-hero { background: #310990; }
            .sd-list { background: #F6F6F7; } html.dark .sd-list { background: #141417; }
            .sd-li { -webkit-tap-highlight-color: transparent; transition: background .15s; }
            .sd-li:active { background: rgba(99,35,230,.06); } html.dark .sd-li:active { background: rgba(255,255,255,.04); }
            .sd-li-sep::before { content: ""; position: absolute; top: 0; left: 12px; right: 60px; height: 1px; background: #EAEAEC; }
            html.dark .sd-li-sep::before { background: #222227; }
            .sd-li-ico { color: #6323e6; background: #FFFFFF; }
            html.dark .sd-li-ico { color: #EACD2C; background: #1F1F24; }
            .sd-li-lbl { color: #14101F; } html.dark .sd-li-lbl { color: #EDEDF1; }
            .sd-li--on { background: rgba(99,35,230,.06); } html.dark .sd-li--on { background: rgba(234,205,44,.06); }
            .sd-li--on .sd-li-lbl { color: #6323e6; } html.dark .sd-li--on .sd-li-lbl { color: #EACD2C; }
            .sd-li-dot { background: #6323e6; } html.dark .sd-li-dot { background: #EACD2C; }
            .sd-hd-ava { background: #6323e6; } html.dark .sd-hd-ava { background: #EACD2C; }
            .sd-hd-img { box-shadow: 0 0 0 2px #FFFFFF; } html.dark .sd-hd-img { box-shadow: 0 0 0 2px #0E0E11; }
            .sd-hd-fb { background: #F2F2F3; color: #6323e6; } html.dark .sd-hd-fb { background: #1F1A2A; color: #EACD2C; }
            .sd-hd-name { color: #14101F; } html.dark .sd-hd-name { color: #F5F5F7; }
            .sd-hd-i { color: #6323e6; } html.dark .sd-hd-i { color: #EACD2C; }
            .sd-card { background: #F6F6F7; }
            html.dark .sd-card { background: #17171B; }
            .sd-muted { color: #6B6B7B; }
            html.dark .sd-muted { color: #A1A1AA; }
            .sd-row { border-color: #EAEAEC; }
            html.dark .sd-row { border-color: #232326; }
            .sd-chip { background: #FFFFFF; color: #6323e6; }
            html.dark .sd-chip { background: #1F1F24; color: #EACD2C; }
            .sd-seg { background: rgba(0,0,0,.05); }
            html.dark .sd-seg { background: rgba(255,255,255,.06); }
            .sd-seg-on { background: #FFFFFF; color: #6323e6; box-shadow: 0 1px 2px rgba(0,0,0,.08); }
            html.dark .sd-seg-on { background: #2A2A30; color: #FFFFFF; }
            .sd-ico { color: var(--c); background: color-mix(in srgb, var(--c) 12%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 16%, transparent); }
            html.dark .sd-ico { color: color-mix(in srgb, var(--c) 55%, white); background: color-mix(in srgb, var(--c) 20%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 30%, transparent); }
            .sd-wa { background: #ECFDF3; box-shadow: inset 0 0 0 1px #D1FADF; }
            .sd-out { background: rgba(220,38,38,.1); color: #DC2626; }
            html.dark .sd-out { background: rgba(220,38,38,.12); color: #F87171; }
            html.dark .sd-wa { background: rgba(37,211,102,.08); box-shadow: inset 0 0 0 1px rgba(37,211,102,.18); }
            .sd-icon { color: #6323e6; background: #F6F6F7; }
            html.dark .sd-icon { color: #E4E4E7; background: #1C1C21; }
            .sd-panel button:focus-visible, .sd-panel a:focus-visible { outline: 2px solid #6323E6; outline-offset: 2px; }
          `}</style>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

