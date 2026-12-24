// src/pages/student/GradeCoursesContent.tsx

import CourseTile from "@/features/web/CourseTile";
import { WebStyle } from "@/features/web/WebStyle";
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import EmptyCourses from "@/features/home/components/EmptyCourses";
import { Button } from "@/components/ui/Button";
import { Clock, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { ShieldCheck } from "lucide-react";
import { COURSE_CATEGORIES } from "@/lib/courseCategories";
interface GradeCoursesContentProps {
  grade: string;
}

export default function GradeCoursesContent({ grade }: GradeCoursesContentProps) {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
const [subscriptionCode, setSubscriptionCode] = useState("");
const [selectedCourse, setSelectedCourse] = useState<any>(null);
const [myCourses, setMyCourses] = useState<string[]>([]);
const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

const showToast = (message: string) => {
  if (toastTimeoutRef.current) {
    clearTimeout(toastTimeoutRef.current);
  }
  setToast({ id: Date.now(), message });
  toastTimeoutRef.current = setTimeout(() => {
    setToast(null);
  }, 4000);
};

useEffect(() => {
  loadCourses();
  loadMyCourses();
}, [grade]);

  const loadCourses = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("courses")
      .select("*")
      .eq("is_published", true)
.eq("is_hidden", false)
.eq("grade", grade)
.order("created_at", { ascending: false });
    setCourses(data || []);
    setLoading(false);
  };

const loadMyCourses = async () => {
  const user = localStorage.getItem("user");

  if (!user) return;

  const currentUser = JSON.parse(user);

  const now = new Date().toISOString();

const { data } = await supabase
  .from("student_courses")
  .select("course_id, expires_at")
  .eq("student_id", currentUser.studentId)
  .eq("active", true);

const validCourses =
  data
    ?.filter((item: any) => {
      return !item.expires_at || item.expires_at > now;
    })
    .map((item: any) => item.course_id) || [];

setMyCourses(validCourses);
};

const handleCourseAction = (course: any) => {

if (myCourses.includes(course.id)) {
  navigate(`/courses/${course.id}`, coursePeek(course));
  return;
}

  const user = localStorage.getItem("user");

if (!user) {
  navigate("/login", {
    state: {
      redirectTo: window.location.pathname,
    },
  });
  return;
}

  if (course.is_free) {
    navigate(`/courses/${course.id}`, coursePeek(course));
    return;
  }

  setSelectedCourse(course);
  setShowSubscriptionModal(true);
};

const activateSubscription = async () => {
  const { data, error } = await supabase.rpc("redeem_subscription_code", {
    p_code: subscriptionCode,
    p_course_id: selectedCourse.id,
  });

  if (error || !data?.success) {
    showToast(data?.error || "حدث خطأ أثناء تفعيل الاشتراك");
    return;
  }

  await loadMyCourses();

  setShowSubscriptionModal(false);
  setSubscriptionCode("");
  setSelectedCourse(null);

  showToast("تم تفعيل الاشتراك بنجاح");
};


const formatDate = (date: string) => {
  if (!date) return "";

  return new Date(date).toLocaleDateString("ar-EG-u-nu-latn", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

  /** كارت الموقع (تابلت وكمبيوتر) */
  const webCard = (c: any, i: number) => (
    <CourseTile key={c.id} c={c} i={i} owned={myCourses.map(String).includes(String(c.id))} onSubscribe={() => handleCourseAction(c)} />
  );
  /* ───── كارت مختصر للموبايل (شكل التطبيق): صورة، عنوان، حالة الكورس، وزرار واحد ───── */
  const MobileCourseCard = ({ course }: { course: any }) => {
    const hasAccess = course.is_free || myCourses.map(String).includes(String(course.id));
    const thumb = course.thumbnail
      ? /^https?:\/\//i.test(course.thumbnail)
        ? course.thumbnail
        : `${import.meta.env.VITE_R2_PUBLIC_URL}/${course.thumbnail}`
      : "https://images.unsplash.com/photo-1554475901-4538ddfbccc2?w=800";

    return (
      <article
        onClick={() => navigate(`/courses/${course.id}`, coursePeek(course))}
        className="mcc flex h-full cursor-pointer flex-col overflow-hidden rounded-[22px] p-2 active:scale-[.98] transition-transform"
      >
        <div className="relative aspect-[16/9] overflow-hidden rounded-[16px]">
          <img src={thumb} alt={course.title} loading="lazy" className="h-full w-full object-cover" />
          <span
            className={`absolute bottom-2 left-2 rounded-full px-2.5 py-1 text-[11px] font-black backdrop-blur-md ${
              course.is_free
                ? "bg-emerald-500/90 text-white"
                : hasAccess
                ? "bg-white/90 text-[#6323e6]"
                : "bg-black/65 text-white"
            }`}
          >
            {course.is_free ? "مجاني" : hasAccess ? "✓ مشترك" : `${Number(course.price || 0).toLocaleString("ar-EG-u-nu-latn")} جنيه`}
          </span>
        </div>

        <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
          <h3 className="mcc-title line-clamp-2 min-h-[44px] text-[15.5px] font-black leading-[1.45]">{course.title}</h3>
          {course.updated_at && (
            <p className="mcc-muted mt-1 flex items-center gap-1 text-[11.5px] font-bold">
              <Clock size={12} />
              آخر تحديث {formatDate(course.updated_at)}
            </p>
          )}

          <div className="mt-auto flex gap-2 pt-3">
            {hasAccess ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/courses/${course.id}`, coursePeek(course));
                }}
                className="h-10 flex-1 rounded-[13px] bg-[#6323e6] text-[13.5px] font-black text-white active:bg-[#4e18bf]"
              >
                ادخل الكورس
              </button>
            ) : (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCourseAction(course);
                  }}
                  className="h-10 flex-1 rounded-[13px] bg-[#6323e6] text-[13.5px] font-black text-white active:bg-[#4e18bf]"
                >
                  اشترك
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/courses/${course.id}`, coursePeek(course));
                  }}
                  className="mcc-ghost h-10 rounded-[13px] px-3.5 text-[13px] font-black"
                >
                  التفاصيل
                </button>
              </>
            )}
          </div>
        </div>
      </article>
    );
  };

   const CourseSection = ({
    title,
    list,
  }: {
    title: string;
    icon?: React.ReactNode;
    list: any[];
    accent?: string;
  }) => {
    if (list.length === 0) return null;


    // آخر كلمة في العنوان بلون المنصة
    const words = title.trim().split(/\s+/);
    const lastWord = words.pop() || "";
    const firstPart = words.join(" ");

    return (
      <section key={title} className="mcc-list mb-9 md:mb-16">
        {/* الموبايل: عنوان صغير + كروت بتتسحب بالعرض */}
        <div className="md:hidden">
          <div className="mb-3 flex items-end justify-between gap-3 px-0.5">
            <h2 className="flex items-center gap-2 text-[19px] font-black text-gray-900 dark:text-white">
              <span className="h-5 w-1.5 rounded-full bg-[#6323e6] dark:bg-[#6323e6]" />
              {firstPart && <>{firstPart} </>}
              <span className="text-[#6323e6] dark:text-[#6323E6]">{lastWord}</span>
            </h2>
            <span className="mcc-count shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-black">
              {list.length === 1 ? "كورس واحد" : list.length === 2 ? "كورسين" : list.length <= 10 ? `${list.length} كورسات` : `${list.length} كورس`}
            </span>
          </div>
          {list.length === 1 ? (
            <MobileCourseCard course={list[0]} />
          ) : (
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2">
              {list.map((c) => (
                <div key={c.id} className="w-[78%] max-w-[330px] shrink-0 snap-start">
                  <MobileCourseCard course={c} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hidden md:block">
          <h2 className="wb-t mb-6 flex items-baseline gap-3 text-[32px] font-black leading-[1.5]">{title} <span className="wb-m text-[18px] font-bold">{list.length}</span></h2>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{list.map(webCard)}</div>
        </div>
      </section>
    );
  };

  const knownValues = COURSE_CATEGORIES.map((c) => c.value);
  const other = courses.filter((c) => !knownValues.includes(c.category));
  const hasSections = courses.some((c) => knownValues.includes(c.category));

 
return (
  <>
    {toast && (
      <div
        key={toast.id}
        className="fixed top-5 left-1/2 -translate-x-1/2 sm:left-auto sm:right-5 sm:translate-x-0 z-[100] w-[92%] sm:w-full max-w-sm bg-white dark:bg-[#1A1A1A] rounded-xl shadow-2xl border border-gray-200 dark:border-[#2A2A2A] overflow-hidden animate-in slide-in-from-top-3 fade-in duration-300"
      >
        <div className="flex items-start justify-between gap-3 px-4 py-3">
          <p className="text-sm font-bold text-gray-800 dark:text-gray-100 text-right flex-1">
            {toast.message}
          </p>
          <button
            onClick={() => setToast(null)}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors flex-shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="h-1 w-full bg-gray-100 dark:bg-[#2A2A2A] overflow-hidden">
          <div
            key={toast.id}
            className="h-full bg-[#6323e6] dark:bg-[#EACD2C]"
            style={{
              animation: "toast-shrink 4s linear forwards",
            }}
          />
        </div>
      </div>
    )}

    <WebStyle />
    <style>{`
      .mcc { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC, 0 6px 18px -12px rgba(30,0,60,.18); }
      html.dark .mcc { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
      .mcc-title { color: #1A1033; }
      html.dark .mcc-title { color: #F5F3F7; }
      .mcc-muted { color: #74747C; }
      html.dark .mcc-muted { color: #8E8E98; }
      .mcc-ghost { background: #F2F2F3; color: #6323e6; }
      html.dark .mcc-ghost { background: #1F1F24; color: #F5F5F7; }
      .mcc-count { background: #F2F2F3; color: #6323e6; }
      html.dark .mcc-count { background: #6323E6; color: #FFFFFF; }
      .mcc-sk { background: #F2F2F3; }
      html.dark .mcc-sk { background: #1D1D21; }
      .mcc-wait { opacity: 0; animation: mcc-in .4s ease-out .7s forwards; }
      @media (max-width: 767px) { .mcc-list { animation: mcc-in .35s ease-out; } }
      @keyframes mcc-in { from { opacity: 0; } to { opacity: 1; } }
      .no-scrollbar::-webkit-scrollbar { display: none; }
      .no-scrollbar { scrollbar-width: none; }
      @keyframes toast-shrink {
        from { width: 100%; }
        to { width: 0%; }
      }
    `}</style>

    <div className="mx-auto max-w-[1240px] px-2.5 pb-6 pt-2 max-md:min-h-[72vh] sm:px-6 md:pt-8 lg:px-8">

      {loading && (
        <>
        {/* الموبايل: بيظهر بس لو النت بطيء، عشان مايلمعش ويختفي */}
        <div className="mcc-wait grid gap-4 md:hidden" aria-hidden>
          {[1, 2, 3].map((i) => (
            <div key={i} className="mcc rounded-[22px] p-2">
              <div className="mcc-sk aspect-[16/9] rounded-[16px]" />
              <div className="mcc-sk mx-1.5 mt-4 h-4 w-3/5 rounded-full" />
              <div className="mcc-sk mx-1.5 mb-1 mt-5 h-10 rounded-[13px]" />
            </div>
          ))}
        </div>
        <div className="grid gap-5 max-md:hidden md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <div key={i} className="wt-img aspect-[16/12.5] animate-pulse rounded-[30px]" />)}</div>
        </>
      )}

      {!loading && courses.length === 0 && (
        <>
        <div className="mcc-list md:hidden"><EmptyCourses grade={grade} /></div>
        <div className="py-24 text-center max-md:hidden">
          <h3 className="wb-t text-[32px] font-black">لسه مفيش كورسات للصف ده</h3>
          <p className="wb-m mt-2 text-[19px] font-bold">أول ما ينزل كورس هتلاقيه هنا</p>
        </div>
        </>
      )}

      {!loading && hasSections ? (
        <>
          {COURSE_CATEGORIES.filter(
            (cat) => cat.label !== "الامتحانات الشاملة لطلبة اليوتيوب"
          ).map((cat) =>
            CourseSection({
              title: cat.sectionTitle,
              list: courses.filter((c) => c.category === cat.value),
            })
          )}
          {other.length > 0 &&
            CourseSection({ title: "كورسات أخرى", list: other })}
        </>
      ) : (
        !loading && courses.length > 0 && (
<>
<div className="mcc-list grid grid-cols-1 gap-4 md:hidden">
  {courses.map(c => <MobileCourseCard key={c.id} course={c} />)}
</div>
<div className="hidden gap-5 md:grid md:grid-cols-2 xl:grid-cols-3">{courses.map(webCard)}</div>
</>
        )
      )}
    </div>

   {showSubscriptionModal && (
  <div
  className="
    fixed
    inset-0
    z-50
    flex
    items-center
    justify-center
    bg-black/70
    backdrop-blur-md
    p-6
    animate-in
    fade-in
    duration-300
  "
>

    <div
className="
  w-full
  max-w-md
  rounded-[30px]
  bg-white
  dark:bg-[#111111]
  border
  border-gray-200
  dark:border-[#2A2A2A]
  shadow-[0_25px_70px_rgba(15,23,42,.12)]
  dark:shadow-[0_30px_70px_rgba(0,0,0,.65)]
  p-8
  animate-in
  zoom-in-95
  duration-300
"
    >

      <div className="text-center">
<div className="space-y-2"> </div>
        <div
  className="
    mx-auto
    mb-6
    flex
    h-20
    w-20
    items-center
    justify-center
    rounded-full
    bg-[#F3EEFF]
    dark:bg-[#1E103D]
  "
>
  <ShieldCheck
    size={36}
    className="text-[#6323e6] dark:text-[#c2aafb]"
  />
</div>

        <h2 className="text-2xl font-black text-slate-900 dark:text-white">
          تفعيل الاشتراك
        </h2>

        <p className="mt-3 text-gray-500
dark:text-gray-400
text-[15px]
leading-7 leading-7">
          أدخل كود الاشتراك الخاص بك لتفعيل الكورس.
        </p>

       <div
  className="
    mt-5
    rounded-2xl
    border
    border-[#E4D8FF]
    dark:border-[#2A2A2A]
    bg-[#F3EEFF]
    dark:bg-[#1A1A1A]
    px-5
    py-4
  "
>
  <h3
    className="
      text-lg
      font-black
      text-[#6323e6]
      dark:text-[#c2aafb]
      text-center
    "
  >
    {selectedCourse?.title}
  </h3>
</div>


      </div>

      <input
        type="text"
        value={subscriptionCode}
        onChange={(e) => setSubscriptionCode(e.target.value.toUpperCase())}
        placeholder="XXXX-XXXX"
className="
  mt-7
  w-full
  rounded-2xl
  border
  border-gray-200
  dark:border-[#2A2A2A]
  bg-gray-50
  dark:bg-[#181818]
  px-5
  py-4
  text-center
  text-lg
  tracking-[6px]
  font-black
  text-[#6323e6]
  outline-none
  transition-all
  duration-300
  focus:border-[#6323e6]
  focus:ring-4
  focus:ring-[#6323e6]/20
"
      />

      <Button
  className="w-full mt-5"
  onClick={activateSubscription}
>
  تفعيل الاشتراك
</Button>

<Button
  variant="outline"
  className="
    w-full
    mt-3
bg-green-50
border-green-200
text-green-700

dark:bg-[#16281F]
dark:border-[#245D3A]
dark:text-green-400

hover:bg-green-500
hover:text-white
    flex items-center justify-center gap-2
  "
  onClick={() =>
  window.open(
    `https://wa.me/201109414585?text=${encodeURIComponent(
      `السلام عليكم، عايز الاشتراك في كورس ${selectedCourse?.title}`
    )}`,
    "_blank"
  )
}
>
  <FaWhatsapp className="text-xl" />
  شراء كود عبر واتساب
</Button>

      <Button
        variant="ghost"
        className="
w-full
mt-3
text-gray-500
dark:text-gray-400
hover:text-[#6323e6]
"
        onClick={() => {
          setShowSubscriptionModal(false);
          setSubscriptionCode("");
        }}
      >
        إلغاء
      </Button>

    </div>

  </div>
)}

  </>
);
}