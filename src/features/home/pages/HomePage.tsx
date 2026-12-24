import { lazy, Suspense, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FaWhatsapp } from "react-icons/fa";
import { useIsPhone } from "@/features/auth/components/AuthKit";
import toast from "react-hot-toast";

import InstallToast from "@/components/ui/InstallToast";
import { ParentAccessModal } from "@/components/layout/navbar/ParentAccessModal";
import { openNotebook } from "@/features/notebook/open";
import { useCached } from "@/lib/cached";

import { NotebookPen, X as CloseIcon } from "lucide-react";

// كل رئيسية (زائر/طالب، موبايل/كمبيوتر) بتتحمّل لوحدها، واللي هتظهر بنبدأ نحمّلها فورًا
const parts = {
  WebHome: () => import("@/features/web/WebHome"), WebStudent: () => import("@/features/web/WebStudent"),
  HomeFeed: () => import("@/features/home/components/HomeFeed"), GuestHome: () => import("@/features/home/components/GuestHome"),
};
const WebHome = lazy(parts.WebHome), WebStudent = lazy(parts.WebStudent), HomeFeed = lazy(parts.HomeFeed), GuestHome = lazy(parts.GuestHome);
try {
  const w = window.innerWidth;
  (localStorage.getItem("user") ? (w >= 1024 ? parts.WebStudent : parts.HomeFeed) : w < 768 ? parts.GuestHome : parts.WebHome)().catch(() => {});
} catch { /* هيتحمّل وقتها */ }
const NONE: any[] = [];

export function HomePage() {
    
  
const { user, loading: authLoading } = useApp();
  // الموبايل من غير حساب ليه رئيسية لوحده
  const guestPhone = useIsPhone() && !user;
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  // كورسات الزائر (الطالب ليه طلب لوحده جوه صفحته)
  const courses = useCached<any[]>(!user && !authLoading ? "guest-courses" : null, async () => {
    const { data, error } = await supabase.from("courses").select("*").eq("is_published", true).eq("is_hidden", false).eq("is_featured", true).order("created_at", { ascending: false });
    return error ? undefined : data || [];
  }) ?? NONE;
const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
const [showParentModal, setShowParentModal] = useState(false);
const [showIOSInstallModal, setShowIOSInstallModal] = useState(false);

useEffect(() => {
const handler = (e: any) => {
  

  e.preventDefault();

  setDeferredPrompt(e);
};

  window.addEventListener("beforeinstallprompt", handler);

  return () => {
    window.removeEventListener("beforeinstallprompt", handler);
  };
}, []);

const isIOS = () => {
  const ua = window.navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
};

const isInStandaloneMode = () =>
  "standalone" in window.navigator && (window.navigator as any).standalone;

const installApp = async () => {
  if (!deferredPrompt && !isIOS()) {
    toast(window.innerWidth < 768 ? "من قايمة المتصفح (التلات نقط) اختار «إضافة إلى الشاشة الرئيسية»." : "جاري تجهيز خاصية التثبيت، حاول تاني بعد لحظة.");
    return;
  }

  if (isIOS()) {
    if (isInStandaloneMode()) {
      toast("التطبيق مثبت بالفعل على جهازك.");
      return;
    }
    setShowIOSInstallModal(true);
    return;
  }

  toast.custom(<InstallToast type="loading" />, {
    id: "install",
    duration: Infinity,
  });

  deferredPrompt.prompt();

  const { outcome } = await deferredPrompt.userChoice;

  if (outcome === "accepted") {
    toast.custom(<InstallToast type="success" />, {
      id: "install",
      duration: 4000,
    });
  } else {
    toast.dismiss("install");
  }

  setDeferredPrompt(null);
};


const FEATURES = [
  {
    image: "/images/features/feature-1.png",
    number: "01",
    title: "شرح تفصيلي مبسط",
    description:
      "فيديوهات لكل درس بأسلوب سهل تقدر تراجعه في أي وقت.",
  },
  {
    image: "/images/features/feature-2.png",
    number: "02",
    title: "معمل الكيميائي الافتراضي",
    description:
      "تجرّب بنفسك وتشوف التفاعل بين العناصر لحظة بلحظة.",
  },
  {
    image: "/images/features/feature-3.png",
    number: "03",
    title: "نتائج امتحانات فورية",
    description:
      "اختبر نفسك بعد كل درس وشوف نتيجتك على طول.",
  },
  {
    image: "/images/features/feature-4.png",
    number: "04",
    title: "راجع أخطائك بسهولة",
    description:
      "كل أسئلتك الغلط بتتجمع في مكان واحد عشان تراجعها.",
  },
  {
    image: "/images/features/feature-5.png",
    number: "05",
    title: "أبطال المنصة والمسابقات",
    description:
      "نافس زمايلك أسبوعيًا وادخل تصنيف الأبطال.",
  },
  {
    image: "/images/features/feature-6.png",
    number: "06",
    title: "دعم فني وتعليمي مستمر",
    description:
      "فريق الدعم موجود يرد عليك في أي وقت.",
  },
];



return (
    <div
  className={`min-h-screen bg-white dark:bg-black ${user ? "page-doodles" : ""}`}
  dir="rtl"
>
     <Navbar />

      <Suspense fallback={<div className="min-h-screen" />}>
      {guestPhone && !authLoading && (
        <GuestHome courses={courses} features={FEATURES} onParent={() => setShowParentModal(true)} onInstall={installApp} />
      )}

      {!guestPhone && !authLoading && (
        !user ? <WebHome courses={courses} features={FEATURES} onParent={() => setShowParentModal(true)} onInstall={installApp} />
        : wide ? <WebStudent />
        : <section id="courses" className="scroll-mt-24 px-4 pb-20 pt-[88px] sm:px-6 md:pt-[110px]"><div className="mx-auto max-w-[1150px]"><HomeFeed /></div></section>
      )}
      {authLoading && <div className="min-h-screen" />}
      </Suspense>

{/* نوتة الطالب */}
{user && !wide && <button
  onClick={() => openNotebook()}
  className="
    fixed
    max-md:hidden
    bottom-[178px]
    lg:bottom-[112px]
    left-4
    sm:left-6
    z-[95]
    w-14
    h-14
    sm:w-16
    sm:h-16
    rounded-full
    bg-[#6323e6]
    dark:bg-[#6323e6]
    flex
    items-center
    justify-center
    hover:scale-110
    transition-all
    duration-300
  "
  aria-label="نوتة الطالب"
>
  <NotebookPen className="text-white w-6 h-6 sm:w-7 sm:h-7" />
</button>}


<div
  className="
    fixed
    max-md:hidden
    bottom-[104px]
    lg:bottom-6
    left-4
    sm:left-6
    z-[95]
    flex
    items-center
    gap-2
  "
>

  {/* WhatsApp - the only clickable part */}
  <a
    href="https://wa.me/201109414585"
    target="_blank"
    rel="noopener noreferrer"
    className="
      group
      w-14
      h-14
      sm:w-16
      sm:h-16
      rounded-full
      bg-[#25D366]
      flex
      items-center
      justify-center
      transition-all
      duration-300
      hover:scale-110
    "
  >
    <FaWhatsapp className="text-white text-[28px] sm:text-[34px]" />
  </a>

</div>

<Footer />

<ParentAccessModal open={showParentModal} onClose={() => setShowParentModal(false)} />

{showIOSInstallModal && (
  <div
    className="
      fixed inset-0 z-[10000]
      flex items-center justify-center
      bg-black/60 backdrop-blur-sm
      p-4
    "
    onClick={() => setShowIOSInstallModal(false)}
  >
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      onClick={(e) => e.stopPropagation()}
      dir="rtl"
      className="
        w-full
        max-w-[92%]
        sm:max-w-md
        rounded-[24px]
        bg-white
        dark:bg-[#111111]
        border
        border-gray-200
        dark:border-[#262626]
        shadow-[0_25px_70px_rgba(15,23,42,.25)]
        p-6
      "
    >
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-black text-[18px] text-slate-900 dark:text-white">
          تثبيت التطبيق على آيفون
        </h3>
        <button
          onClick={() => setShowIOSInstallModal(false)}
          className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-[#232323] hover:text-red-500 transition-all"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      <div className="flex flex-col gap-4">

        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6323E6] text-white text-sm font-bold flex items-center justify-center">
            1
          </span>
          <p className="text-sm sm:text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            افتح المنصة من متصفح <span className="font-bold text-slate-900 dark:text-white">Safari</span> (لازم يكون Safari مش أي متصفح تاني).
          </p>
        </div>

        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6323E6] text-white text-sm font-bold flex items-center justify-center">
            2
          </span>
          <p className="text-sm sm:text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            دوس على زرار <span className="font-bold text-slate-900 dark:text-white">المشاركة</span> (المربع وعليه سهم لفوق) في شريط الأدوات.
          </p>
        </div>

        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6323E6] text-white text-sm font-bold flex items-center justify-center">
            3
          </span>
          <p className="text-sm sm:text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            انزل في القائمة ودوس على <span className="font-bold text-slate-900 dark:text-white">"إضافة إلى الشاشة الرئيسية"</span> (Add to Home Screen).
          </p>
        </div>

        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#6323E6] text-white text-sm font-bold flex items-center justify-center">
            4
          </span>
          <p className="text-sm sm:text-[15px] leading-7 text-slate-600 dark:text-slate-300">
            دوس <span className="font-bold text-slate-900 dark:text-white">"إضافة"</span> وهتلاقي أيقونة المنصة على شاشتك الرئيسية زي أي تطبيق عادي.
          </p>
        </div>

      </div>

      <button
        onClick={() => setShowIOSInstallModal(false)}
        className="
          w-full
          mt-6
          py-3
          rounded-xl
          bg-[#6323E6]
          hover:bg-[#8453F5]
          text-white
          font-bold
          text-sm
          sm:text-base
          transition-all
          duration-300
        "
      >
        تمام، فهمت
      </button>

    </motion.div>
  </div>
)}
</div>
);
}