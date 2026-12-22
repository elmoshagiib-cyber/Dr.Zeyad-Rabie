import { useParams } from "react-router-dom";
import { LayoutGrid } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import GradeCoursesContent from "@/features/home/pages/GradeCoursesContent";

export default function GradeCoursesPage() {
  const { grade } = useParams();

  return (
    <div className="page-doodles min-h-screen bg-white dark:bg-[#09090B] max-md:dark:bg-black" dir="rtl">
      <Navbar />

      <div className="pt-0 md:pt-28">
        {/* Hero */}
        <div className="gc-band relative overflow-hidden">
          {/* موبايل: هيدر بنفس ستايل باقي الصفحات */}
          <div className="gc-head mx-4 flex items-center justify-between gap-4 md:hidden">
            <div className="min-w-0">
              
              <h1 className="pgh-title"><span className="max-md:hidden">الكورسات</span><span className="pb-k md:hidden">الكورســـات</span></h1>
              <p className="pgh-sub truncate">{grade ? `كل كورسات ${decodeURIComponent(grade)}` : "كل الكورسات المتاحة"}</p>
            </div>
            <span className="pgh-tile" aria-hidden><LayoutGrid size={24} /></span>
          </div>

          <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-3 pb-7 sm:py-20 lg:py-28 text-center relative z-10 max-md:hidden">
            <img
              src="/typography/courses-title.png"
              alt="الكورسات المتاحة"
              draggable={false}
              className="
                mx-auto
                w-[280px]
                sm:w-[420px]
                md:w-[560px]
                lg:w-[700px]
                xl:w-[820px]
                h-auto
                select-none
                pointer-events-none
              "
            />
          </div>
        </div>

        <GradeCoursesContent grade={grade!} />
      </div>

      <Footer />
      <style>{`
        .gc-band { padding-top: 96px; }
        @media (min-width: 768px) { .gc-band { padding-top: 0; } }
        @media (max-width: 767px) {
          .gc-band { padding-top: 78px; background: transparent; overflow: visible; }
          .gc-head { display: none !important; }
          .gc-band::after { display: none !important; }
          .gc-head { padding-bottom: 18px; margin-bottom: 18px; border-bottom: 1px solid #EAEAEC; }
          html.dark .gc-head { border-bottom-color: #1F1F24; }
        }
      `}</style>
    </div>
  );
}