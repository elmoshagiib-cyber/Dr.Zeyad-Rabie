import { Navigate, useNavigate, useParams } from "react-router-dom";
import { gradeUrl, useMyGrade } from "@/lib/myGrade";
import { ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import PhoneGrades from "@/features/home/components/PhoneGrades";
import { useIsPhone } from "@/features/auth/components/AuthKit";

export default function GradesPage() {
  const { stage } = useParams();
  const navigate = useNavigate();
  const isPhone = useIsPhone(), mine = useMyGrade();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage]);

  const grades =
    stage === "secondary"
      ? [
          {
            id: "sec_1",
            title: "الصف الأول الثانوي",
            image: "/images/course-chemistry1.jpg",
          },
          {
            id: "sec_2",
            title: "الصف الثاني الثانوي",
            image: "/images/course-chemistry2.jpg",
          },
          {
            id: "sec_3",
            title: "الصف الثالث الثانوي",
            image: "/images/course-chemistry3.jpg",
          },
        ]
      : [
          {
            id: "first_prep",
            title: "الصف الأول الإعدادي",
            image: "/images/prep1.jpg",
          },
          {
            id: "second_prep",
            title: "الصف الثاني الإعدادي",
            image: "/images/prep2.jpg",
          },
          {
            id: "third_prep",
            title: "الصف الثالث الإعدادي",
            image: "/images/prep3.jpg",
          },
        ];

  if (mine) return <Navigate to={gradeUrl(mine)} replace />;
  if (isPhone)
    return (
      <>
        <Navbar />
        <PhoneGrades stage={stage === "secondary" ? "secondary" : "prep"} grades={grades} />
      </>
    );

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-white dark:bg-[#09090B] relative overflow-hidden">

        <div
  className="
    max-w-[1600px]
    mx-auto

    pt-24
    sm:pt-28
    lg:pt-32

    pb-16
    sm:pb-20
    lg:pb-28

    px-4
    sm:px-6
    lg:px-8

    relative
    z-10
  "
>

{/* ── العنوان ── */}
<img
  src={
    stage === "secondary"
      ? "/typography/secondary-title.png"
      : "/typography/prep-title.png"
  }
  alt={
    stage === "secondary"
      ? "المرحلة الثانوية"
      : "المرحلة الإعدادية"
  }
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

         
  

          {/* ── الكروت ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7 lg:gap-11 max-w-[1800px] mx-auto">
            {grades.map((grade) => (
              <motion.div
                key={grade.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -8, scale: 1.015 }}
                onClick={() => navigate(`/grade/${encodeURIComponent(grade.title)}`)}
                className="
    bg-white
    dark:bg-[#111111]
    border
    border-gray-200
    dark:border-[#262626]
    rounded-[24px]
    sm:rounded-[28px]
    lg:rounded-[32px]
    overflow-hidden
    cursor-pointer
    group
    shadow-[0_10px_30px_rgba(0,0,0,.08)]
    dark:shadow-[0_15px_40px_rgba(0,0,0,.45)]
    hover:-translate-y-2
    hover:shadow-[0_18px_45px_rgba(0,0,0,.15)]
    dark:hover:shadow-[0_20px_50px_rgba(0,0,0,.6)]
    transition-all
    duration-500
  "
              >
                {/* Image */}
                <div className="
overflow-hidden
relative
aspect-video
border-b
border-gray-200
dark:border-[#262626]
">
                  <img
                    src={grade.image}
                    alt={grade.title}
                    className="
  w-full
  h-full
  object-cover
  transition-all
  duration-700
  ease-out
  group-hover:scale-[1.08]
  group-hover:brightness-110
  group-hover:saturate-110
"
                  />
                  {/* Light Effect */}
                  <div className="
                    absolute inset-0
                    opacity-0
                    group-hover:opacity-100
                    transition-all duration-700
                    bg-gradient-to-r from-transparent via-white/20 to-transparent
                    -translate-x-full group-hover:translate-x-full
                  " />
                </div>

                {/* Content */}
                <div className="px-4 sm:px-6 lg:px-7 py-4 sm:py-5 flex items-center justify-between gap-3">
                  <h3 className="
                    text-base
                    sm:text-[18px]
                    lg:text-[22px]
                    xl:text-[24px]
                    font-black
                    leading-tight
                    text-slate-900
                    dark:text-white
                    flex-1
                    min-w-0
                  ">
                    {grade.title}
                  </h3>

                 <button
  className="
    bg-[#6323e6]
    hover:bg-[#4814b0]
    dark:bg-[#6323e6]
    dark:hover:bg-[#5219c8]
    text-white
    h-10
    sm:h-11
    lg:h-12
    px-3
    sm:px-4
    lg:px-5
    rounded-xl
    sm:rounded-2xl
    font-bold
    flex
    items-center
    gap-1.5
    sm:gap-2
    text-sm
    sm:text-base
    shadow-none
    transition-all
    duration-300
    group-hover:scale-105
    shrink-0
  "
>
 الدخول 
  <ArrowLeft size={16} className="sm:w-[18px] sm:h-[18px]" />
</button>
                </div>
              </motion.div>
            ))}
          </div>

        </div>

        <Footer />
      </div>
    </>
  );
}