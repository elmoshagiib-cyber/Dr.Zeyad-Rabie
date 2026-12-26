/** صفحات لوحة المستر بترتيب الاستعمال، وكل مجموعة بينها وبين اللي بعدها مسافة */
import { PiBellFill, PiBookOpenTextFill, PiBroadcastFill, PiCalendarCheckFill, PiChalkboardTeacherFill, PiChartBarFill, PiFolderOpenFill, PiGaugeFill, PiKeyFill, PiMonitorPlayFill, PiNotePencilFill, PiReceiptFill, PiTimerFill, PiSwordFill, PiTrophyFill, PiUsersThreeFill, PiWalletFill } from "react-icons/pi";
export type Page = { t: string; s?: string; to: string; I: typeof PiBellFill; gap?: boolean };
export const PAGES: Page[] = [
  { t: "الرئيسية", to: "/instructor", I: PiGaugeFill },
  { t: "الطلاب", to: "/instructor/students", I: PiUsersThreeFill, gap: true },
  { t: "أسئلة الطلاب", s: "الأسئلة", to: "/instructor/questions", I: PiChalkboardTeacherFill },
  { t: "الحضور", to: "/instructor/attendance", I: PiCalendarCheckFill },
  { t: "سؤال في دقيقة", s: "سؤال اليوم", to: "/instructor/daily", I: PiTimerFill },
  { t: "البث المباشر", s: "مباشر", to: "/instructor/live", I: PiBroadcastFill },
  { t: "الكورسات", to: "/instructor/courses", I: PiBookOpenTextFill, gap: true },
  { t: "متابعة المشاهدة", s: "المشاهدة", to: "/instructor/watch-progress", I: PiMonitorPlayFill },
  { t: "تصحيح الواجبات", s: "التصحيح", to: "/instructor/submissions", I: PiNotePencilFill },
  { t: "الملفات", to: "/instructor/files", I: PiFolderOpenFill },
  { t: "المحافظ", to: "/instructor/wallets", I: PiWalletFill, gap: true },
  { t: "أكواد الاشتراك", s: "الأكواد", to: "/instructor/subscription-codes", I: PiKeyFill },
  { t: "الاشتراكات", to: "/instructor/subscriptions", I: PiReceiptFill },
  { t: "التقارير", to: "/instructor/reports", I: PiChartBarFill },
  { t: "البطولة", to: "/instructor/forum", I: PiSwordFill, gap: true },
  { t: "الأبطال", to: "/instructor/leaderboard", I: PiTrophyFill },
  { t: "الإشعارات", to: "/instructor/notifications", I: PiBellFill },
];
/** أطول مسار مطابق، فصفحة تعديل طالب بتفضل منوّرة على «الطلاب» */
export const where = (path: string) => PAGES.filter((p) => path === p.to || (p.to !== "/instructor" && path.startsWith(p.to + "/"))).sort((a, b) => b.to.length - a.to.length)[0]?.to;
