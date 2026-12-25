/** صفحة نوت الحصص: نفس نوت الفيديو من غير ما يفتح النوتة */
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import LessonNotes from "@/features/notebook/LessonNotes";
import { loadQuestions } from "@/features/notebook/askStore";
import { NbStyle } from "@/features/notebook/NbStyle";
import { openBook, useBook } from "@/features/notebook/store";

export function NotesPage() {
  const { user } = useApp();
  const navigate = useNavigate();
  const { ready } = useBook();
  useEffect(() => { if (user?.studentId) { openBook(user.studentId); loadQuestions(user.studentId); } }, [user?.studentId]);
  return (
    <StudentLayout>
      <div className="nb nb-pg mx-auto max-w-[1160px] pb-6">
        <h1 className="nb-h mb-6 text-[clamp(32px,3.2vw,44px)] font-black leading-[1.5] app:hidden max-md:hidden">نوت {kashida("الحصص", 1)}</h1>
        {ready ? <LessonNotes page onGo={() => {}} onAsks={() => navigate("/dashboard/questions")} /> : <div className="nb-card h-[190px] animate-pulse rounded-[28px]" />}
      </div>
      <NbStyle />
    </StudentLayout>
  );
}
