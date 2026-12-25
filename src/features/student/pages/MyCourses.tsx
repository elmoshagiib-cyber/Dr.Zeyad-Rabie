import { DeskCourses } from "@/features/student/desk/Pages";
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
    <StudentLayout title="كورساتي">
      <DeskCourses loading={loading} enrolled={enrolledCourses} browse={browseCourses} done={doneIds as any} />
      <div className="web:hidden md:hidden">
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
                <span className="pb-k md:hidden">كورســـاتي</span>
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
          {!loading && null}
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

            
            </>
          )}

        </div>
      </>
      </div>
    </StudentLayout>
  );
}