import { useNavigate } from "react-router-dom";
import { BookOpen, Search, PlayCircle, ChevronLeft } from "lucide-react";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { HiArrowPath, HiDocumentPlus } from "react-icons/hi2";
import { COURSE_CATEGORIES, getCategoryLabel } from "@/lib/courseCategories";
import { MSummary, MSecTitle, MEmpty } from "@/components/mobile/MKit";
import { PiBookOpenTextBold } from "react-icons/pi";

export function MyCoursesPage() {
  const navigate = useNavigate();
  const { user } = useApp();

  const [loading, setLoading] = useState(true);
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
const [activeCategory, setActiveCategory] = useState<string>("mine");
const [browseCourses, setBrowseCourses] = useState<any[]>([]);
const [q, setQ] = useState("");
// الدروس اللي خلّصها (بيتحسب منها تقدّم كل كورس على الموبايل)
const [doneIds, setDoneIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    if (!user?.studentId) return;

    setLoading(true);

        // كل الكورسات المنشورة (عشان الطالب يتصفح باقي الكورسات في كل تصنيف)
    let browseQuery = supabase
      .from("courses")
      .select("*")
      .eq("is_published", true)
      .eq("is_hidden", false)
      .order("created_at", { ascending: false });

    // لو صف الطالب متخزن في الـ user، نعرض كورسات صفه بس
    const studentGrade = (user as any)?.grade;
    if (studentGrade) browseQuery = browseQuery.eq("grade", studentGrade);

    const { data: browseData } = await browseQuery;
    setBrowseCourses(browseData || []);

    const { data: enrollments } = await supabase
      .from("student_courses")
      .select("course_id")
      .eq("student_id", user.studentId)
      .eq("active", true);

    if (!enrollments || enrollments.length === 0) {
      setEnrolledCourses([]);
      setLoading(false);
      return;
    }

    const ids = enrollments.map((c) => c.course_id);

    const { data: courses, error: coursesError } = await supabase
      .from("courses")
      .select("*")
      .in("id", ids);

    if (coursesError || !courses) {
      console.error("Error loading courses:", coursesError);
      setEnrolledCourses([]);
      setLoading(false);
      return;
    }

    // ==========================================
    // تحميل الأقسام + عناصرها من الـ view العام
    // (الطالب مش مالك الكورس، فـ RLS بيمنعه من قراءة
    // جدول course_items الخام مباشرة)
    // ==========================================
    const { data: sections } = await supabase
      .from("course_sections")
      .select("*")
      .in("course_id", ids);

    const sectionIds = (sections || []).map((s) => s.id);

    const { data: items } = await supabase
      .from("course_items_public")
      .select("*")
      .in("section_id", sectionIds.length ? sectionIds : ["00000000-0000-0000-0000-000000000000"]);

    const coursesWithSections = courses.map((course) => ({
      ...course,
      course_sections: (sections || [])
        .filter((s) => s.course_id === course.id)
        .map((s) => ({
          ...s,
          course_items: (items || []).filter((i) => i.section_id === s.id),
        })),
    }));

    setEnrolledCourses(coursesWithSections);

    const { data: progress } = await supabase
      .from("lesson_progress")
      .select("lesson_id, is_completed")
      .eq("student_id", user.studentId)
      .eq("is_completed", true);
    setDoneIds(new Set((progress || []).filter((r: any) => r.is_completed).map((r: any) => String(r.lesson_id))));
    setLoading(false);
  };
  const enrolledIds = new Set(enrolledCourses.map((c) => String(c.id)));
  const currentCategory = activeCategory;

  // "الكل" = كورساتي بس، وأي تصنيف = كل كورسات التصنيف (المشترك فيها الأول)
  // "كورساتي" = المشترك فيها بس
  // "الكل" = كل الكورسات (المشترك فيها الأول)
  // أي تصنيف = كورسات التصنيف (المشترك فيها الأول)
  const filteredCourses =
    currentCategory === "mine"
      ? enrolledCourses
      : currentCategory === "all"
      ? [
          ...enrolledCourses,
          ...browseCourses.filter((c) => !enrolledIds.has(String(c.id))),
        ]
      : [
          ...enrolledCourses.filter((c) => c.category === currentCategory),
          ...browseCourses.filter(
            (c) =>
              c.category === currentCategory &&
              !enrolledIds.has(String(c.id))
          ),
        ];
        
  const formatDate = (date: string) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("ar-EG-u-nu-latn", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <StudentLayout>
      <>
        <style>{`
          .mc-card { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; }
          html.dark .mc-card { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
          .mc-title { color: #1A1033; }
          html.dark .mc-title { color: #F5F3F7; }
          .mc-chip { background: #F2F2F3; color: #6323e6; }
          html.dark .mc-chip { background: #6323E6; color: #FFFFFF; }
          .mc-search { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; }
          html.dark .mc-search { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
          .mc-search-ico { color: #74747C; }
          .mc-search-input { color: #1A1033; }
          html.dark .mc-search-input { color: #F5F3F7; }
          .mc-search-input::placeholder { color: #A1A1AA; }
          .mc-meta { color: #74747C; } html.dark .mc-meta { color: #9A9AA4; }
          .mc-track { background: #EAEAEC; } html.dark .mc-track { background: #26262B; }
          .mc-fill { background: #6323e6; transition: width .5s ease; } html.dark .mc-fill { background: #EACD2C; }
          .mc-go { background: #F2F2F3; color: #6323e6; }
          html.dark .mc-go { background: #1F1F24; color: #F5F5F7; }
          @media (max-width: 767px) {
            .mc-list { margin-top: 0; }
          }
        `}</style>
        <div className="p-4 sm:p-6 space-y-6 max-md:space-y-0 min-h-screen">

          {/* Header — على الموبايل بيتصل بالنافبار (mc-head) */}
          <div
            className="
              mc-head page-band
              relative overflow-hidden
              rounded-2xl sm:rounded-3xl
              px-4 sm:px-6 md:px-8
              py-5 sm:py-6 md:py-7
              flex items-center justify-between gap-4
              bg-[#6323e6] dark:bg-[#6323e6]
            "
          >
            <div className="relative z-10 text-right">
              <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl font-black text-white mb-1 sm:mb-1.5">
                <span className="max-md:hidden">كورساتي</span><span className="pb-k md:hidden">كورســـاتي</span>
              </h1>
              <p className="text-white text-[11px] xs:text-xs sm:text-sm">
                {enrolledCourses.length} كـورس مشتـرك فيـه
              </p>

            </div>

            <div data-sym="Co" data-num="27"
              className="
                page-band-icon
                relative z-10 flex-shrink-0
                w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11
                rounded-xl sm:rounded-2xl
                bg-white/15
                flex items-center justify-center
              "
            >
              <BookOpen className="text-white w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          {/* فلتر التصنيفات */}
          {!loading && (
            <div className="hidden md:flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {[
  { value: "mine", label: "كورساتي" },
  { value: "all", label: "الكل" },
  ...COURSE_CATEGORIES.filter(
    (c) => c.label !== "الامتحانات الشاملة لطلبة اليوتيوب"
  ),
].map(
                (cat) => {
                  const active = currentCategory === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveCategory(cat.value)}
                      className={`
                        inline-flex items-center justify-center gap-1.5
                        min-h-[44px] px-5 py-2.5 rounded-2xl border-2
                        text-[13px] sm:text-[15px] font-black text-center
                        cursor-pointer transition-all duration-300
                        ${
                          active
                            ? "bg-[#6323e6] border-[#6323e6] text-white dark:bg-[#6323e6] dark:border-[#6323e6]"
                            : "bg-white dark:bg-[#151515] border-gray-200 dark:border-[#262626] text-[#6323e6] dark:text-white hover:border-[#6323e6] hover:text-[#9b78ff] dark:hover:border-[#6323e6] dark:hover:text-[#9b78ff]"
                        }
                      `}
                    >
                      {cat.label}
                    </button>
                  );
                }
              )}
            </div>
          )}
          {/* Loading skeleton */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[420px] rounded-3xl bg-slate-100 dark:bg-[#1A1A1A] animate-pulse"
                />
              ))}
            </div>
          ) : filteredCourses.length === 0 ? (
            /* Empty state */
            <>
            <div className="md:hidden">
              <MEmpty icon={<PiBookOpenTextBold size={30} />} title="لسه مشتركتش في أي كورس" text="اتفرّج على كورسات صفّك واشترك في اللي يناسبك" cta="تصفّح الكورسات" to={(user as any)?.grade ? `/grade/${(user as any).grade}` : "/"} />
            </div>
            <div className="max-md:hidden flex flex-col items-center justify-center py-20 text-center">
              <div className="w-20 h-20 rounded-full bg-[#F3EEFF] dark:bg-[#1E103D] flex items-center justify-center mb-5">
                <BookOpen className="text-[#7B4BF2]" size={36} />
              </div>
              <h3 className="text-base sm:text-lg font-black text-[#6323e6] dark:text-white">
                {currentCategory === "mine"
                  ? "لسه مشتركتش في أي كورس"
                  : "مفيش كورسات في التصنيف ده دلوقتي"}
              </h3>
              <p className="text-slate-500 dark:text-gray-400 text-xs sm:text-sm mt-2 max-w-xs">
                {currentCategory === "mine"
                  ? "اختار أي تصنيف من فوق وتصفح الكورسات المتاحة"
                  : "جرّب تصنيف تاني من الأعلى"}
              </p>
            </div>
            </>
          ) : (
            <>
            {/* الموبايل: ملخّص + بحث + كروت بعرض الشاشة */}
            {(() => {
              const vids = (c: any) => (c.course_sections || []).reduce((n: number, sec: any) => n + (sec.course_items?.filter((i: any) => i.type === "video").length || 0), 0);
              const totalVids = enrolledCourses.reduce((n, c) => n + vids(c), 0);
              const doneOf = (c: any) => (c.course_sections || []).reduce((n: number, sec: any) => n + (sec.course_items || []).filter((i: any) => i.type === "video" && doneIds.has(String(i.id))).length, 0);
              const list = filteredCourses.filter((c: any) => !q.trim() || String(c.title || "").includes(q.trim()));
              return (
                <div className="mc-list relative flex flex-col gap-3 md:hidden">
                  <MSummary
                    stats={[
                      { label: "كورس", value: enrolledCourses.length },
                      { label: "محاضرة", value: totalVids },
                      { label: "محاضرة خلّصتها", value: enrolledCourses.reduce((n, c) => n + doneOf(c), 0) },
                    ]}
                  />
                  <label className="mc-search flex h-12 items-center gap-2 rounded-[16px] px-4">
                    <Search size={18} className="mc-search-ico shrink-0" />
                    <input
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="دوّر في كورساتك…"
                      className="mc-search-input h-full w-full bg-transparent text-[14px] font-bold outline-none"
                    />
                  </label>
                  <div className="mt-1"><MSecTitle text="كورساتي" count={list.length} /></div>
                  {list.map((course: any) => {
                    const lectures = vids(course);
                    const secs = course.course_sections?.length || 0;
                    const done = doneOf(course);
                    const pct = lectures ? Math.round((done / lectures) * 100) : 0;
                    const thumb = course.thumbnail
                      ? /^https?:\/\//i.test(course.thumbnail)
                        ? course.thumbnail
                        : `${import.meta.env.VITE_R2_PUBLIC_URL}/${course.thumbnail}`
                      : "";
                    return (
                      <button
                        key={course.id}
                        onClick={() => navigate(`/courses/${course.id}`)}
                        className="mc-card flex w-full items-stretch gap-3 rounded-[22px] p-2 text-right active:scale-[.98] transition-transform"
                      >
                        <span className="relative aspect-video w-[44%] shrink-0 overflow-hidden rounded-[16px] bg-[#EEE8FC] dark:bg-[#1F1F24]">
                          {thumb && <img src={thumb} alt="" loading="lazy" className="h-full w-full object-cover" />}
                          {course.is_free && (
                            <span className="absolute right-1.5 top-1.5 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-white">مجاني</span>
                          )}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col justify-between py-0.5 pl-1">
                          <span className="mc-title line-clamp-2 block text-[14.5px] font-black leading-[1.5]">{course.title}</span>
                          <span className="mc-meta text-[12px] font-bold">{lectures ? `${lectures} محاضرة · ${secs} قسم` : "المحاضرات هتنزل قريب"}</span>
                          <span className="block">
                            <span className="mc-track block h-[5px] overflow-hidden rounded-full">
                              <span className="mc-fill block h-full rounded-full" style={{ width: `${pct}%` }} />
                            </span>
                            <span className="mt-1.5 flex items-center justify-between text-[12px] font-black">
                              <span className="ms-link">{pct >= 100 ? "خلّصته" : done ? "كمّل" : "ابدأ"}</span>
                              <span className="mc-meta tabular-nums">{pct}%</span>
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                  {q.trim() && list.length === 0 && (
                    <p className="py-10 text-center text-[13px] font-bold text-slate-500 dark:text-gray-400">مفيش كورس بالاسم ده</p>
                  )}
                </div>
              );
            })()}

            <div className="hidden md:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {filteredCourses.map((course: any) => {
                const sections = course.course_sections || [];
                const lectures = sections.reduce(
                  (sum: number, section: any) =>
                    sum +
                    (section.course_items?.filter((i: any) => i.type === "video").length || 0),
                  0
                );

                const isExpanded = expandedId === course.id;
                const description: string = course.description || "";
                const isLongDescription = description.length > 150;
                const isEnrolled = enrolledIds.has(String(course.id));

                return (
                  <div
                    key={course.id}
                    className="
                      group
                      bg-white
                      dark:bg-[#151515]
                      border
                      border-gray-200
                      dark:border-[#262626]
                      shadow-[0_4px_20px_rgba(0,0,0,.06)]
                      hover:shadow-[0_10px_35px_rgba(0,0,0,.1)]
                      rounded-[26px]
                      overflow-hidden
                      cursor-pointer
                      transition-all
                      duration-300
                    "
                  >
                    {/* Thumbnail */}
                    <div className="p-3 sm:p-3.5 pb-0">
                      <div
                        className="relative aspect-[1000/563] overflow-hidden rounded-2xl"
                        onClick={() => navigate(`/courses/${course.id}`)}
                      >
                        <img
                          src={
                            course.thumbnail
                              ? /^https?:\/\//i.test(course.thumbnail)
                                ? course.thumbnail
                                : `${import.meta.env.VITE_R2_PUBLIC_URL}/${course.thumbnail}`
                              : "https://images.unsplash.com/photo-1554475901-4538ddfbccc2?w=600"
                          }
                          alt={course.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              "https://images.unsplash.com/photo-1554475901-4538ddfbccc2?w=600&h=250&fit=crop";
                          }}
                        />

                        {/* عدد المحاضرات */}
                        <span
                          className="
                            absolute top-3 left-3
                            bg-black/70 backdrop-blur-sm
                            text-white
                            text-xs font-semibold
                            px-2.5 py-1
                            rounded-full
                          "
                        >
                          {isEnrolled
                            ? `${lectures} محاضرة`
                            : getCategoryLabel(course.category) || "كورس"}
                        </span>

                        <div className="
                          absolute inset-0 opacity-0 group-hover:opacity-100
                          transition-opacity duration-700
                          bg-gradient-to-r from-transparent via-white/15 to-transparent
                          -translate-x-full group-hover:translate-x-full
                          transition-transform duration-500
                        " />
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-4 sm:p-5 lg:p-6 flex flex-col gap-3">
                      <h3
                        className="
                          text-[21px] sm:text-[24px] leading-tight
                          font-black text-[#6323e6] dark:text-white
                          line-clamp-2
                          group-hover:text-[#9b78ff] dark:group-hover:text-[#9b78ff]
                          transition-colors duration-300
                          cursor-pointer
                        "
                        onClick={() => navigate(`/courses/${course.id}`)}
                      >
                        {course.title}
                      </h3>

                      {/* الخط الفاصل تحت العنوان */}
                      <div className="flex items-center gap-0 mt-3">
                        <span className="w-[8px] h-[8px] rounded-full bg-[#6323e6] dark:bg-white group-hover:bg-[#6323e6] dark:group-hover:bg-[#6323e6] transition-colors duration-300 flex-shrink-0" />
                        <span className="flex-1 h-[3px] -mx-px bg-[#6323e6] dark:bg-white group-hover:bg-[#6323e6] dark:group-hover:bg-[#6323e6] transition-colors duration-300" />
                        <span className="w-[8px] h-[8px] rounded-full bg-[#6323e6] dark:bg-white group-hover:bg-[#6323e6] dark:group-hover:bg-[#6323e6] transition-colors duration-300 flex-shrink-0" />
                      </div>

                      {/* الوصف مع عرض تفاصيل / أقل */}
                      {description && (
                        <div className="mt-4">
                          <p
                            className={`
                              text-[13px] sm:text-[14px]
                              leading-6 sm:leading-7
                              font-medium
                              text-[#6323e6] dark:text-white
                              whitespace-pre-line break-words
                              ${!isExpanded && isLongDescription ? "line-clamp-3" : ""}
                            `}
                          >
                            {description}
                          </p>

                          {isLongDescription && (
                            <button
                              onClick={() =>
                                setExpandedId(isExpanded ? null : course.id)
                              }
                              className="
                                mt-2 inline-flex items-center gap-1
                                text-[12px] sm:text-[13px] font-bold text-[#6323e6]
                                dark:text-white
                                hover:text-[#9b78ff]
                                dark:hover:text-[#9b78ff]
                                transition-colors
                              "
                            >
                              {isExpanded ? "أقل ▲" : "عرض تفاصيل ▼"}
                            </button>
                          )}
                        </div>
                      )}

                      {/* زر الدخول */}
                      <div className="mt-7 border-t border-slate-200 dark:border-[#262626] pt-5">
                        <button
                          onClick={() => navigate(`/courses/${course.id}`)}
                          className="
                            w-full h-12
                            rounded-xl
                            font-black text-[15px]
                            text-white
                            bg-[#6323e6]
                            border-2 border-[#6323e6]
                            hover:bg-transparent
                            hover:text-[#9b78ff]
                            !shadow-none
                            cursor-pointer
                            transition-all duration-300
                          "
                        >
                          الدخول للكورس
                        </button>
                      </div>

                      {/* بادچ الاشتراك + التواريخ */}
                      <div className="mt-3 pt-5 border-t border-gray-200 dark:border-[#262626]">
                        <div className="flex items-end justify-between gap-6">
                          {!isEnrolled && !course.is_free ? (
                            <div className="inline-flex items-center gap-1 rounded-lg p-1 shrink-0 bg-[#6323e6] dark:bg-[#6323e6]">
                              <span className="bg-white text-[#111111] rounded-md px-3 py-[5px] min-w-[46px] text-center text-[13px] font-black">
                                {Number(course.price).toFixed(2)}
                              </span>
                              <span className="px-2 text-[13px] font-black text-white">
                                جنيهًا
                              </span>
                            </div>
                          ) : (
                          <div className="inline-flex items-center gap-1 rounded-lg p-1 shrink-0">
                            <span
                              className="
                                flex items-center gap-1.5
                                bg-emerald-50 dark:bg-emerald-500/10
                                text-emerald-600 dark:text-emerald-400
                                rounded-md px-4 py-[6px]
                                text-[13px] font-black
                                whitespace-nowrap
                                cursor-default select-none
                              "
                            >
                              <svg
                                className="w-4 h-4 shrink-0"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M20 6L9 17l-5-5" />
                              </svg>
                              {isEnrolled ? "تم الاشتراك" : "كورس مجاني"}
                            </span>
                          </div>
                          )}

                          <div className="flex flex-col w-fit gap-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12px] font-medium text-[#6323e6] dark:text-white whitespace-nowrap">
                                {formatDate(course.updated_at || course.created_at)}
                              </span>
                              <span className="flex items-center justify-center w-7 h-7 rounded-full shrink-0 bg-[#F3EEFF] text-[#6323e6] dark:bg-[#6323e6] dark:text-white">
                                <HiArrowPath className="text-[14px]" />
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12px] font-medium text-[#6323e6] dark:text-white whitespace-nowrap">
                                {formatDate(course.created_at)}
                              </span>
                              <span className="flex items-center justify-center w-7 h-7 rounded-full shrink-0 bg-[#F3EEFF] text-[#6323e6] dark:bg-[#6323e6] dark:text-white">
                                <HiDocumentPlus className="text-[14px]" />
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            </>
          )}

        </div>
      </>
    </StudentLayout>
  );
}