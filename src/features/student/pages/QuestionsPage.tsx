/** صفحة أسئلتي: السؤال وتحته رد المستر */
import StudentLayout from "@/features/student/layout/StudentLayout";
import { kashida } from "@/components/ui/KTitle";
import Asks from "@/features/notebook/Asks";
import { NbStyle } from "@/features/notebook/NbStyle";

export function QuestionsPage() {
  return (
    <StudentLayout>
      <div className="nb nb-pg mx-auto max-w-[1160px] pb-6">
        <h1 className="nb-h mb-6 text-[clamp(32px,3.2vw,44px)] font-black leading-[1.5] app:hidden max-md:hidden">{kashida("أسئلتي", 1)}</h1>
        <Asks page onGo={() => {}} />
      </div>
      <NbStyle />
    </StudentLayout>
  );
}
