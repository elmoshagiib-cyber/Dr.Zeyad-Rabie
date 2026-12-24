import { FileText, CheckCircle, Clock, Award } from "lucide-react";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { KTitle } from "@/components/ui/KTitle";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { useNavigate } from "react-router-dom";
import { dueLabel } from "@/lib/studentWork";
import { MSummary, MSecTitle, MEmpty, MTabs } from "@/components/mobile/MKit";
import { PiCheckCircleBold, PiHourglassMediumBold, PiChartLineUpBold, PiNotePencilBold, PiSealCheckFill, PiPaperPlaneTiltFill, PiClockCountdownFill, PiCaretLeftBold } from "react-icons/pi";

export function HomeworkPage() {
  const { user } = useApp();
  const navigate = useNavigate();

  const [homeworks, setHomeworks] = useState<any[]>([]);

  const [mShow, setMShow] = useState(10);
  const [mFilter, setMFilter] = useState<"all" | "not_submitted" | "submitted" | "corrected">("all");
  const [loading, setLoading] = useState(true);
  const [tablePage, setTablePage] = useState(1);
  const tablePerPage = 5;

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

  const submitted = homeworks.filter((h) => h.submitted).length;
  const pending = homeworks.filter((h) => !h.submitted).length;

  const gradedHomeworks = homeworks.filter(
    (h) => h.submission?.grade !== null && h.submission?.grade !== undefined
  );

  const averageGrade =
    gradedHomeworks.length > 0
      ? Math.round(
          gradedHomeworks.reduce((sum, h) => {
            const total = h.total_score || 100;
            return sum + (h.submission.grade / total) * 100;
          }, 0) / gradedHomeworks.length
        )
      : null;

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
          courses ( id, title )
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
              bg-[#6323e6] dark:bg-[#6323e6]
            "
          >
            <div className="relative z-10 text-right">
              <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black text-white mb-1 sm:mb-1.5">
                <span className="max-md:hidden">الواجبات</span><span className="pb-k md:hidden">الواجبـــات</span>
              </h1>
              <p className="text-white text-[11px] xs:text-xs sm:text-sm md:text-sm lg:text-base">
                متابعة وتسليم جميع الواجبات الدراسية
              </p>
            </div>

            <div data-sym="W" data-num="74"
              className="
                page-band-icon
                relative z-10 flex-shrink-0
                w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11
                rounded-xl sm:rounded-2xl
                bg-white/15
                flex items-center justify-center
              "
            >
              <FileText className="text-white w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>

          {/* الموبايل: ملخّص + فلتر + كروت */}
          <div className="flex flex-col gap-3 md:hidden">
            <MSummary
              stats={[
                { label: "اتسلّم", value: submitted, icon: <PiCheckCircleBold size={17} />, c: "#16A34A" },
                { label: "مستني تسليم", value: pending, icon: <PiHourglassMediumBold size={17} />, c: "#D97706" },
                { label: "متوسط درجاتك", value: averageGrade == null ? "—" : `${averageGrade}%`, icon: <PiChartLineUpBold size={17} />, c: "#6323e6" },
              ]}
            />
            {loading ? (
              [0, 1, 2].map((i) => <div key={i} className="pb-card h-[86px] animate-pulse rounded-[22px]" />)
            ) : homeworks.length === 0 ? (
              <MEmpty icon={<PiNotePencilBold size={30} />} title="مفيش واجبات دلوقتي" text="أول ما المستر ينزّل واجب في كورس انت مشترك فيه هتلاقيه هنا" cta="افتح كورساتي" to="/dashboard/courses" />
            ) : (
              <>
                <MTabs
                  value={mFilter}
                  onChange={(v) => { setMFilter(v); setMShow(10); }}
                  items={[
                    { v: "all", label: "الكل", n: homeworks.length },
                    { v: "not_submitted", label: "مستني تسليم", n: pending },
                    { v: "submitted", label: "اتسلّم", n: homeworks.filter((h) => getHomeworkStatus(h) === "submitted").length },
                    { v: "corrected", label: "اتصحّح", n: gradedHomeworks.length },
                  ]}
                />
                {(() => {
                  const rank = (h: any) => (getHomeworkStatus(h) === "not_submitted" ? 0 : 1);
                  const at = (h: any) => (h.due_date ? new Date(h.due_date).getTime() : Infinity);
                  const list = homeworks
                    .filter((h) => mFilter === "all" || getHomeworkStatus(h) === mFilter)
                    .sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 && at(a) !== at(b) ? at(a) - at(b) : 0));
                  return (
                    <>
                      <div className="mt-1"><MSecTitle text="سجل الواجبات" count={list.length} /></div>
                      {list.length === 0 && <p className="pb-muted py-8 text-center text-[13px] font-bold">مفيش واجبات هنا</p>}
                      {list.slice(0, mShow).map((hw: any) => {
                        const status = getHomeworkStatus(hw);
                        const hasGrade = status === "corrected";
                        const total = hw.total_score || 100;
                        const percent = hasGrade ? Math.round((hw.submission.grade / total) * 100) : null;
                        const meta =
                          status === "not_submitted"
                            ? { cls: "hw-s--todo", label: "مستني تسليم", Icon: PiClockCountdownFill }
                            : status === "submitted"
                            ? { cls: "hw-s--sent", label: "اتسلّم، مستني التصحيح", Icon: PiPaperPlaneTiltFill }
                            : { cls: "hw-s--done", label: "اتصحّح", Icon: PiSealCheckFill };
                        return (
                          <button
                            key={hw.id}
                            onClick={() => navigate(`/dashboard/homework/${hw.course_item_id}`)}
                            className={`pb-card ${meta.cls} relative flex w-full items-center gap-3 overflow-hidden rounded-[22px] p-3.5 text-right active:scale-[.98] transition-transform`}
                          >
                            <span className="hw-s-ico flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"><meta.Icon size={21} /></span>
                            <span className="min-w-0 flex-1">
                              <span className="pb-title line-clamp-2 block text-[14.5px] font-black leading-[1.5]">{hw.title}</span>
                              <span className="pb-muted mt-0.5 block truncate text-[12px] font-bold">{hw.courseTitle}</span>
                              <span className="mt-1.5 flex items-center gap-2 text-[11.5px] font-black">
                                <span className="hw-s-txt">{meta.label}</span>
                                {status === "not_submitted" && dueLabel(hw.due_date) && (
                                  <span className={`mw-due--${dueLabel(hw.due_date)!.tone}`}>· {dueLabel(hw.due_date)!.text}</span>
                                )}
                                {hw.submission?.submitted_at && (
                                  <span className="pb-muted font-bold">· {new Date(hw.submission.submitted_at).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" })}</span>
                                )}
                              </span>
                            </span>
                            {hasGrade ? (
                              <span className="flex shrink-0 flex-col items-center">
                                <span className="hw-grade text-[18px] font-black leading-none tabular-nums">{percent}%</span>
                                <span className="pb-muted mt-1 text-[10.5px] font-bold tabular-nums">{hw.submission.grade}/{total}</span>
                              </span>
                            ) : status === "not_submitted" ? (
                              <span className="ms-cta flex h-9 shrink-0 items-center gap-0.5 rounded-[12px] px-3 text-[12px] font-black text-white">حلّه <PiCaretLeftBold size={12} /></span>
                            ) : (
                              <PiCaretLeftBold size={16} className="pb-muted shrink-0" />
                            )}
                          </button>
                        );
                      })}
                      {mShow < list.length && (
                        <button onClick={() => setMShow((n) => n + 10)} className="pb-more h-11 rounded-[16px] text-[13.5px] font-black">
                          عرض المزيد
                        </button>
                      )}
                    </>
                  );
                })()}
              </>
            )}
            <style>{`
              .hw-s--todo { --hw: #B45309; } .hw-s--sent { --hw: #6323e6; } .hw-s--done { --hw: #16A34A; }
              html.dark .hw-s--sent { --hw: #EACD2C; } html.dark .hw-s--todo { --hw: #F59E0B; } html.dark .hw-s--done { --hw: #22C55E; }
              .hw-s-bar { background: var(--hw); }
              .hw-s-ico { color: #6323e6; background: #F2F2F3; } html.dark .hw-s-ico { color: #EACD2C; background: #1D1D21; }
              .hw-s-txt { color: var(--hw); }
              .hw-grade { color: #16A34A; } html.dark .hw-grade { color: #22C55E; }
            `}</style>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="max-md:hidden flex items-center justify-center py-16 sm:py-20">
              <div className="w-9 h-9 sm:w-10 sm:h-10 border-4 border-[#6323E6]/20 border-t-[#6323E6] rounded-full animate-spin" />
            </div>
          ) : homeworks.length === 0 ? (
            <div className="max-md:hidden bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-2xl sm:rounded-3xl p-6 sm:p-8 md:p-10 text-center">
              <FileText className="mx-auto text-gray-300 dark:text-gray-700 mb-4" size={36} />
              <h2 className="text-base sm:text-lg md:text-xl font-black text-[#6323e6] dark:text-white mb-2">لا توجد واجبات</h2>
              <p className="text-xs sm:text-sm md:text-base text-gray-500 dark:text-gray-400">لا توجد واجبات متاحة حالياً.</p>
            </div>
          ) : null}

          {/* سجل الواجبات - جدول تفصيلي زي صفحة تفاصيل الطالب */}
          {!loading && homeworks.length > 0 && (
            <div className="max-md:hidden mt-8 sm:mt-10">
              <h2 className="text-base sm:text-lg md:text-xl lg:text-2xl font-black text-[#6323e6] dark:text-white mb-3.5 sm:mb-4"><KTitle text="سجل الواجبات" /></h2>

              {/* الموبايل: كروت بدل الجدول */}
              <div className="flex flex-col gap-2.5 md:hidden">
                {homeworks.slice(0, mShow).map((hw: any) => {
                  const status = getHomeworkStatus(hw);
                  const hasGrade = hw.submission?.grade !== null && hw.submission?.grade !== undefined;
                  const total = hw.total_score || 100;
                  const percent = hasGrade ? Math.round((hw.submission.grade / total) * 100) : null;
                  return (
                    <button
                      key={hw.id}
                      onClick={() => navigate(`/dashboard/homework/${hw.course_item_id}`)}
                      className="pb-card w-full rounded-[20px] p-3.5 text-right"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="pb-title line-clamp-2 text-[14.5px] font-black leading-[1.45]">{hw.title}</p>
                          <p className="pb-muted mt-0.5 truncate text-[12px] font-bold">{hw.courseTitle}</p>
                        </div>
                        {hasGrade ? (
                          <span className="shrink-0 rounded-[12px] bg-[#6323e6] px-3 py-1.5 text-[14px] font-black text-white dark:bg-[#6D28D9]">{percent}%</span>
                        ) : null}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11.5px] font-black ${
                            status === "not_submitted"
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                              : status === "corrected"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                              : "pb-chip"
                          }`}
                        >
                          {status === "not_submitted" ? "لم يتم التسليم" : status === "submitted" ? "تم التسليم" : "تم التصحيح"}
                        </span>
                        {hasGrade && <span className="pb-chip rounded-full px-2.5 py-1 text-[11.5px] font-black">{hw.submission.grade} / {total}</span>}
                        {hw.submission?.submitted_at && (
                          <span className="pb-muted px-1 text-[11.5px] font-bold">
                            {new Date(hw.submission.submitted_at).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" })}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
                {mShow < homeworks.length && (
                  <button onClick={() => setMShow((n) => n + 10)} className="pb-more h-11 rounded-[16px] text-[13.5px] font-black">
                    عرض المزيد
                  </button>
                )}
              </div>

              <div className="hidden md:block bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-2xl sm:rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm md:text-sm lg:text-base">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-[#1A1A1A] text-gray-500 dark:text-gray-400">
                        <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">#</th>
                        <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">اسم الواجب</th>
                        <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">الكورس</th>
                        <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">الدرجة</th>
                        <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">النسبة</th>
                        <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">الحالة</th>
                        <th className="text-right font-bold px-3 sm:px-4 py-2.5 sm:py-3 whitespace-nowrap">تاريخ التسليم</th>
                      </tr>
                    </thead>
                    <tbody>
                      {homeworks
                        .slice((tablePage - 1) * tablePerPage, tablePage * tablePerPage)
                        .map((hw, idx) => {
                          const status = getHomeworkStatus(hw);
                          const hasGrade = hw.submission?.grade !== null && hw.submission?.grade !== undefined;
                          const total = hw.total_score || 100;
                          const percent = hasGrade ? Math.round((hw.submission.grade / total) * 100) : null;

                          return (
                            <tr key={hw.id} className="border-t border-gray-100 dark:border-[#2A2A2A]">
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 font-bold text-[#6323e6] dark:text-white">
                                {(tablePage - 1) * tablePerPage + idx + 1}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 font-bold text-[#6323e6] dark:text-white whitespace-nowrap">
                                {hw.title}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {hw.courseTitle}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 font-bold text-[#6323e6] dark:text-white">
                                {hasGrade ? `${hw.submission.grade} / ${total}` : "-"}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3">
                                {hasGrade ? (
                                  <span className="font-black text-[#7B4BF2]">{percent}%</span>
                                ) : (
                                  "-"
                                )}
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3">
                                <span
                                  className={`px-2 py-1 rounded-lg text-[10px] sm:text-xs font-black whitespace-nowrap border ${
                                    status === "not_submitted"
                                      ? "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900"
                                      : status === "submitted"
                                      ? "bg-[#F3EEFF] dark:bg-[#1E103D] text-[#7B4BF2] border-[#E4D8FF] dark:border-[#2A2A2A]"
                                      : "bg-[#F3EEFF] dark:bg-[#1E103D] text-[#7B4BF2] border-[#E4D8FF] dark:border-[#2A2A2A]"
                                  }`}
                                >
                                  {status === "not_submitted" && "لم يتم التسليم"}
                                  {status === "submitted" && "تم التسليم"}
                                  {status === "corrected" && "تم التصحيح"}
                                </span>
                              </td>
                              <td className="px-3 sm:px-4 py-2.5 sm:py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {hw.submission?.submitted_at
                                  ? new Date(hw.submission.submitted_at).toLocaleString("ar-EG-u-nu-latn")
                                  : "-"}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-3 sm:px-4 py-3.5 sm:py-4 border-t border-gray-100 dark:border-[#2A2A2A]">
                  <span className="text-[11px] sm:text-xs font-bold text-[#7B4BF2]">
                    {(tablePage - 1) * tablePerPage + 1} -{" "}
                    {Math.min(tablePage * tablePerPage, homeworks.length)} من {homeworks.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                      disabled={tablePage === 1}
                      className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40"
                    >
                      ‹
                    </button>
                    <span className="w-8 h-8 rounded-lg bg-[#6323E6] text-white flex items-center justify-center text-xs font-black">
                      {tablePage}
                    </span>
                    <button
                      onClick={() =>
                        setTablePage((p) => (p * tablePerPage < homeworks.length ? p + 1 : p))
                      }
                      disabled={tablePage * tablePerPage >= homeworks.length}
                      className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40"
                    >
                      ›
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </StudentLayout>
  );
}