/**
 * القايمة الجانبية على الموبايل (بتفتح من زرار ☰ اللي في النافبار).
 * للطالب: كارته، كل صفحات المنصة، نوتته، الإعدادات، الدعم، الخروج.
 * للزائر: دخول/حساب جديد، صفحات الموقع، الإعدادات، الدعم.
 * وتحت: حسابات المستر على السوشيال + الحقوق (الفوتر مش ظاهر على الموبايل).
 */
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  AlertCircle,
  MessageCircle,
  Trophy,
  FlaskConical,
  BookOpen,
  UserRound,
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
} from "lucide-react";
import { FaFacebookF, FaInstagram, FaYoutube, FaTiktok, FaWhatsapp } from "react-icons/fa";
import { useApp } from "@/context/AppContext";
import { useTheme } from "@/context/ThemeContext";

const SUPPORT_WA = "https://wa.me/201109414585";

const SOCIALS = [
  { label: "فيسبوك", href: "https://www.facebook.com/zeyad.rabi3?locale=ar_AR", icon: FaFacebookF, bg: "#1877F2" },
  { label: "إنستجرام", href: "https://www.instagram.com/zeyad_rabi33/", icon: FaInstagram, bg: "linear-gradient(45deg,#F58529,#DD2A7B 55%,#8134AF)" },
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
  (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

/** بيفتح نوتة الطالب اللي في الصفحة الرئيسية */
export const OPEN_NOTES_EVENT = "open-student-notes";

const GUEST_PAGES = [
  { label: "الرئيسية", icon: Home, to: "/", tint: "#5800a9" },
  { label: "الكورسات", icon: BookOpen, to: "/#courses", tint: "#7C3AED" },
  { label: "الأبطال", icon: Trophy, to: "/leaderboard", tint: "#CA8A04" },
];

const PAGES = [
  { label: "الإشعارات", icon: Bell, to: "/dashboard/announcements", tint: "#E11D48" },
  { label: "أخطائي", icon: AlertCircle, to: "/dashboard/mistakes", tint: "#EA580C" },
  { label: "المسابقة", icon: MessageCircle, to: "/dashboard/forum", tint: "#0891B2" },
  { label: "الأبطال", icon: Trophy, to: "/dashboard/leaderboard", tint: "#CA8A04" },
  { label: "المعمل", icon: FlaskConical, to: "/dashboard/chemistry-lab", tint: "#059669" },
];

export function StudentDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useApp();
  const isStudent = user?.role === "student";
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
    if (location.pathname === "/") {
      window.dispatchEvent(new Event(OPEN_NOTES_EVENT));
    } else {
      navigate("/");
      setTimeout(() => window.dispatchEvent(new Event(OPEN_NOTES_EVENT)), 600);
    }
  };

  const install = async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    await installEvt.userChoice.catch(() => null);
    installEvt = null;
    setCanInstall(false);
  };

  const pages = isStudent ? PAGES : GUEST_PAGES;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] md:hidden" dir="rtl">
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
            <div className="flex items-center justify-between px-4 pb-2 pt-[max(16px,env(safe-area-inset-top))]">
              <img src="/images/logo.png" alt="Zeyad Rabie" className="h-10 w-10 object-contain" />
              <button onClick={onClose} aria-label="قفل القايمة" className="sd-icon flex h-10 w-10 items-center justify-center rounded-full">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
              {/* كارت الطالب / الزائر */}
              {isStudent ? (
              <button onClick={() => go("/profile")} className="sd-hero mt-1 flex w-full items-center gap-3 rounded-[22px] p-3.5 text-right text-white">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="" className="h-[52px] w-[52px] shrink-0 rounded-2xl object-cover ring-2 ring-white/25" />
                ) : (
                  <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[20px] font-black">
                    {first.charAt(0) || "ط"}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16.5px] font-black">{user?.name || "حسابي"}</span>
                  <span className="block truncate text-[12.5px] font-bold text-white/70">
                    {[user?.gradeLabel, user?.code && `كود ${user.code}`].filter(Boolean).join(" · ") || "ملفي الشخصي"}
                  </span>
                </span>
                <ChevronLeft size={18} className="shrink-0 text-white/70" />
              </button>
              ) : (
                <div className="sd-hero mt-1 rounded-[22px] p-4 text-white">
                  <p className="text-[17px] font-black">أهلاً بيك في منصة مستر زياد ربيع</p>
                  <p className="mt-1 text-[12.5px] font-bold text-white/75">سجّل دخولك عشان توصل لكورساتك وواجباتك وامتحاناتك</p>
                  <div className="mt-3.5 grid grid-cols-2 gap-2">
                    <button onClick={() => go("/login")} className="flex h-11 items-center justify-center gap-1.5 rounded-[14px] bg-white text-[14px] font-black text-[#5800a9]">
                      <LogIn size={16} /> دخول
                    </button>
                    <button onClick={() => go("/register")} className="flex h-11 items-center justify-center gap-1.5 rounded-[14px] bg-white/15 text-[14px] font-black text-white">
                      <UserPlus size={16} /> حساب جديد
                    </button>
                  </div>
                </div>
              )}

              {/* الصفحات */}
              <p className="sd-muted mb-2 mt-5 px-1 text-[12px] font-bold">صفحات المنصة</p>
              <div className="grid grid-cols-3 gap-2">
                {isStudent && (
                  <button onClick={openNotes} className="sd-card flex flex-col items-center justify-center gap-1.5 rounded-[18px] px-1 py-3">
                    <span className="sd-ico flex h-10 w-10 items-center justify-center rounded-[14px]" style={{ ["--c" as string]: "#9333EA" }}>
                      <NotebookPen size={19} strokeWidth={2.2} />
                    </span>
                    <span className="text-[12px] font-black leading-tight">نوتتي</span>
                  </button>
                )}
                {pages.map((it) => {
                  const Icon = it.icon;
                  const on = location.pathname === it.to;
                  return (
                    <button
                      key={it.to}
                      onClick={() => go(it.to)}
                      aria-current={on ? "page" : undefined}
                      className="sd-card flex flex-col items-center justify-center gap-1.5 rounded-[18px] px-1 py-3"
                      style={on ? { boxShadow: "inset 0 0 0 2px #B348FE" } : undefined}
                    >
                      <span className="sd-ico flex h-10 w-10 items-center justify-center rounded-[14px]" style={{ ["--c" as string]: it.tint }}>
                        <Icon size={19} strokeWidth={2.2} />
                      </span>
                      <span className="text-[12px] font-black leading-tight">{it.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* إعدادات سريعة */}
              <p className="sd-muted mb-2 mt-5 px-1 text-[12px] font-bold">الإعدادات</p>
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
                          className={`h-8 rounded-full px-3.5 text-[12.5px] font-black transition-colors ${on ? "sd-seg-on" : "sd-muted"}`}
                        >
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isStudent && <button onClick={() => go("/profile")} className="sd-row flex w-full items-center justify-between gap-2 border-t p-3 text-[14px] font-black">
                  <span className="flex items-center gap-2.5">
                    <span className="sd-chip flex h-9 w-9 items-center justify-center rounded-xl"><UserRound size={17} /></span>
                    ملفي الشخصي
                  </span>
                  <ChevronLeft size={17} className="sd-muted" />
                </button>}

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
                  <span className="sd-muted block text-[12px] font-bold">عندك مشكلة؟ كلمنا على واتساب</span>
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
                  className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[18px] bg-[#DC2626]/10 text-[14px] font-black text-[#DC2626]"
                >
                  <LogOut size={17} />
                  تسجيل الخروج
                </button>
              )}

              {/* السوشيال + الحقوق (بدل الفوتر على الموبايل) */}
              <div className="mt-6 flex flex-col items-center gap-3">
                <p className="sd-muted text-[12px] font-bold">تابع مستر زياد ربيع</p>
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
                <p className="sd-muted text-[11px] font-bold" dir="ltr">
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
            html.dark .sd-panel { background: #0E0E11; color: #F5F3F7; }
            .sd-hero { background: #5800a9; position: relative; overflow: hidden; }
            .sd-hero::after { content: ""; position: absolute; inset: auto -30px -40px auto; width: 120px; height: 120px; border-radius: 999px; border: 18px solid rgba(255,255,255,.07); pointer-events: none; }
            html.dark .sd-hero { background: #4C0396; }
            .sd-card { background: #F7F5FA; }
            html.dark .sd-card { background: #17171B; }
            .sd-muted { color: #6B6B7B; }
            html.dark .sd-muted { color: #A1A1AA; }
            .sd-row { border-color: #EEEAF3; }
            html.dark .sd-row { border-color: #232326; }
            .sd-chip { background: rgba(88,0,169,.1); color: #5800a9; }
            html.dark .sd-chip { background: rgba(255,255,255,.08); color: #E9D5FF; }
            .sd-seg { background: rgba(0,0,0,.05); }
            html.dark .sd-seg { background: rgba(255,255,255,.06); }
            .sd-seg-on { background: #FFFFFF; color: #5800a9; box-shadow: 0 1px 2px rgba(0,0,0,.08); }
            html.dark .sd-seg-on { background: #2A2A30; color: #FFFFFF; }
            .sd-ico { color: var(--c); background: color-mix(in srgb, var(--c) 12%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 16%, transparent); }
            html.dark .sd-ico { color: color-mix(in srgb, var(--c) 55%, white); background: color-mix(in srgb, var(--c) 20%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 30%, transparent); }
            .sd-wa { background: #ECFDF3; box-shadow: inset 0 0 0 1px #D1FADF; }
            html.dark .sd-wa { background: rgba(37,211,102,.08); box-shadow: inset 0 0 0 1px rgba(37,211,102,.18); }
            .sd-icon { color: #475569; background: #F3F1F7; }
            html.dark .sd-icon { color: #E4E4E7; background: #1C1C21; }
            .sd-panel button:focus-visible, .sd-panel a:focus-visible { outline: 2px solid #B348FE; outline-offset: 2px; }
          `}</style>
        </div>
      )}
    </AnimatePresence>
  );
}
