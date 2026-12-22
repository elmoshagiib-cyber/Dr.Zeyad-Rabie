import { useParams } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import GradeCoursesContent from "@/features/home/pages/GradeCoursesContent";

export default function GradeCoursesPage() {
  const { grade } = useParams();

  return (
    <div className="page-doodles min-h-screen bg-white dark:bg-[#09090B]" dir="rtl">
      <Navbar brand />

      <div className="pt-0 md:pt-28">
        {/* Hero */}
        <div className="gc-band relative overflow-hidden">
          <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-3 pb-7 sm:py-20 lg:py-28 text-center relative z-10">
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
          .gc-band { padding-top: 84px; background: #5800a9; border-radius: 0 0 34px 34px; margin-bottom: 4px; }
          html.dark .gc-band { background: #2A0A50; }
          .gc-band::before { content: ""; position: absolute; width: 220px; height: 220px; left: -80px; bottom: -120px; border-radius: 999px; border: 30px solid rgba(255,255,255,.05); pointer-events: none; }
        }
      `}</style>
    </div>
  );
}