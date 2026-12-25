/** الأبطال: ترتيب الصف، ومستوى الطالب، وشاراته */
import StudentLayout from "@/features/student/layout/StudentLayout";
import { DeskForum } from "@/features/student/desk/Pages";
import { Champs } from "@/features/champions/Champs";

export function LeaderboardPage() {
  return <StudentLayout title="الأبطال"><Champs soon={<DeskForum />} /></StudentLayout>;
}
