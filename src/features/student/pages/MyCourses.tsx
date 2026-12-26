import { DeskCourses } from "@/features/student/desk/Pages";
import { useNavigate } from "react-router-dom";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";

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
    </StudentLayout>
  );
}