import { DeskHomework } from "@/features/student/desk/Pages";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { warmHw } from "@/features/student/homework/load";

export function HomeworkPage() {
  const { user } = useApp();

  const [homeworks, setHomeworks] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.studentId) {
      loadHomeworks();
    }
  }, [user]);

  const getHomeworkStatus = (hw: any) => {
    const hasSubmission = hw.submitted;
    const hasGrade = hw.submission?.grade !== null && hw.submission?.grade !== undefined;

    if (!hasSubmission) return "not_submitted";
    if (hasGrade) return "corrected";
    return "submitted";
  };

  const loadHomeworks = async () => {
    if (!user?.studentId) return;

    setLoading(true);

    const { data: enrollments } = await supabase
      .from("student_courses")
      .select("course_id")
      .eq("student_id", user.studentId);

    if (!enrollments || enrollments.length === 0) {
      setHomeworks([]);
      setLoading(false);
      return;
    }

    const courseIds = enrollments.map((c) => c.course_id);

    const { data: homeworksData } = await supabase
      .from("homeworks")
      .select(`
        *,
        course_sections (
          id,
          course_id,
          courses ( id, title, thumbnail )
        )
      `)
      .in("course_id", courseIds);

    if (!homeworksData || homeworksData.length === 0) {
      setHomeworks([]);
      setLoading(false);
      return;
    }

    const itemIds = homeworksData.map((hw: any) => hw.course_item_id).filter(Boolean);

    let validItemIds = new Set<string>();

    if (itemIds.length > 0) {
      const { data: validItems } = await supabase
        .from("course_items")
        .select("id")
        .in("id", itemIds)
        .eq("type", "homework");

      validItemIds = new Set((validItems || []).map((i: any) => i.id));
    }

    const validHomeworks = homeworksData.filter((hw: any) => validItemIds.has(hw.course_item_id));

    const { data: submissions } = await supabase
      .from("homework_submissions")
      .select("*")
      .eq("student_id", user.studentId);

    const submissionsMap =
      submissions?.reduce((acc, item) => {
        acc[item.homework_id] = item;
        return acc;
      }, {} as any) || {};

    const finalHomeworks = validHomeworks.map((hw) => ({
      ...hw,
      submitted: !!submissionsMap[hw.id],
      submission: submissionsMap[hw.id],
      courseTitle: hw.course_sections?.courses?.title || "-",
    }));

    finalHomeworks.sort(
      (a, b) =>
        new Date(b.submission?.submitted_at || b.created_at || 0).getTime() -
        new Date(a.submission?.submitted_at || a.created_at || 0).getTime()
    );

    setHomeworks(finalHomeworks);
    setLoading(false);
    // صفحة الواجب نفسها بتتجهّز من دلوقتي، فبتفتح من غير تحميل
    const todo = finalHomeworks.filter((h) => !h.submitted), rest = finalHomeworks.filter((h) => h.submitted);
    warmHw([...todo, ...rest].map((h) => String(h.course_item_id)), user.studentId);
  };

  return (
    <StudentLayout title="الواجبات">
      <DeskHomework loading={loading} list={homeworks} state={getHomeworkStatus as any} />
    </StudentLayout>
  );
}