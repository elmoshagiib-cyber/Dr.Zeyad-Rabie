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
    <StudentLayout>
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
              bg-[#5800a9] dark:bg-[#b600d7]
            "
          >
            <div className="relative z-10 text-right">
              <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black text-white mb-1 sm:mb-1.5">
                <span className="max-md:hidden">الامتحانات</span><span className="pb-k md:hidden">الامتحـــانات</span>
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
            <h2 className="max-md:hidden text-base sm:text-lg md:text-xl lg:text-2xl font-black text-[#5800a9] dark:text-white mb-3.5 sm:mb-4"><KTitle text="سجل نتائج الامتحانات" /></h2>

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
                      { label: "امتحان اتحل", value: attempts.length, icon: <PiExamBold size={17} />, c: "#5800a9" },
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

            <div className="hidden md:block bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-2xl sm:rounded-3xl overflow-hidden">
              {attempts.length === 0 ? (
                <div className="py-10 sm:py-12 md:py-16 text-center">
                  <p className="text-xs sm:text-sm md:text-base text-gray-500 dark:text-gray-400 font-bold">لا توجد بيانات</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm md:text-sm lg:text-base">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-[#1A1A1A] text-gray-500 dark:text-gray-400">
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">#</th>
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">اسم الامتحان</th>
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">المحاولة</th>
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">الكورس</th>
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">عدد الأسئلة</th>
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">المحلولة</th>
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">الصحيحة</th>
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">الدرجة</th>
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">وقت البدء</th>
                          <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">وقت الانتهاء</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attempts
                          .slice((attemptsPage - 1) * attemptsPerPage, attemptsPage * attemptsPerPage)
                          .map((a, idx) => (
                            <tr key={a.id} className="border-t border-gray-100 dark:border-[#2A2A2A]">
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 font-bold text-[#5800a9] dark:text-white">
                                {(attemptsPage - 1) * attemptsPerPage + idx + 1}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 font-bold text-[#5800a9] dark:text-white whitespace-nowrap">
                                {a.examTitle}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-gray-600 dark:text-gray-300">
                                {a.attempt_number ?? "-"}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {a.courseTitle}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-gray-600 dark:text-gray-300">{a.totalQ}</td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-gray-600 dark:text-gray-300">
                                {a.answered_questions ?? "-"}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-gray-600 dark:text-gray-300">
                                {a.correct_answers ?? "-"}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 font-bold text-[#5800a9] dark:text-white">{a.score ?? "-"}</td>
                              
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {a.started_at ? new Date(a.started_at).toLocaleString("ar-EG-u-nu-latn") : "-"}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {a.completed_at
                                  ? new Date(a.completed_at).toLocaleString("ar-EG-u-nu-latn")
                                  : a.submitted_at
                                  ? new Date(a.submitted_at).toLocaleString("ar-EG-u-nu-latn")
                                  : "-"}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-3 sm:px-4 py-3.5 sm:py-4 border-t border-gray-100 dark:border-[#2A2A2A]">
                    <span className="text-[11px] sm:text-xs font-bold text-[#B348FE]">
                      {(attemptsPage - 1) * attemptsPerPage + 1} -{" "}
                      {Math.min(attemptsPage * attemptsPerPage, attempts.length)} من {attempts.length}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setAttemptsPage((p) => Math.max(1, p - 1))}
                        disabled={attemptsPage === 1}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40"
                      >
                        ‹
                      </button>
                      <span className="w-8 h-8 rounded-lg bg-[#B348FE] text-white flex items-center justify-center text-xs font-black">
                        {attemptsPage}
                      </span>
                      <button
                        onClick={() =>
                          setAttemptsPage((p) => (p * attemptsPerPage < attempts.length ? p + 1 : p))
                        }
                        disabled={attemptsPage * attemptsPerPage >= attempts.length}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40"
                      >
                        ›
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </StudentLayout>
  );
}