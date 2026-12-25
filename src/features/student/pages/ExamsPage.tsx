import { DeskExams } from "@/features/student/desk/Pages";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { KTitle } from "@/components/ui/KTitle";
import { ClipboardList } from "lucide-react";
import { MSummary, MSecTitle, MRing, MEmpty, MWorkList } from "@/components/mobile/MKit";
import { activeCourseIds, byDue, pendingExams, type WorkItem } from "@/lib/studentWork";
import { PiExamBold, PiChartLineUpBold, PiTrophyBold, PiClipboardTextBold, PiCalendarBlankBold, PiArrowCounterClockwiseBold, PiCheckBold } from "react-icons/pi";

export function ExamsPage() {
  const navigate = useNavigate();

  const [exams, setExams] = useState<any[]>([]);

  const [mShow, setMShow] = useState(10);
  const [todo, setTodo] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [attemptsPage, setAttemptsPage] = useState(1);
  const attemptsPerPage = 5;

  useEffect(() => {
    loadExams();
  }, []);

  const loadExams = async () => {
    try {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data: student, error: studentError } = await supabase
        .from("students")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (studentError || !student) {
        console.error("Error loading student:", studentError);
        setLoading(false);
        return;
      }

      activeCourseIds(student.id).then((ids) => pendingExams(student.id, ids)).then((l) => setTodo(l.sort(byDue))).catch(() => setTodo([]));

      const { data: examsData, error: examsError } = await supabase
        .from("course_items")
        .select(`
          id,
          title,
          section_id,
          course_sections (
            id,
            course_id,
            courses ( id, title )
          ),
          exams(
            id,
            title,
            duration,
            passing_grade,
            exam_questions(id)
          )
        `)
        .eq("type", "quiz");

      if (examsError) {
        console.error("Error loading exams:", examsError);
        setLoading(false);
        return;
      }

      const { data: results, error: resultsError } = await supabase
        .from("exam_results")
        .select("*")
        .eq("student_id", student.id);

      if (resultsError) {
        console.error("Error loading results:", resultsError);
      }

      const finalData = (examsData || [])
        .map((item: any) => {
          const exam = Array.isArray(item.exams) ? item.exams[0] : item.exams;
          if (!exam) return null;

          const result =
            results?.find((r: any) => String(r.exam_id) === String(exam.id)) || null;

          return {
            ...exam,
            lessonTitle: item.title,
            courseTitle: item.course_sections?.courses?.title || "-",
            result,
          };
        })
        .filter(Boolean);

      setExams(finalData);

      const attemptsWithTitles = (results || []).map((r: any) => {
        const examMatch = finalData.find((e: any) => String(e.id) === String(r.exam_id));
        return {
          ...r,
          examTitle: examMatch?.title || `امتحان #${r.exam_id}`,
          courseTitle: examMatch?.courseTitle || "-",
          totalQ: r.total_questions || examMatch?.exam_questions?.length || 0,
        };
      });

      attemptsWithTitles.sort(
        (a: any, b: any) =>
          new Date(b.submitted_at || 0).getTime() - new Date(a.submitted_at || 0).getTime()
      );

      setAttempts(attemptsWithTitles);
    } catch (error) {
      console.error("Unexpected error loading exams:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <StudentLayout title="الامتحانات">
      <DeskExams loading={loading} todo={todo} attempts={attempts} />
      <div className="web:hidden md:hidden">
      <main className="flex-1 md:overflow-y-auto">
        <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-8">
          {/* Header */}
          <div
           className="
              page-band
              relative overflow-hidden
              mb-6 sm:mb-8
              rounded-2xl sm:rounded-3xl
              px-4 sm:px-6 md:px-8
              py-5 sm:py-6 md:py-7
              flex items-center justify-between gap-4
              bg-[#6323e6] dark:bg-[#6323e6]
            "
          >
            <div className="relative z-10 text-right">
              <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black text-white mb-1 sm:mb-1.5">
                <span className="pb-k md:hidden">الامتحـــانات</span>
              </h1>
              <p className="text-white text-[11px] xs:text-xs sm:text-sm md:text-sm lg:text-base">
                جميع الاختبارات والنتائج الخاصة بك
              </p>
            </div>

            <div data-sym="Es" data-num="99"
              className="
                page-band-icon
                relative z-10 flex-shrink-0
                w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11
                rounded-xl sm:rounded-2xl
                bg-white/15
                flex items-center justify-center
              "
            >
              <ClipboardList className="text-white w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>


          {/* سجل محاولات الامتحانات */}
          <div className="md:mt-8 lg:mt-10">
            

            {/* الموبايل: ملخّص + كروت بدايرة النسبة */}
            {(() => {
              const pct = (a: any) => (a.percentage != null ? Math.round(Number(a.percentage)) : a.totalQ ? Math.round(((Number(a.correct_answers) || 0) / a.totalQ) * 100) : a.score != null ? Math.round(Number(a.score)) : null);
              const ps = attempts.map(pct).filter((x): x is number => x != null);
              const avg = ps.length ? Math.round(ps.reduce((x, y) => x + y, 0) / ps.length) : null;
              const best = ps.length ? Math.max(...ps) : null;
              return (
                <div className="flex flex-col gap-3 md:hidden">
                  <MSummary
                    stats={[
                      { label: "امتحان اتحل", value: attempts.length, icon: <PiExamBold size={17} />, c: "#6323e6" },
                      { label: "متوسط درجاتك", value: avg == null ? "—" : `${avg}%`, icon: <PiChartLineUpBold size={17} />, c: "#0891B2" },
                      { label: "أعلى درجة", value: best == null ? "—" : `${best}%`, icon: <PiTrophyBold size={17} />, c: "#CA8A04" },
                    ]}
                  />
                  {todo.length > 0 && (
                    <div className="mt-1">
                      <MSecTitle text="امتحانات مستنياك" count={todo.length} />
                      <MWorkList items={todo} />
                    </div>
                  )}
                  <div className="mt-1"><MSecTitle text="سجل النتائج" count={attempts.length} /></div>
                  {loading ? (
                    [0, 1, 2].map((i) => <div key={i} className="pb-card h-[92px] animate-pulse rounded-[22px]" />)
                  ) : attempts.length === 0 ? (
                    <MEmpty icon={<PiClipboardTextBold size={30} />} title="لسه مفيش امتحانات اتحلت" text="الامتحانات بتلاقيها جوه دروس الكورس، أول ما تحل واحد نتيجتك هتظهر هنا" cta="افتح كورساتي" to="/dashboard/courses" />
                  ) : (
                    <>
                      {attempts.slice(0, mShow).map((a: any) => {
                        const p = pct(a);
                        const d = a.completed_at || a.submitted_at || a.started_at;
                        return (
                          <div key={a.id} className="pb-card flex items-center gap-3 rounded-[22px] p-3.5">
                            <div className="min-w-0 flex-1">
                              <p className="pb-title line-clamp-2 text-[14.5px] font-black leading-[1.5]">{a.examTitle}</p>
                              <p className="pb-muted mt-0.5 truncate text-[12px] font-bold">{a.courseTitle}</p>
                              <div className="pb-muted mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-bold">
                                <span className="flex items-center gap-1 whitespace-nowrap"><PiCheckBold size={12} /> {a.correct_answers ?? 0} من {a.totalQ}</span>
                                <span className="flex items-center gap-1 whitespace-nowrap"><PiArrowCounterClockwiseBold size={12} /> محاولة {a.attempt_number ?? 1}</span>
                                {d && <span className="flex items-center gap-1 whitespace-nowrap"><PiCalendarBlankBold size={12} /> {new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" })}</span>}
                              </div>
                            </div>
                            <MRing value={p} size={54} />
                          </div>
                        );
                      })}
                      {mShow < attempts.length && (
                        <button onClick={() => setMShow((n) => n + 10)} className="pb-more h-11 rounded-[16px] text-[13.5px] font-black">
                          عرض المزيد
                        </button>
                      )}
                    </>
                  )}
                </div>
              );
            })()}

            
          </div>
        </div>
      </main>
      </div>
    </StudentLayout>
  );
}