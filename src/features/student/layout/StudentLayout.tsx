import { ReactNode, useLayoutEffect, useRef, useState } from "react";
import { StudentDashboardSidebar } from "@/features/student/layout/StudentDashboardSidebar";
import { Menu } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";

type Props = {
  children: ReactNode;
  /** على الموبايل: النافبار بلون المنصة ويتصل بهيدر الصفحة */
  brand?: boolean;
};

export default function StudentLayout({ children, brand = false }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  // الموبايل: هيدر الصفحة (page-band) لازم يطلع لحد فوق خالص ورا النافبار.
  // بنحسب المسافة الحقيقية اللي فوقه (بتختلف من صفحة للتانية) ونحطها في --band-top
  useLayoutEffect(() => {
    const fit = () => {
      const main = mainRef.current;
      const el = main?.querySelector<HTMLElement>(".page-band");
      if (!main || !el) return;
      const shift = -parseFloat(getComputedStyle(el).marginTop || "0") || 0;
      const natural = el.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop + (shift > 0 ? shift : 0);
      el.style.setProperty("--band-top", `${Math.round(natural)}px`);
    };
    fit();
    const t1 = setTimeout(fit, 120);
    const t2 = setTimeout(fit, 600);
    window.addEventListener("resize", fit);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("resize", fit);
    };
  });

  return (
    <div
      dir="rtl"
      className="
        st-root
        flex
        h-screen
        overflow-hidden
        bg-[#FCFCFD]
        dark:bg-[#09090B]
        max-md:bg-white
        max-md:dark:bg-black
        transition-colors
        duration-300
      "
    >
      {/* Navbar الموحّد لكل الموقع */}
      <Navbar brand={brand} />

      {sidebarOpen && (
        <div className="fixed inset-0 z-[110]">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />

          <div className="absolute right-0 top-0 bottom-0 w-[320px] animate-slide-in-right">
            <StudentDashboardSidebar
              mobileOpen
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <div className="hidden xl:block relative z-30 p-4 pt-[104px]">
        <StudentDashboardSidebar />
      </div>

      <main ref={mainRef} className="page-doodles flex-1 overflow-y-auto pt-[70px] md:pt-24 pb-[110px] lg:pb-0">
        {/* زرار فتح السايدبار — موبايل/تابلت بس */}
        <div className="hidden lg:block xl:hidden px-4 sm:px-6 pt-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="
              flex
              items-center
              gap-2
              px-4
              py-2.5
              rounded-xl
              text-[#5800a9]
              bg-[#F6EEFF]
              dark:bg-[#111111]
              border
              border-[#EAD8FF]
              dark:border-[#2A2A2A]
              hover:scale-[1.02]
              transition-all
              duration-300
              font-bold
              text-sm
            "
          >
            <Menu size={18} />
            القائمة
          </button>
        </div>

        <div className="p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}