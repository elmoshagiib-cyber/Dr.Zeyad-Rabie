import { DeskHomework } from "@/features/student/desk/Pages";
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
    <StudentLayout title="الواجبات">
      <DeskHomework loading={loading} list={homeworks} state={getHomeworkStatus as any} />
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
                <span className="pb-k md:hidden">الواجبـــات</span>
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
          {loading ? null : homeworks.length === 0 ? null : null}

          {/* سجل الواجبات - جدول تفصيلي زي صفحة تفاصيل الطالب */}
          {!loading && homeworks.length > 0 && null}
        </div>
      </main>
      </div>
    </StudentLayout>
  );
}