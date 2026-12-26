/** صفحة أسئلتي: سؤال عام للمستر، والرد عليه */
import StudentLayout from "@/features/student/layout/StudentLayout";
import GeneralAsks from "@/features/asks/GeneralAsks";

export function QuestionsPage() {
  return <StudentLayout title="أسئلتي"><div className="dk-in"><GeneralAsks /></div></StudentLayout>;
}
