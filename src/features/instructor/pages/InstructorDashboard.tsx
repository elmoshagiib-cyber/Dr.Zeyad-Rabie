import { HeaderDoodles } from "@/components/ui/ChemDoodles";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import CountUp from "react-countup";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  Star,
  BarChart2,
  Bell,
  Users,
  ClipboardList,
  PlusCircle,
  GraduationCap,
  Monitor,
  Building2,
  BookOpen,
  QrCode,
  Eye,
  ArrowLeft,
  CalendarRange,
  CalendarDays,
  CalendarClock,
  History,
  Clock,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Phone,
  MessageCircleQuestion,
} from "lucide-react";
import { useOpenQuestions } from "@/features/instructor/layout/openQuestions";

function formatDateEn(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "-";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatTimeEn(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "-";
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "م" : "ص";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
}

export function InstructorDashboard() {
  const navigate = useNavigate();
  const waiting = useOpenQuestions();
  const { user } = useApp();
  const [activeTab, setActiveTab] = useState<"overview" | "students" | "analytics">("overview");

  const [courses, setCourses]             = useState<any[]>([]);
  const [students, setStudents]           = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [homeworks, setHomeworks] = useState<any[]>([]);
const [exams, setExams] = useState<any[]>([]);
  const [studentCourses, setStudentCourses] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [verifiedPayments, setVerifiedPayments] = useState<any[]>([]);
  const [sidebarOpen, setSidebarOpen]     = useState(false);
  const [loading, setLoading]             = useState(true);

  useEffect(() => {
    loadData();
    const channel = supabase
      .channel("dashboard-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "students" },      () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "courses" },       () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "exams" },         () => loadData())
      .on("postgres_changes", { event: "*", schema: "public", table: "student_courses" },() => loadData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const loadData = async () => {
    setLoading(true);
const [
  coursesRes,
  studentsRes,
  notificationsRes,
  studentCoursesRes,
  homeworksRes,
  examsRes,
  visitsRes,
  verifiedPaymentsRes,
] = await Promise.all([

  supabase
    .from("courses")
    .select("*")
    .eq("teacher_id", user?.id)
    .order("created_at", { ascending: false }),

  supabase
    .from("students")
    .select("*")
    .order("created_at", { ascending: false }),

supabase
  .from("notifications")
  .select("*")
  .order("created_at", { ascending: false }),

  supabase
    .from("student_courses")
    .select("*"),

    supabase
  .from("homeworks")
  .select("title, created_at")
  .order("created_at", { ascending: false }),

supabase
  .from("exams")
  .select("title, created_at")
  .order("created_at", { ascending: false }),

  supabase
    .from("site_visits")
    .select("visitor_id, created_at")
    .order("created_at", { ascending: false })
    .limit(50000),

  supabase
    .from("subscription_payments")
    .select("id, course_id, student_id, subscription_end_date, amount")
    .eq("payment_status", "verified"),

]);

    setCourses(coursesRes.data || []);
    setStudents(studentsRes.data || []);
    setNotifications(notificationsRes.data || []);
    setHomeworks(homeworksRes.data || []);
setExams(examsRes.data || []);
setVisits(visitsRes.data || []);
    setStudentCourses(studentCoursesRes.data || []);
    setVerifiedPayments(verifiedPaymentsRes.data || []);
    setLoading(false);


  };

  // ── Derived ─────────────────────────────────────────────────────────────────
  const activeCourses = courses.filter(
  (c) => c.is_published
);
  const totalStudents      = students.length;
  const totalCourses       = courses.length;
  const totalNotifications = notifications.length;
  const totalSubscriptions = verifiedPayments.length;
  const recentStudents     = students.slice(0, 10);
 const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = startOfDay(new Date());
  const yesterdayStart = new Date(today); yesterdayStart.setDate(today.getDate() - 1);
  const weekStart = new Date(today); weekStart.setDate(today.getDate() - today.getDay());
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const yearStart = new Date(today.getFullYear(), 0, 1);

  const inRange = (start: Date, end?: Date) =>
    visits.filter((v) => {
      const t = new Date(v.created_at);
      return t >= start && (!end || t < end);
    });

  const uniqueCount = (arr: any[]) => new Set(arr.map((v) => v.visitor_id)).size;

  const visitStats = {
    today:     { total: inRange(today).length,          unique: uniqueCount(inRange(today)) },
    yesterday: { total: inRange(yesterdayStart, today).length, unique: uniqueCount(inRange(yesterdayStart, today)) },
    week:      { total: inRange(weekStart).length,       unique: uniqueCount(inRange(weekStart)) },
    month:     { total: inRange(monthStart).length,       unique: uniqueCount(inRange(monthStart)) },
    year:      { total: inRange(yearStart).length,        unique: uniqueCount(inRange(yearStart)) },
  };

  // الشهر والأسبوع السابقين — لحساب نسب التغيير الحقيقية
  const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevWeekStart = new Date(weekStart); prevWeekStart.setDate(weekStart.getDate() - 7);

  const prevMonthTotal = inRange(prevMonthStart, monthStart).length;
  const prevWeekTotal = inRange(prevWeekStart, weekStart).length;

  const calcChange = (current: number, previous: number) => {
    if (previous > 0) return Math.round(((current - previous) / previous) * 100);
    return current > 0 ? 100 : 0;
  };

  const changeVsYesterday = calcChange(visitStats.today.total, visitStats.yesterday.total);
  const changeMonthVsPrev = calcChange(visitStats.month.total, prevMonthTotal);
  const changeWeekVsPrev = calcChange(visitStats.week.total, prevWeekTotal);

  const last7DaysVisits = Array.from({ length: 7 }).map((_, i) => {
    const day = new Date(today); day.setDate(day.getDate() - (6 - i));
    const nextDay = new Date(day); nextDay.setDate(day.getDate() + 1);
    const dayVisits = inRange(day, nextDay);
    return {
      day: `${day.toLocaleDateString("ar-EG", { weekday: "short" })} ${formatDateEn(day.toISOString()).slice(0, 5)}`,
      إجمالي: dayVisits.length,
      فريد: uniqueCount(dayVisits),
    };
  });
  const nowDate = new Date();
  const in7Days = new Date(nowDate);
  in7Days.setDate(nowDate.getDate() + 7);

  const expiringSoon = verifiedPayments
    .filter(
      (p) =>
        p.subscription_end_date &&
        new Date(p.subscription_end_date) >= nowDate &&
        new Date(p.subscription_end_date) <= in7Days
    )
    .map((p) => {
      const st = students.find((s) => s.id === p.student_id);
      const co = courses.find((c) => c.id === p.course_id);
      const daysLeft = Math.ceil(
        (new Date(p.subscription_end_date).getTime() - nowDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      return {
        ...p,
        studentName: st?.full_name || "طالب غير معروف",
        studentPhone: st?.phone || "",
        courseTitle: co?.title || "-",
        daysLeft,
      };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const courseStudentsMap = new Map<string, number>();
  studentCourses.forEach((item) => {
    courseStudentsMap.set(item.course_id, (courseStudentsMap.get(item.course_id) || 0) + 1);
  });

  const performanceData = courses.map((course) => ({
    course:     course.title,
    completion: 100,
    students:   courseStudentsMap.get(course.id) || 0,
    rating:     5,
    revenue:    course.price
      ? course.price * studentCourses.filter((s) => s.course_id === course.id).length
      : 0,
  }));

const recentActivities = [
...notifications.map((n) => ({
  title: "تم إرسال إشعار",
  description: n.title,
  time: n.created_at,
  color: "bg-violet-500",
})),

  ...courses.map((c) => ({
    title: "تم إنشاء كورس",
    description: c.title,
    time: c.created_at,
    color: "bg-purple-500",
  })),

  ...homeworks.map((h) => ({
    title: "تم إضافة واجب",
    description: h.title,
    time: h.created_at,
    color: "bg-orange-500",
  })),

  ...exams.map((e) => ({
    title: "تم إنشاء امتحان",
    description: e.title,
    time: e.created_at,
    color: "bg-emerald-500",
  })),
]
  .sort(
    (a, b) =>
      new Date(b.time).getTime() -
      new Date(a.time).getTime()
  )
  .slice(0, 6)
  .map((item) => ({
    ...item,
    time: formatDateEn(item.time),
  }));

  const analyticsData = [
    { day: "السبت",    students: 12 },
    { day: "الأحد",   students: 18 },
    { day: "الإثنين", students: 22 },
    { day: "الثلاثاء",students: 16 },
    { day: "الأربعاء",students: 28 },
    { day: "الخميس",  students: 25 },
    { day: "الجمعة",  students: 20 },
  ];

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "🌤 صباح الخير";
    if (h < 18) return "☀️ مساء الخير";
    return "🌙 مساء الخير";
  })();

 const overviewCards = [
  {
    title: "إجمالي الطلاب",
    value: totalStudents,
    subtitle: "إجمالي الطلاب المسجلين",
    icon: Users,
    color: "bg-purple-50 text-purple-600",
  },

  {
    title: "طلاب السنتر",
    value: students.filter((s) => s.type === "center").length,
    subtitle: "طلاب داخل السنتر",
    icon: Building2,
    color: "bg-sky-50 text-sky-600",
  },

  {
    title: "طلاب الأونلاين",
    value: students.filter((s) => s.type === "online").length,
    subtitle: "طلاب المنصة",
    icon: Monitor,
    color: "bg-cyan-50 text-cyan-600",
  },

  {
    title: "الكورسات النشطة",
    value: activeCourses.length,
    subtitle: "الكورسات المنشورة",
    icon: BookOpen,
    color: "bg-emerald-50 text-emerald-600",
  },

  {
    title: "الاشعارات",
    value: totalNotifications,
    subtitle: "الاشعارات الحالية",
    icon: Bell,
    color: "bg-pink-50 text-pink-600",
  },

  {
    title: "الاشتراكات",
    value: totalSubscriptions,
    subtitle: "إجمالي التسجيلات",
    icon: GraduationCap,
    color: "bg-green-50 text-green-600",
  },
];

const quickActions = [
  {
    title: "إنشاء كورس",
    subtitle: "أضف كورس جديد",
    icon: PlusCircle,
    color: "from-purple-500 to-cyan-500",
    path: "/instructor/courses/create",
  },

  {
    title: "كورساتي",
    subtitle: "إدارة الكورسات",
    icon: BookOpen,
    color: "from-emerald-500 to-teal-500",
    path: "/instructor/courses",
  },

  {
    title: "الطلاب",
    subtitle: "إدارة الطلاب",
    icon: Users,
    color: "from-pink-500 to-rose-500",
    path: "/instructor/students",
  },



  {
    title: "تسليمات الطلاب",
    subtitle: "مراجعة الواجبات",
    icon: GraduationCap,
    color: "from-orange-500 to-amber-500",
    path: "/instructor/submissions",
  },

  {
    title: "الإشعارات",
    subtitle: "إرسال إشعار",
    icon: Bell,
    color: "from-sky-500 to-cyan-600",
    path: "/instructor/notifications",
  },
];

  // ── Loading skeleton ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f7fb] p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="h-28 sm:h-36 rounded-2xl sm:rounded-3xl bg-slate-200 animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 sm:h-36 rounded-2xl sm:rounded-3xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <DashboardLayout type="instructor" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}>

      {/* ── Hero header ── */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative overflow-hidden rounded-[24px] sm:rounded-[28px] bg-gradient-to-r from-[#4E18BF] to-[#7A45F0] px-4 sm:px-6 lg:px-8 py-5 sm:py-6 text-white shadow-lg mb-6"
      >
          <HeaderDoodles />
        <div className="absolute -left-20 -top-20 w-64 h-64 rounded-full bg-white/10 blur-[100px]" />
        <div className="absolute -right-20 bottom-0 w-56 h-56 rounded-full bg-white/10 blur-[100px]" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white/10 backdrop-blur border border-white/10 flex items-center justify-center flex-shrink-0">
            <BarChart2 className="text-amber-400" size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black"> نظره عامه </h1>
            <p className="text-white/60 text-xs sm:text-sm mt-0.5">{greeting}، {user?.name}</p>
          </div>
        </div>
      </motion.div>

      <div className="space-y-4 sm:space-y-6">
        {waiting > 0 && <button type="button" onClick={() => navigate("/instructor/questions")} className="flex w-full items-center gap-3.5 rounded-[22px] bg-[#EACD2C] p-4 text-right text-[#17112B]"><MessageCircleQuestion size={26} className="shrink-0" /><b className="min-w-0 flex-1 text-[16px] font-black leading-[1.6]">{waiting === 1 ? "سؤال واحد مستني ردك" : waiting === 2 ? "سؤالين مستنيين ردك" : `${waiting} ${waiting <= 10 ? "أسئلة مستنية" : "سؤال مستني"} ردك`}</b><span className="rounded-full bg-[#17112B] px-5 text-[14px] font-black leading-[2.7] text-white">رد عليهم</span></button>}

        {/* ── Visitors stats ── */}
        <Card className="bg-white border border-slate-100 rounded-2xl sm:rounded-3xl shadow-sm overflow-hidden">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6 pb-4 sm:pb-5 border-b border-slate-100">
              <div className="text-right">
                <h2 className="text-lg sm:text-xl font-black text-slate-900">إحصائيات الزوار</h2>
                <p className="text-slate-400 text-xs mt-0.5">تتبع حركة الزوار الحقيقية على المنصة</p>
              </div>
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                <BarChart2 className="text-indigo-600" size={18} />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 mb-6">
              {[
                {
                  label: "اليوم",
                  data: visitStats.today,
                  accent: "border-t-purple-500",
                  iconBg: "bg-purple-50 text-purple-600",
                  valueColor: "text-purple-600",
                  icon: Clock,
                  highlight: true,
                  badge: {
                    text: `${changeVsYesterday >= 0 ? "+" : ""}${changeVsYesterday}% عن أمس`,
                    color: changeVsYesterday >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700",
                    up: changeVsYesterday >= 0,
                  },
                },
                {
                  label: "أمس",
                  data: visitStats.yesterday,
                  accent: "border-t-slate-300",
                  iconBg: "bg-slate-50 text-slate-500",
                  valueColor: "text-slate-900",
                  icon: History,
                  highlight: false,
                  badge: null,
                },
                {
                  label: "هذا الأسبوع",
                  data: visitStats.week,
                  accent: "border-t-amber-400",
                  iconBg: "bg-amber-50 text-amber-600",
                  valueColor: "text-amber-500",
                  icon: CalendarClock,
                  highlight: false,
                  badge: {
                    text: `${changeWeekVsPrev >= 0 ? "+" : ""}${changeWeekVsPrev}% الأسبوع الماضي`,
                    color: changeWeekVsPrev >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700",
                    up: changeWeekVsPrev >= 0,
                  },
                },
                {
                  label: "هذا الشهر",
                  data: visitStats.month,
                  accent: "border-t-emerald-400",
                  iconBg: "bg-emerald-50 text-emerald-600",
                  valueColor: "text-emerald-600",
                  icon: CalendarDays,
                  highlight: false,
                  badge: {
                    text: `${changeMonthVsPrev >= 0 ? "+" : ""}${changeMonthVsPrev}% الشهر الماضي`,
                    color: changeMonthVsPrev >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700",
                    up: changeMonthVsPrev >= 0,
                  },
                },
                {
                  label: "هذا العام",
                  data: visitStats.year,
                  accent: "border-t-violet-400",
                  iconBg: "bg-violet-50 text-violet-600",
                  valueColor: "text-violet-600",
                  icon: CalendarRange,
                  highlight: false,
                  badge: null,
                },
              ].map((item, i) => {
                const Icon = item.icon;
                const TrendIcon = item.badge?.up ? TrendingUp : TrendingDown;
                return (
                  <div
                    key={i}
                    className={`rounded-2xl border-t-4 ${item.accent} bg-white shadow-sm hover:shadow-md transition-all duration-200 p-3 sm:p-4 ${
                      item.highlight ? "ring-1 ring-purple-100" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.iconBg}`}>
                        <Icon size={14} />
                      </div>
                      <p className="text-xs text-slate-500 font-bold">{item.label}</p>
                    </div>
                    <p className={`text-2xl sm:text-3xl font-black tabular-nums ${item.valueColor}`} dir="ltr">
                      {item.data.total.toLocaleString("en-US")}
                    </p>
                    <div className="flex items-center justify-between mt-1 pt-2 border-t border-slate-50">
                      <span className="text-[11px] text-slate-400">زيارة</span>
                      <span className="text-[11px] text-slate-500 tabular-nums" dir="ltr">
                        {item.data.unique.toLocaleString("en-US")} فريد
                      </span>
                    </div>
                    {item.badge && (
                      <span
                        className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${item.badge.color}`}
                      >
                        <TrendIcon size={10} />
                        {item.badge.text}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div className="text-right">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">الزوار — آخر 7 أيام</h3>
                <p className="text-xs text-slate-400">مقارنة الزيارات الكلية والزوار الفريدين يومياً</p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-bold">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" />
                  إجمالي
                </span>
                <span className="flex items-center gap-1.5 bg-sky-50 text-sky-700 px-2.5 py-1 rounded-full font-bold">
                  <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
                  فريد
                </span>
              </div>
            </div>

            <div className="h-56 sm:h-64" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={last7DaysVisits} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#eef0f5" vertical={false} />
                  <XAxis
                    dataKey="day"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    stroke="#94a3b8"
                  />
                  <YAxis
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    stroke="#94a3b8"
                    width={30}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #eef0f5",
                      fontSize: 12,
                      direction: "rtl",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="إجمالي"
                    stroke="#6366f1"
                    fill="url(#colorTotal)"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#6366f1", strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="فريد"
                    stroke="#38bdf8"
                    fill="transparent"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3, fill: "#38bdf8", strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {expiringSoon.length > 0 && (
          <Card className="bg-white border border-amber-100 rounded-2xl sm:rounded-3xl shadow-sm overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center justify-between gap-3 p-4 sm:p-6 border-b border-amber-100 bg-amber-50/40">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                    <AlertTriangle className="text-amber-600" size={18} />
                  </div>
                  <div className="text-right">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">اشتراكات قاربت على الانتهاء</h2>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {expiringSoon.length} اشتراك هينتهي خلال 7 أيام — تواصل معاهم قبل ما يفوتك التجديد
                    </p>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-50">
                {expiringSoon.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-4 sm:p-5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={item.studentName} size="sm" className="h-9 w-9 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 text-sm truncate">{item.studentName}</p>
                        <p className="text-xs text-slate-500 truncate">{item.courseTitle}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-black whitespace-nowrap ${
                          item.daysLeft <= 2
                            ? "bg-red-50 text-red-600"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        باقي {item.daysLeft} {item.daysLeft === 1 ? "يوم" : "أيام"}
                      </span>
                      {item.studentPhone && (
                        <button
                          onClick={() => {
                            const phone = item.studentPhone.replace(/^0/, "20");
                            const message = `السلام عليكم ${item.studentName}، حابب أفكّرك إن اشتراكك في "${item.courseTitle}" هينتهي خلال ${item.daysLeft} ${item.daysLeft === 1 ? "يوم" : "أيام"}. تحب تجدد الاشتراك دلوقتي؟`;
                            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank");
                          }}
                          className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center transition-colors"
                        >
                          <Phone size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {expiringSoon.length > 6 && (
                <div className="p-3 text-center border-t border-slate-50">
                  <span className="text-xs text-slate-400 font-bold">
                    و{expiringSoon.length - 6} اشتراك آخر هينتهي قريب
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── Stats grid ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
          {overviewCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={index}
                whileHover={{ y: -4, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <Card className="cursor-pointer rounded-2xl sm:rounded-[24px] border border-slate-100 hover:border-purple-200 hover:shadow-lg transition-all duration-300 h-full">
                  <CardContent className="p-3 sm:p-4 lg:p-5">
                    <div className="flex justify-between items-start">
                      <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 ${card.color}`}>
                        <Icon size={18} />
                      </div>
                      <div className="text-right">
                        <h4 className="text-slate-500 text-xs sm:text-sm leading-tight">{card.title}</h4>
                        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black mt-1 sm:mt-2 leading-none">
                          <CountUp end={Number(card.value)} duration={1.4} />
                        </h2>
                      </div>
                    </div>
                    <p className="text-slate-400 mt-3 sm:mt-4 text-xs sm:text-sm">{card.subtitle}</p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* ── Tab content ── */}
        {activeTab === "overview" && (
          <div className="space-y-4 sm:space-y-6">



           

            {/* Quick actions */}
            <div>
              <div className="mb-4 sm:mb-6 text-right">
                <h2 className="text-xl sm:text-3xl font-black">الإجراءات السريعة</h2>
                <p className="text-slate-500 text-xs sm:text-sm mt-1">كل الأدوات في مكان واحد</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">
                {quickActions.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <Card
                      key={index}
                      onClick={() => navigate(item.path)}
                      className="group cursor-pointer overflow-hidden rounded-2xl sm:rounded-[28px] border-0 shadow-md sm:shadow-lg hover:shadow-xl hover:-translate-y-2 transition-all duration-300"
                    >
                      <CardContent className="p-0">
                        <div className={`bg-gradient-to-br ${item.color} p-4 sm:p-6 lg:p-7 text-white relative overflow-hidden`}>
                          <div className="absolute -left-8 -top-8 w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-white/10 group-hover:scale-150 transition-all duration-500" />
                          <Icon size={24} className="relative z-10 sm:w-8 sm:h-8" />
                          <h3 className="relative z-10 mt-4 sm:mt-8 text-sm sm:text-lg lg:text-xl font-black">{item.title}</h3>
                          <p className="relative z-10 opacity-80 mt-0.5 sm:mt-2 text-xs sm:text-sm">{item.subtitle}</p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* أحدث الطلاب المسجلين */}
            <Card className="bg-white border border-slate-100 rounded-2xl sm:rounded-3xl shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-100">
                  <div className="text-right">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">أحدث الطلاب المسجلين</h2>
                    <p className="text-slate-400 text-xs mt-0.5">آخر {recentStudents.length} طالب سجلوا على المنصة</p>
                  </div>
                  <button
                    onClick={() => navigate("/instructor/students")}
                    className="flex items-center gap-1 text-xs sm:text-sm font-bold text-[#6323E6] hover:text-[#4E18BF] transition-colors"
                  >
                    عرض الكل
                    <ArrowLeft size={14} />
                  </button>
                </div>

                {recentStudents.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="mx-auto text-slate-300 mb-3" size={40} />
                    <p className="text-slate-500 font-bold text-sm">لا يوجد طلاب مسجلين بعد</p>
                  </div>
                ) : (
                  <>
                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full min-w-[880px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="px-4 py-3.5 text-right text-xs font-black text-slate-500 uppercase tracking-wide">الطالب</th>
                            <th className="px-4 py-3.5 text-center text-xs font-black text-slate-500 uppercase tracking-wide">الرقم</th>
                            <th className="px-4 py-3.5 text-center text-xs font-black text-slate-500 uppercase tracking-wide">الصف</th>
                            <th className="px-4 py-3.5 text-center text-xs font-black text-slate-500 uppercase tracking-wide">النوع</th>
                            <th className="px-4 py-3.5 text-center text-xs font-black text-slate-500 uppercase tracking-wide">تاريخ التسجيل</th>
                            <th className="px-4 py-3.5 text-center text-xs font-black text-slate-500 uppercase tracking-wide">وقت التسجيل</th>
                            <th className="px-4 py-3.5 text-center text-xs font-black text-slate-500 uppercase tracking-wide">الحالة</th>
                            <th className="px-4 py-3.5 text-center text-xs font-black text-slate-500 uppercase tracking-wide">إجراء</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentStudents.map((student) => (
                            <tr
                              key={student.id}
                              className="border-b border-slate-50 hover:bg-slate-50/70 transition-colors duration-150"
                            >
                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-3">
                                  <Avatar name={student.full_name} src={student.avatar_url} size="sm" className="h-9 w-9 text-xs shrink-0" />
                                  <p className="font-bold text-slate-900 text-sm whitespace-nowrap">{student.full_name}</p>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-center">
                                <span className="text-xs font-bold text-slate-500 tabular-nums" dir="ltr">
                                  {student.phone || "—"}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-center">
                                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 whitespace-nowrap">
                                  {student.grade}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-center">
                                <span className={`px-2 py-1 rounded-lg text-xs font-black border whitespace-nowrap ${
                                  student.type === "online"
                                    ? "bg-purple-50 text-[#6323E6] border-purple-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}>
                                  {student.type === "online" ? "أونلاين" : "سنتر"}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-center">
                                <span className="text-xs font-bold text-slate-600 tabular-nums whitespace-nowrap">
                                  {formatDateEn(student.created_at)}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-center">
                                <span className="text-xs font-bold text-slate-400 tabular-nums whitespace-nowrap">
                                  {formatTimeEn(student.created_at)}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-center">
                                <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-black border whitespace-nowrap ${
                                  student.status === "نشط" || student.status === "active"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-red-50 text-red-700 border-red-200"
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${
                                    student.status === "نشط" || student.status === "active" ? "bg-emerald-500" : "bg-red-500"
                                  }`} />
                                  {student.status === "نشط" || student.status === "active" ? "نشط" : "موقوف"}
                                </span>
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="flex justify-center">
                                  <button
                                    onClick={() => navigate(`/instructor/students/${student.id}`)}
                                    className="w-8 h-8 rounded-lg bg-purple-50 text-[#6323E6] hover:bg-purple-100 flex items-center justify-center transition-all duration-200"
                                  >
                                    <Eye size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="md:hidden space-y-3 p-4">
                      {recentStudents.map((student) => (
                        <div
                          key={student.id}
                          onClick={() => navigate(`/instructor/students/${student.id}`)}
                          className="bg-slate-50 rounded-2xl p-4 border border-slate-100 cursor-pointer"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`px-2 py-1 rounded-lg text-xs font-black border ${
                              student.status === "نشط" || student.status === "active"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}>
                              {student.status === "نشط" || student.status === "active" ? "نشط" : "موقوف"}
                            </span>
                            <div className="flex items-center gap-2">
                              <div>
                                <p className="font-bold text-slate-900 text-sm text-right">{student.full_name}</p>
                                <p className="text-xs text-slate-500 text-right">{student.grade}</p>
                              </div>
                              <Avatar name={student.full_name} src={student.avatar_url} size="sm" className="h-9 w-9" />
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-xs text-slate-500 mt-2 pt-2 border-t border-slate-200">
                            <span>{student.type === "online" ? "أونلاين" : "سنتر"}</span>
                            <span>{formatDateEn(student.created_at)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

          </div>
        )}

        {activeTab === "students" && (
          <Card className="rounded-2xl sm:rounded-3xl border-0 shadow-lg">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4 sm:mb-5 gap-3">
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="text-xs sm:text-sm text-slate-500">{recentStudents.length} طالب</span>
                  <Button size="sm" variant="outline" className="text-xs sm:text-sm">تصدير</Button>
                </div>
                <h2 className="font-black text-slate-900 text-base sm:text-lg">طلابي المسجلون</h2>
              </div>
              <div className="overflow-x-auto -mx-4 sm:mx-0">
                <table className="min-w-[640px] sm:min-w-[900px] w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      {["الطالب", "الصف", "المحافظة", "الكورسات", "الدرجة", "الحالة"].map((h) => (
                        <th key={h} className="text-right text-xs font-bold text-slate-500 pb-3 px-2 sm:px-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentStudents.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 sm:py-3 px-2 sm:px-3">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <Avatar name={s.full_name} size="sm" />
                            <div>
                              <p className="text-xs sm:text-sm font-bold text-slate-900">{s.full_name}</p>
                              <p className="text-xs text-slate-400 font-mono">{s.student_code}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 sm:py-3 px-2 sm:px-3">
                          <span className="text-xs sm:text-sm text-slate-600">{s.grade}</span>
                        </td>
                        <td className="py-2.5 sm:py-3 px-2 sm:px-3">
                          <span className="text-xs sm:text-sm text-slate-600">{s.governorate}</span>
                        </td>
                        <td className="py-2.5 sm:py-3 px-2 sm:px-3">
                          <span className="text-xs sm:text-sm font-bold text-slate-900">
                            {studentCourses.filter((course) => course.student_id === s.id).length}
                          </span>
                        </td>
                        <td className="py-2.5 sm:py-3 px-2 sm:px-3">
                          <span className={`text-xs sm:text-sm font-black ${s.score >= 90 ? "text-emerald-600" : s.score >= 75 ? "text-purple-600" : "text-slate-600"}`}>
                            {s.score > 0 ? `${s.score}%` : "—"}
                          </span>
                        </td>
                        <td className="py-2.5 sm:py-3 px-2 sm:px-3">
                          <Badge variant={s.status === "active" ? "emerald" : "amber"}>
                            {s.status === "active" ? "نشط" : "موقوف"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "analytics" && (
          <div className="space-y-4 sm:space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <Card className="rounded-2xl sm:rounded-3xl border-0 shadow-lg">
                <CardContent className="p-4 sm:p-6">
                  <h3 className="font-black text-slate-900 mb-4 sm:mb-5 text-base sm:text-lg">أداء الكورسات</h3>
                  <div className="space-y-3 sm:space-y-4">
                    {performanceData.map((data, i) => (
                      <div key={i}>
                        <div className="flex items-center justify-between mb-1 gap-2">
                          <span className="text-xs sm:text-sm font-black text-slate-900">{data.completion}%</span>
                          <span className="text-xs sm:text-sm font-medium text-slate-700 text-right truncate">{data.course}</span>
                        </div>
                        <ProgressBar value={data.completion} size="sm" />
                        <div className="flex items-center gap-2 sm:gap-3 mt-1 justify-end">
                          <Star size={9} className="text-amber-400 fill-amber-400" />
                          <span className="text-xs text-slate-400">{data.rating}</span>
                          <span className="text-xs text-slate-400">{data.students} طالب</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl sm:rounded-3xl border-0 shadow-lg">
                <CardContent className="p-4 sm:p-6">
                  <h3 className="font-black text-slate-900 mb-4 sm:mb-5 text-base sm:text-lg">الإيرادات</h3>
                  <div className="space-y-3 sm:space-y-4">
                    {performanceData.map((data, i) => (
                      <div key={i} className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-black text-emerald-600 shrink-0" dir="ltr">{data.revenue.toLocaleString("en-US")} ج</span>
                        <span className="text-xs sm:text-sm text-slate-600 text-right truncate">{data.course}</span>
                      </div>
                    ))}
                    <div className="border-t border-slate-200 pt-3 flex items-center justify-between gap-2">
                      <span className="font-black text-lg sm:text-xl text-emerald-600">
                        {performanceData.reduce((s, d) => s + d.revenue, 0).toLocaleString("en-US")} ج
                      </span>
                      <span className="font-black text-slate-900 text-sm sm:text-base">الإجمالي</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
