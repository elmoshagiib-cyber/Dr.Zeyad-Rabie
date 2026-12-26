import { Navigate, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { kashida } from "@/components/ui/KTitle";
import { LayoutGrid } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { gradeUrl, useMyGrade } from "@/lib/myGrade";
import GradeCoursesContent from "@/features/home/pages/GradeCoursesContent";

export default function GradeCoursesPage() {
  const { grade } = useParams();
  const navigate = useNavigate(), mine = useMyGrade();
  // الطالب بيشوف صفّه بس، حتى لو فتح لينك صف تاني
  if (mine && grade && grade !== mine) return <Navigate to={gradeUrl(mine)} replace />;

  return (
    <div className="page-doodles min-h-screen bg-white dark:bg-black" dir="rtl">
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

          <div className={`relative mx-auto max-w-[1240px] px-4 pb-6 pt-2 app:max-md:hidden md:px-6 ${mine ? "md:pb-5" : "md:pb-0"} md:pt-10 app:md:pt-3 lg:px-8`}>
            <motion.h1 initial={{ opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 0.8, 0.24, 1] }} className="gc-h text-[clamp(33px,5vw,72px)] font-black leading-[1.4]">{kashida(mine ? `كورسات ${mine.replace("الصف ", "")}` : grade ? decodeURIComponent(grade) : "كل الكورسات", 2)}</motion.h1>
            {/* الصفوف التانية في نفس المرحلة */}
            {grade && !mine && (
              <nav aria-label="صفوف المرحلة" className="mt-4 flex flex-wrap gap-2 md:gap-2.5">
                {["الأول", "الثاني", "الثالث"].map((n) => {
                  const g = `الصف ${n} ${decodeURIComponent(grade).includes("عدادي") ? "الإعدادي" : "الثانوي"}`;
                  const on = g === decodeURIComponent(grade);
                  return <button key={g} type="button" aria-current={on ? "page" : undefined} onClick={() => navigate(`/grade/${encodeURIComponent(g)}`)} className={`h-12 cursor-pointer rounded-full px-[15px] text-[15.5px] md:px-6 md:text-[16.5px] font-extrabold transition-colors ${on ? "bg-[#6323E6] text-white" : "gc-tab"}`}>{g.replace("الصف ", "")}</button>;
                })}
              </nav>
            )}
          </div>
        </div>

        <GradeCoursesContent grade={grade!} />
      </div>

      <Footer />
      <style>{`
        .gc-band { padding-top: 96px; }
        .gc-h { color: #6323E6; } html.dark .gc-h { color: #FFFFFF; }
        .gc-tab { background: #F2F2F3; color: #14101F; } .gc-tab:hover { background: #E6E6E9; } html.dark .gc-tab { background: #1C1C20; color: #F5F5F7; } html.dark .gc-tab:hover { background: #29292F; }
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