import { DeskHome } from "@/features/student/desk/Pages";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { Card, CardContent } from "@/components/ui/Card";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";

const WEEKDAYS_AR = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

export default function DashboardHomePage() {
  const navigate = useNavigate();
  const { user } = useApp();

  const [loading, setLoading] = useState(true);
  const [activeCoursesCount, setActiveCoursesCount] = useState(0);
  const [completedCoursesCount, setCompletedCoursesCount] = useState(0);
  const [lessonsCount, setLessonsCount] = useState({ done: 0, total: 0 });
  const [overallProgress, setOverallProgress] = useState(0);
  const [weeklyData, setWeeklyData] = useState<
    { day: string; current: number; previous: number }[]
  >([]);

  // ── إحصائيات إضافية ──────────────────────────
  const [videoWatchCount, setVideoWatchCount] = useState(0);
  const [totalWatchSeconds, setTotalWatchSeconds] = useState(0);
  const [examOpenCount, setExamOpenCount] = useState(0);
  const [examFinishCount, setExamFinishCount] = useState(0);
  const [examsAvailableCount, setExamsAvailableCount] = useState(0);
  const [avgExamScores, setAvgExamScores] = useState<{ day: string; score: number }[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      setLoading(true);

      const { data: student } = await supabase
        .from("students")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (!student) {
        setLoading(false);
        return;
      }

      const { data: studentCourses } = await supabase
        .from("student_courses")
        .select("id, course_id, active, expires_at")
        .eq("student_id", student.id);

      const courses = studentCourses || [];
      const now = new Date();
      const active = courses.filter(
        (c) => c.active && (!c.expires_at || new Date(c.expires_at) > now)
      );
      setActiveCoursesCount(active.length);

      const courseIds = courses.map((c) => c.course_id);

      let totalLessons = 0;
      let completedLessons = 0;
      let completedCoursesTemp = 0;

      if (courseIds.length > 0) {
        const { data: sections } = await supabase
          .from("course_sections")
          .select("id, course_id")
          .in("course_id", courseIds);

        const sectionIds = (sections || []).map((s: any) => s.id);

        const { data: lessons } = sectionIds.length
          ? await supabase
              .from("course_items_public")
              .select("id, section_id")
              .in("section_id", sectionIds)
              .eq("type", "video")
          : { data: [] as any[] };

        const lessonIds = (lessons || []).map((l: any) => l.id);

        const { data: progress } = lessonIds.length
          ? await supabase
              .from("lesson_progress")
              .select("lesson_id, is_completed, last_watched_at, watch_count, watched_seconds")
              .eq("student_id", student.id)
              .in("lesson_id", lessonIds)
          : { data: [] as any[] };

        totalLessons = (lessons || []).length;
        completedLessons = (progress || []).filter((p: any) => p.is_completed).length;

        courseIds.forEach((cid) => {
          const sIds = (sections || [])
            .filter((s: any) => s.course_id === cid)
            .map((s: any) => s.id);
          const cLessons = (lessons || []).filter((l: any) => sIds.includes(l.section_id));
          if (cLessons.length === 0) return;
          const cCompleted = cLessons.every((l: any) =>
            (progress || []).some((p: any) => p.lesson_id === l.id && p.is_completed)
          );
          if (cCompleted) completedCoursesTemp++;
        });

        const dayBuckets: Record<string, { current: number; previous: number }> = {};
        WEEKDAYS_AR.forEach((d) => (dayBuckets[d] = { current: 0, previous: 0 }));

        (progress || []).forEach((p: any) => {
          if (!p.last_watched_at) return;
          const date = new Date(p.last_watched_at);
          const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
          const dayName = WEEKDAYS_AR[date.getDay()];
          if (diffDays >= 0 && diffDays < 7) {
            dayBuckets[dayName].current += 1;
          } else if (diffDays >= 7 && diffDays < 14) {
            dayBuckets[dayName].previous += 1;
          }
        });

        setWeeklyData(
          WEEKDAYS_AR.map((d) => ({
            day: d,
            current: dayBuckets[d].current,
            previous: dayBuckets[d].previous,
          }))
        );

        // ── عدد مرات مشاهدة الفيديوهات + إجمالي مدة المشاهدة ──
        const totalWatchCount = (progress || []).reduce(
          (sum: number, p: any) => sum + (p.watch_count || 0),
          0
        );
        const totalSeconds = (progress || []).reduce(
          (sum: number, p: any) => sum + (p.watched_seconds || 0),
          0
        );
        setVideoWatchCount(totalWatchCount);
        setTotalWatchSeconds(totalSeconds);

        // ── عدد الاختبارات المتاحة في كورسات الطالب ──
        const { data: quizItems } = sectionIds.length
          ? await supabase
              .from("course_items_public")
              .select("id")
              .in("section_id", sectionIds)
              .eq("type", "quiz")
          : { data: [] as any[] };
        setExamsAvailableCount((quizItems || []).length);
      }

      // ── عدد مرات فتح الاختبارات ──
      const { count: opensCount } = await supabase
        .from("exam_opens")
        .select("id", { count: "exact", head: true })
        .eq("student_id", student.id);
      setExamOpenCount(opensCount || 0);

      // ── عدد الاختبارات المنتهية + متوسط النتائج اليومي ──
      const { data: examRows } = await supabase
        .from("exam_results")
        .select("percentage, submitted_at")
        .eq("student_id", student.id);
      setExamFinishCount((examRows || []).length);

      const scoreBuckets: Record<string, { sum: number; count: number }> = {};
      WEEKDAYS_AR.forEach((d) => (scoreBuckets[d] = { sum: 0, count: 0 }));
      (examRows || []).forEach((r: any) => {
        if (!r.submitted_at) return;
        const date = new Date(r.submitted_at);
        const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays < 7) {
          const dayName = WEEKDAYS_AR[date.getDay()];
          scoreBuckets[dayName].sum += Number(r.percentage) || 0;
          scoreBuckets[dayName].count += 1;
        }
      });
      setAvgExamScores(
        WEEKDAYS_AR.map((d) => ({
          day: d,
          score: scoreBuckets[d].count > 0 ? Math.round(scoreBuckets[d].sum / scoreBuckets[d].count) : 0,
        }))
      );

      setCompletedCoursesCount(completedCoursesTemp);
      setLessonsCount({ done: completedLessons, total: totalLessons });
      setOverallProgress(totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0);
      setLoading(false);
    };

    load();
  }, [user?.id]);

  const maxValue = Math.max(1, ...weeklyData.flatMap((d) => [d.current, d.previous]));

  const formatWatchTime = (totalSeconds: number): string => {
    if (!totalSeconds || totalSeconds <= 0) return "00:00";
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const pad = (n: number) => String(n).padStart(2, "0");
    return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
  };

  return (
    <StudentLayout>
      <DeskHome loading={loading} done={lessonsCount.done} total={lessonsCount.total} courses={activeCoursesCount} views={videoWatchCount} seconds={totalWatchSeconds} exams={examFinishCount} week={weeklyData as any} scores={avgExamScores as any} />
    </StudentLayout>
  );
}

function DonutStat({
  label,
  value,
  total,
  subLabel,
  fallbackPercent,
}: {
  label: string;
  value: number;
  total: number;
  subLabel: string;
  fallbackPercent?: number;
}) {
  const percent = total > 0 ? Math.round((value / total) * 100) : fallbackPercent ?? 0;
  const hasData = total > 0 || (fallbackPercent ?? 0) > 0;
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-2xl sm:rounded-3xl shadow-sm">
      <CardContent className="p-6 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-400 dark:text-gray-500 font-bold mb-1">
            {hasData ? "" : "بلا أبدأ"}
          </p>
          <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">{label}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 font-bold">{subLabel}</p>
          <p className="text-sm font-black text-gray-900 dark:text-white">
            {value} / {total}
          </p>
        </div>
        <div className="relative w-24 h-24 flex-shrink-0">
          <svg viewBox="0 0 100 100" className="w-24 h-24 -rotate-90">
            <circle cx="50" cy="50" r={radius} fill="none" stroke="#F2F2F3" strokeWidth="8" />
            {hasData && (
           <circle
  cx="50"
  cy="50"
  r={radius}
  fill="none"
  stroke="currentColor"
  strokeWidth="8"
  strokeLinecap="round"
  strokeDasharray={circumference}
  strokeDashoffset={offset}
  className="text-[#6323e6] dark:text-[#9b78ff]"
/>
            )}
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-black text-[#6323e6] dark:text-[#9b78ff]">{hasData ? `${percent}%` : "—"}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}