import { useNavigate, useLocation } from "react-router-dom";
import { usePageTransition } from "@/context/PageTransitionContext";
import { DashboardSidebarHeader } from "@/features/instructor/layout/DashboardSidebarHeader";
import { DashboardSidebarNavigation } from "@/features/instructor/layout/DashboardSidebarNavigation";
import { cn } from "@/lib/cn";
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  ClipboardList,
  Trophy,
  Swords,
  Bell,
  User,
  BarChart2,
  BarChart3,
  Users,
  CheckCircle,
  Settings,
  PlusCircle,
  MessageSquare,
  LogOut,
  Video,
  QrCode,
  Home,
  MessageCircle,
  TrendingUp,
  Sun,
  Moon,
  Layers,
  Receipt, CalendarCheck, MessageCircleQuestion
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useOpenQuestions } from "@/features/instructor/layout/openQuestions";
import { useInstructorTheme } from "@/features/instructor/layout/instructorTheme";
import { SidebarDoodles } from "@/components/ui/ChemDoodles";
import { useState, useEffect } from "react";

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  badge?: number;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const studentNavGroups: NavGroup[] = [
  {
    label: "الرئيسية",
    items: [
      { label: "الرئيسية", path: "/", icon: <Home size={20} /> },
    ],
  },
  {
    label: "الأكاديمي",
    items: [
      { label: "كورساتي", path: "/dashboard/courses", icon: <BookOpen size={20} /> },
      { label: "الواجبات", path: "/dashboard/homework", icon: <FileText size={20} /> },
      { label: "الامتحانات", path: "/dashboard/exams", icon: <ClipboardList size={20} /> },
    ],
  },
  {
    label: "المجتمع",
    items: [
      { label: "المسابقة", path: "/dashboard/forum", icon: <MessageCircle size={20} /> },
      { label: "ابطال المنصه", path: "/dashboard/leaderboard", icon: <Trophy size={20} /> },
    ],
  },
  {
    label: "الحساب",
    items: [
      { label: "الإشعارات", path: "/dashboard/announcements", icon: <Bell size={20} /> },
      { label: "ملفي الشخصي", path: "/profile", icon: <User size={20} /> },
    ],
  },
];

const instructorNavGroups: NavGroup[] = [
  {
    label: "الرئيسية",
    items: [
      { label: "نظره عامه", path: "/instructor", icon: <LayoutDashboard size={20} /> },
    ],
  },
  {
    label: "الهيكل الأكاديمي",
    items: [
      { label: "كورساتي", path: "/instructor/courses", icon: <BookOpen size={20} /> },
      { label: "إنشاء كورس", path: "/instructor/courses/create", icon: <PlusCircle size={20} /> },
      { label: "أكواد الاشتراك", path: "/instructor/subscription-codes", icon: <QrCode size={20} /> },
      { label: "إدارة الاشتراكات", path: "/instructor/subscriptions", icon: <Receipt size={20} /> },
    ],
  },
  {
    label: "المجتمع",
    items: [
      { label: "بطولة الأسئلة", path: "/instructor/forum", icon: <Swords size={20} /> },
      { label: "أبطال المنصة", path: "/instructor/leaderboard", icon: <Trophy size={20} /> },
    ],
  },
  {
    label: "المتابعة والتقييم",
    items: [
      { label: "أسئلة الطلاب", path: "/instructor/questions", icon: <MessageCircleQuestion size={20} /> },
      { label: "تسليمات الطلاب", path: "/instructor/submissions", icon: <CheckCircle size={20} /> },
      { label: "الطلاب", path: "/instructor/students", icon: <Users size={20} /> },
      { label: "الحضور والغياب", path: "/instructor/attendance", icon: <CalendarCheck size={20} /> },
      { label: "متابعة المشاهدة", path: "/instructor/watch-progress", icon: <TrendingUp size={20} /> },
      { label: "التقارير والإحصائيات", path: "/instructor/reports", icon: <BarChart3 size={20} /> },
    ],
  },
  {
    label: "التواصل",
    items: [
      { label: "الإشعارات", path: "/instructor/notifications", icon: <Bell size={20} /> },
    ],
  },
];

const adminNavGroups: NavGroup[] = [
  {
    label: "الرئيسية",
    items: [
      { label: "لوحة التحكم", path: "/admin", icon: <LayoutDashboard size={20} /> },
    ],
  },
  {
    label: "الإدارة",
    items: [
      { label: "المستخدمون", path: "/admin/users", icon: <Users size={20} /> },
      { label: "الموافقات", path: "/admin/approvals", icon: <CheckCircle size={20} />, badge: 47 },
      { label: "الكورسات", path: "/admin/courses", icon: <Video size={20} /> },
    ],
  },
  {
    label: "التواصل والتحليلات",
    items: [
      { label: "الاشعارات", path: "/admin/announcements", icon: <MessageSquare size={20} /> },
      { label: "التحليلات", path: "/admin/analytics", icon: <BarChart2 size={20} /> },
    ],
  },
];

interface DashboardSidebarProps {
  type: "student" | "instructor" | "admin";
  onClose?: () => void;
  mobileOpen?: boolean;
}

export function DashboardSidebar({ 
  type, 
  onClose, 
  mobileOpen = false 
}: DashboardSidebarProps) {
  
  const navigate = useNavigate();
  const location = useLocation();
  const transitionTo = usePageTransition();
const [collapsed, setCollapsed] = useState(() => {
  if (type === "student") return false;

  const saved = localStorage.getItem("sidebar-collapsed");
  return saved === "true";
});

useEffect(() => {
  if (type !== "student") {
    localStorage.setItem("sidebar-collapsed", String(collapsed));
  }
}, [collapsed, type]);

  const waiting = useOpenQuestions(type === "instructor");
  const navGroups = 
    type === "student" 
      ? studentNavGroups 
      : type === "instructor" 
      ? instructorNavGroups.map((g) => ({ ...g, items: g.items.map((x) => (x.path === "/instructor/questions" && waiting ? { ...x, badge: waiting } : x)) }))
      : adminNavGroups;

  const handleNav = (path: string) => {
    transitionTo(path);
    onClose?.();
  };

  return (
    <aside
      className={cn(
        "relative flex h-full flex-col overflow-hidden",
        "border border-[#E7E9EF] bg-[#FFFFFF] dark:border-[#23232B] dark:bg-[#111116]",
        "transition-[width] duration-300 ease-out",
        mobileOpen ? "w-[280px] rounded-none sm:w-[300px]" : "rounded-[24px]",
        collapsed && !mobileOpen ? "w-[84px]" : "w-[280px] sm:w-[288px]"
      )}
    >
      {!(collapsed && !mobileOpen) && <SidebarDoodles />}

      <DashboardSidebarHeader
        collapsed={collapsed && !mobileOpen}
        setCollapsed={setCollapsed}
        onClose={mobileOpen ? onClose : undefined}
      />

      <DashboardSidebarNavigation
        navGroups={navGroups}
        collapsed={collapsed && !mobileOpen}
        currentPath={location.pathname}
        onNavigate={handleNav}
      />

      {type !== "student" && <SidebarFooter collapsed={collapsed && !mobileOpen} />}
    </aside>
  );
}

/* ───────── تحت: الوضع الداكن + الحساب + خروج ───────── */
function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const { isDark, toggle } = useInstructorTheme();
  const initial = (user?.name || "م").trim().charAt(0);

  const handleLogout = async () => {
    await logout();
    navigate("/staff-login", { replace: true });
  };

  return (
    <div className="relative z-10 border-t border-[#EDEEF2] p-3 dark:border-[#23232B]">
      {/* مفتاح الوضع */}
      {collapsed ? (
        <button
          onClick={toggle}
          title={isDark ? "الوضع الفاتح" : "الوضع الداكن"}
          aria-label={isDark ? "الوضع الفاتح" : "الوضع الداكن"}
          className="ins-iconbtn mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      ) : (
        <div
          role="radiogroup"
          aria-label="شكل لوحة التحكم"
          className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-[#F3F5FA] p-1 dark:bg-[#1A1A21]"
        >
          {[
            { key: false, label: "فاتح", icon: <Sun size={15} /> },
            { key: true, label: "داكن", icon: <Moon size={15} /> },
          ].map((o) => {
            const on = isDark === o.key;
            return (
              <button
                key={o.label}
                role="radio"
                aria-checked={on}
                onClick={() => !on && toggle()}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold transition-colors",
                  on
                    ? "bg-[#FFFFFF] text-[#6323e6] shadow-[0_1px_2px_rgba(15,23,42,.08)] dark:bg-[#26262F] dark:text-[#FFFFFF] dark:shadow-none"
                    : "text-[#64748B] hover:text-[#0F172A] dark:text-[#8E8E98] dark:hover:text-[#FFFFFF]"
                )}
              >
                {o.icon}
                {o.label}
              </button>
            );
          })}
        </div>
      )}

      {/* الحساب */}
      <div className={cn("flex items-center", collapsed ? "flex-col gap-2" : "gap-3")}>
        <span
          title={collapsed ? user?.name : undefined}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#6323E6] text-[15px] font-black text-[#FFFFFF]"
        >
          {initial}
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-black text-[#0F172A] dark:text-[#F4F4F7]">{user?.name || "المدرس"}</p>
            <p className="text-[11.5px] font-bold text-[#94A3B8] dark:text-[#71717A]">مدرس المادة</p>
          </div>
        )}
        <button
          onClick={handleLogout}
          title="تسجيل الخروج"
          aria-label="تسجيل الخروج"
          className="ins-iconbtn ins-logout flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        >
          <LogOut size={18} />
        </button>
      </div>
    </div>
  );
}
