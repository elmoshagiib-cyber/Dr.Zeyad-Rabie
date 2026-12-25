/** أقسام لوحة المدرس: خمس أقسام على الجنب، وصفحات كل قسم فوق */
import { PiBellFill, PiBookOpenTextFill, PiChartBarFill, PiUsersThreeFill, PiWalletFill } from "react-icons/pi";
export type Page = { t: string; to: string };
export const SECTIONS: { t: string; I: typeof PiBellFill; pages: Page[] }[] = [
  { t: "الرئيسية", I: PiChartBarFill, pages: [{ t: "نظرة عامة", to: "/instructor" }, { t: "التقارير", to: "/instructor/reports" }] },
  { t: "الكورسات", I: PiBookOpenTextFill, pages: [{ t: "كورساتي", to: "/instructor/courses" }, { t: "كورس جديد", to: "/instructor/courses/create" }, { t: "الملفات", to: "/instructor/files" }, { t: "تصحيح الواجبات", to: "/instructor/submissions" }, { t: "متابعة المشاهدة", to: "/instructor/watch-progress" }] },
  { t: "الطلاب", I: PiUsersThreeFill, pages: [{ t: "كل الطلاب", to: "/instructor/students" }, { t: "أسئلة الطلاب", to: "/instructor/questions" }, { t: "الحضور", to: "/instructor/attendance" }, { t: "الأبطال", to: "/instructor/leaderboard" }, { t: "البطولة", to: "/instructor/forum" }] },
  { t: "الفلوس", I: PiWalletFill, pages: [{ t: "المحافظ", to: "/instructor/wallets" }, { t: "أكواد الاشتراك", to: "/instructor/subscription-codes" }, { t: "الاشتراكات", to: "/instructor/subscriptions" }] },
  { t: "الإشعارات", I: PiBellFill, pages: [{ t: "الإشعارات", to: "/instructor/notifications" }] },
];
/** أطول مسار مطابق، فصفحة تعديل طالب بتفضل منوّرة على «كل الطلاب» */
export function where(path: string) {
  let best = { s: 0, p: 0, n: -1 };
  SECTIONS.forEach((s, i) => s.pages.forEach((p, j) => { if ((path === p.to || (p.to !== "/instructor" && path.startsWith(p.to + "/"))) && p.to.length > best.n) best = { s: i, p: j, n: p.to.length }; }));
  return best;
}
