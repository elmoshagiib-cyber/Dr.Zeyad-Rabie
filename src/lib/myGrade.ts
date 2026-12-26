/** صف الطالب المسجّل: كل اللي بيتعرض عليه من كورسات بيبقى تبع الصف ده بس. فاضي للزائر والمستر */
import { useApp } from "@/context/AppContext";
export const useMyGrade = () => { const { user } = useApp(); return user?.role === "student" ? user.grade || null : null; };
export const gradeUrl = (g: string) => `/grade/${encodeURIComponent(g)}`;
