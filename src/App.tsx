import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import CourseSkeleton from "@/features/home/components/CourseSkeleton";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { AppProvider, useApp } from "@/context/AppContext";
import { MaintenanceMode } from "@/features/maintenance/MaintenanceMode";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import CityPrompt from "@/features/student/components/CityPrompt";
import AllowPrompt from "@/features/student/components/AllowPrompt";
import CalmNudge from "@/features/calm/CalmNudge";
import { ThemeProvider } from "@/context/ThemeContext";
import { PageTransitionProvider } from "@/context/PageTransitionContext";
import { Toaster } from "react-hot-toast";
import { useVisitTracker } from "@/hooks/useVisitTracker";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useUi } from "@/lib/ui";
// غيّر true/false هنا عشان تشغّل أو توقف وضع الصيانة
const MAINTENANCE_MODE = false;

// ============================================================
// LAZY-LOADED PAGES (Code Splitting)
// كل صفحة بقت بتتحمل بس لما المستخدم يفتحها فعليًا،
// مش كلهم مع بعض في الـ bundle الرئيسي من أول ما الموقع يفتح.
// ============================================================

/* Home */
const HomePage = lazy(() =>
  import("@/features/home/pages/HomePage").then((m) => ({ default: m.HomePage }))
);
const CourseDetailPage = lazy(() =>
  import("@/features/home/pages/CourseDetailPage").then((m) => ({ default: m.CourseDetailPage }))
);
const GradesPage = lazy(() => import("@/features/home/pages/GradesPage"));
const GradeCoursesPage = lazy(() => import("@/features/home/pages/GradeCoursesPage"));
const LeaderboardFullPage = lazy(() =>
  import("@/features/leaderboard/pages/LeaderboardFullPage").then((m) => ({
    default: m.LeaderboardFullPage,
  }))
);

/* Auth */
const StudentLoginPage = lazy(() => import("@/features/auth/pages/StudentLoginPage"));
const ResetPasswordPage = lazy(() => import("@/features/auth/pages/ResetPasswordPage"));
const StudentRegisterPage = lazy(() => import("@/features/auth/pages/StudentRegisterPage"));
const StaffLoginPage = lazy(() =>
  import("@/features/auth/pages/StaffLoginPage").then((m) => ({ default: m.StaffLoginPage }))
);

/* Parent */
const ParentDashboardPage = lazy(() => import("@/features/parent/pages/ParentDashboardPage"));

/* Student */
const LessonRedirect = lazy(() => import("@/features/student/pages/LessonRedirect"));
const QuizPage = lazy(() =>
  import("@/features/student/pages/QuizPage").then((m) => ({ default: m.QuizPage }))
);
const AnnouncementsPage = lazy(() =>
  import("@/features/student/pages/AnnouncementsPage").then((m) => ({ default: m.AnnouncementsPage }))
);
const ProfilePage = lazy(() =>
  import("@/features/student/pages/ProfilePage").then((m) => ({ default: m.ProfilePage }))
);
const LeaderboardPage = lazy(() =>
  import("@/features/student/pages/LeaderboardPage").then((m) => ({ default: m.LeaderboardPage }))
);
const MyCoursesPage = lazy(() =>
  import("@/features/student/pages/MyCourses").then((m) => ({ default: m.MyCoursesPage }))
);
const HomeworkPage = lazy(() =>
  import("@/features/student/pages/HomeworkPage").then((m) => ({ default: m.HomeworkPage }))
);
const ExamsPage = lazy(() =>
  import("@/features/student/pages/ExamsPage").then((m) => ({ default: m.ExamsPage }))
);
const ForumPage = lazy(() => import("@/features/student/pages/ForumPage"));
const CheckoutPage = lazy(() => import("@/features/checkout/CheckoutPage"));
const WalletPage = lazy(() => import("@/features/wallet/WalletPage"));
const InstructorWallets = lazy(() => import("@/features/instructor/pages/InstructorWallets"));
const AttendanceScanPage = lazy(() => import("@/features/attendance/AttendanceScanPage"));
const MyAttendancePage = lazy(() => import("@/features/attendance/MyAttendancePage"));
const InstructorAttendance = lazy(() => import("@/features/instructor/pages/InstructorAttendance"));
const DashboardHomePage = lazy(() => import("@/features/student/pages/DashboardHomePage"));
const TodayPage = lazy(() => import("@/features/student/pages/TodayPage"));
const FilesPage = lazy(() => import("@/features/files/FilesPage"));
const InstructorFiles = lazy(() => import("@/features/instructor/pages/InstructorFiles"));
const InstructorDaily = lazy(() => import("@/features/instructor/pages/InstructorDaily"));
/* البث المباشر */
const LivePage = lazy(() => import("@/features/live/LivePage"));
const LiveRoomPage = lazy(() => import("@/features/live/RoomPage"));
const InstructorLive = lazy(() => import("@/features/instructor/live/InstructorLive"));
const InstructorLiveRoom = lazy(() => import("@/features/instructor/live/LiveRoomAdmin"));
const ChemistryLabPage = lazy(() => import("@/features/student/pages/ChemistryLabPage"));
const NotesPage = lazy(() => import("@/features/student/pages/NotesPage").then((m) => ({ default: m.NotesPage })));
const QuestionsPage = lazy(() => import("@/features/student/pages/QuestionsPage").then((m) => ({ default: m.QuestionsPage })));
const MyMistakesPage = lazy(() =>
  import("@/features/student/pages/MyMistakesPage").then((m) => ({ default: m.MyMistakesPage }))
);
const MistakesReviewQuizPage = lazy(() =>
  import("@/features/student/pages/MistakesReviewQuizPage").then((m) => ({
    default: m.MistakesReviewQuizPage,
  }))
);
const HomeworkDetailsPage = lazy(() =>
  import("@/features/student/pages/HomeworkDetailsPage").then((m) => ({
    default: m.HomeworkDetailsPage,
  }))
);

/* Instructor */
const InstructorDashboard = lazy(() =>
  import("@/features/instructor/pages/InstructorDashboard").then((m) => ({
    default: m.InstructorDashboard,
  }))
);
const InstructorCourses = lazy(() =>
  import("@/features/instructor/pages/InstructorCourses").then((m) => ({
    default: m.InstructorCourses,
  }))
);
const CreateCourse = lazy(() =>
  import("@/features/instructor/pages/CreateCourse").then((m) => ({ default: m.CreateCourse }))
);
const InstructorStudents = lazy(() =>
  import("@/features/instructor/pages/InstructorStudents").then((m) => ({
    default: m.InstructorStudents,
  }))
);
const InstructorQuestions = lazy(() => import("@/features/instructor/pages/InstructorQuestions").then((m) => ({ default: m.InstructorQuestions })));
const InstructorNotifications = lazy(() => import("@/features/instructor/pages/InstructorNotifications"));
const InstructorHomeworkSubmissions = lazy(() =>
  import("@/features/instructor/pages/InstructorHomeworkSubmissions").then((m) => ({
    default: m.InstructorHomeworkSubmissions,
  }))
);
const StudentDetails = lazy(() =>
  import("@/features/instructor/pages/StudentDetails").then((m) => ({ default: m.StudentDetails }))
);
const EditStudent = lazy(() =>
  import("@/features/instructor/pages/EditStudent").then((m) => ({ default: m.EditStudent }))
);
const EditCourse = lazy(() =>
  import("@/features/instructor/pages/EditCourse").then((m) => ({ default: m.EditCourse }))
);
const SubscriptionCodes = lazy(() => import("@/features/instructor/pages/SubscriptionCodes"));
const InstructorReports = lazy(() =>
  import("@/features/instructor/pages/InstructorReports").then((m) => ({
    default: m.InstructorReports,
  }))
);
const InstructorWatchProgress = lazy(() =>
  import("@/features/instructor/pages/InstructorWatchProgress").then((m) => ({
    default: m.InstructorWatchProgress,
  }))
);

const InstructorLeaderboard = lazy(() =>
  import("@/features/instructor/pages/InstructorLeaderboard").then((m) => ({
    default: m.InstructorLeaderboard,
  }))
);
const InstructorForum = lazy(() =>
  import("@/features/instructor/pages/InstructorForum").then((m) => ({
    default: m.InstructorForum,
  }))
);
const InstructorSubscriptions = lazy(() =>
  import("@/features/instructor/pages/InstructorSubscriptions").then((m) => ({
    default: m.InstructorSubscriptions,
  }))
);

// ============================================================
// شاشة تحميل بسيطة تظهر لحد ما الصفحة المطلوبة تحمل
// ============================================================
function PageLoader() {
  return (
    <div className="h-screen flex items-center justify-center bg-white dark:bg-[#09090B] max-md:dark:bg-black">
      <div className="w-10 h-10 max-md:w-7 max-md:h-7 border-4 max-md:border-[3px] border-[#6323E6] max-md:border-[#6323e6] max-md:dark:border-[#EACD2C] border-t-transparent max-md:!border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

/** صفحة الكورس ليها شكل تحميل بنفس أماكن الصفحة على الموبايل، والباقي بالدايرة */
function RouteFallback() {
  const { pathname } = useLocation();
  if (!/^\/courses\/./.test(pathname)) return <PageLoader />;
  return (
    <>
      <CourseSkeleton bar />
      <div className="max-md:hidden"><PageLoader /></div>
    </>
  );
}

function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: string[];
}) {
  const { user, loading } = useApp();

  if (loading) {
    return (
      <PageLoader />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function VisitTracker() {
  useVisitTracker();
  return null;
}

function DomainRedirect() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const host = window.location.hostname;

    const isAdminDomain = host === "admin.zeyadrabie.com";
    const isMainDomain =
      host === "zeyadrabie.com" ||
      host === "www.zeyadrabie.com" ||
      host === "dr-zeyad-rabie.vercel.app";

    if (
      isAdminDomain &&
      (location.pathname === "/" || location.pathname === "/index.html")
    ) {
      navigate("/staff-login", { replace: true });
      return;
    }

    if (isMainDomain && location.pathname === "/staff-login") {
      window.location.replace("https://admin.zeyadrabie.com/staff-login");
      return;
    }
  }, [location.pathname, navigate]);

  return null;
}

/** الطالب المسجّل على الموقع بيفتح على «يومي» في لوحته. الزائر والتطبيق المتثبّت بيشوفوا الرئيسية */
function HomeGate() {
  const { user } = useApp();
  return useUi() === "web" && user?.role === "student" ? <Navigate to="/dashboard/today" replace /> : <HomePage />;
}
const DashGate = () => <Navigate to={useUi() === "web" ? "/dashboard/today" : "/dashboard/courses"} replace />;

// صفحات الشريط اللي تحت: التنقل بينها هادي (من غير زحلقة)
const isTabPath = (p: string) =>
  p === "/" || p.startsWith("/grade/") || ["/dashboard/courses", "/dashboard/homework", "/dashboard/exams", "/dashboard/attendance"].includes(p);

/** بيفتكر مكان الاسكرول في كل صفحة: صفحة جديدة تبدأ من فوق، والرجوع يرجّعك لنفس المكان */
const scrollMemory = new Map<string, number>();
function useScrollMemory(pathname: string, isBack: boolean, hash: string) {
  const current = useRef(pathname);
  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    const save = (e: Event) => {
      const t = e.target as Element | Document;
      if (t === document) scrollMemory.set(current.current, window.scrollY);
      else if ((t as Element).matches?.("main.page-doodles")) scrollMemory.set(current.current, (t as Element).scrollTop);
    };
    document.addEventListener("scroll", save, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", save, { capture: true });
  }, []);
  useLayoutEffect(() => {
    if (current.current === pathname) return;
    const y = isBack ? scrollMemory.get(pathname) ?? 0 : 0;
    current.current = pathname;
    if (!isBack && hash) return;
    window.scrollTo(0, 0);
    if (!y) return;
    // المحتوى بيتحمّل على مراحل، فبنحاول لحد ما الصفحة تبقى طويلة كفاية (ونقف أول ما الطالب يلمس الشاشة)
    let stop = false;
    const cancel = () => (stop = true);
    window.addEventListener("touchstart", cancel, { once: true, passive: true });
    window.addEventListener("wheel", cancel, { once: true, passive: true });
    const timers = [0, 60, 160, 320, 600, 1000].map((ms) =>
      setTimeout(() => {
        if (stop) return;
        const el = document.querySelector("main.page-doodles") || document.scrollingElement;
        if (!el) return;
        el.scrollTop = y;
        if (Math.abs(el.scrollTop - y) < 4) stop = true;
      }, ms)
    );
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("wheel", cancel);
    };
  }, [pathname, isBack, hash]);
}

/** بعد ما أول صفحة تفتح، بنحمّل صفحات الطالب الأساسية في الخلفية عشان التنقل يبقى فوري */
function usePreloadPages(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const net = (navigator as any).connection;
    if (net?.saveData) return;
    const t = setTimeout(() => {
      [
        () => import("@/features/home/pages/HomePage"),
        () => import("@/features/student/pages/MyCourses"),
        () => import("@/features/student/pages/HomeworkPage"),
        () => import("@/features/student/pages/ExamsPage"),
        () => import("@/features/home/pages/CourseDetailPage"),
        () => import("@/features/home/pages/GradeCoursesPage"),
        () => import("@/features/student/pages/ProfilePage"),
        () => import("@/features/student/pages/AnnouncementsPage"),
      ].reduce((p, load) => p.then(() => load().then(() => undefined).catch(() => undefined)), Promise.resolve() as Promise<undefined | void>);
    }, 1500);
    return () => clearTimeout(t);
  }, [enabled]);
}

function AppRoutes() {
  const location = useLocation();
  const navType = useNavigationType();
  const { user } = useApp();
  const prev = useRef(location.pathname);
  const nav = useRef<"tab" | "push" | "pop">("tab");
  if (prev.current !== location.pathname) {
    nav.current = navType === "POP" ? "pop" : isTabPath(prev.current) && isTabPath(location.pathname) ? "tab" : "push";
    prev.current = location.pathname;
  }
  useScrollMemory(location.pathname, navType === "POP", location.hash);
  usePreloadPages(user?.role === "student");
  const area = location.pathname.startsWith("/instructor") || location.pathname === "/staff-login" ? "staff" : "student";
  return (
    <Suspense fallback={<RouteFallback />}>
      {/* الحركة في index.css: المحتوى بس اللي بيتحرك، والنافبار والشريط ثابتين */}
      <div key={location.pathname} className="route-enter" data-nav={nav.current} data-area={area}>
      <Routes location={location}>
        {/* Public */}
        <Route path="/" element={<HomeGate />} />
        <Route path="/dashboard/today" element={<ProtectedRoute roles={["student"]}><TodayPage /></ProtectedRoute>} />
        <Route path="/dashboard/files" element={<ProtectedRoute roles={["student"]}><FilesPage /></ProtectedRoute>} />
        <Route path="/instructor/daily" element={<ProtectedRoute roles={["instructor"]}><InstructorDaily /></ProtectedRoute>} />
        <Route path="/instructor/files" element={<ProtectedRoute roles={["instructor"]}><InstructorFiles /></ProtectedRoute>} />
        <Route path="/dashboard/live" element={<ProtectedRoute roles={["student"]}><LivePage /></ProtectedRoute>} />
        <Route path="/dashboard/live/:id" element={<ProtectedRoute roles={["student"]}><LiveRoomPage /></ProtectedRoute>} />
        <Route path="/instructor/live" element={<ProtectedRoute roles={["instructor"]}><InstructorLive /></ProtectedRoute>} />
        <Route path="/instructor/live/:id" element={<ProtectedRoute roles={["instructor"]}><InstructorLiveRoom /></ProtectedRoute>} />
        <Route path="/courses/:slug" element={<CourseDetailPage />} />
        <Route path="/dashboard/wallet" element={<ProtectedRoute roles={["student"]}><WalletPage /></ProtectedRoute>} />
        <Route path="/instructor/wallets" element={<ProtectedRoute roles={["instructor"]}><InstructorWallets /></ProtectedRoute>} />
        {["/checkout/:id", "/checkout/:id/code"].map((path) => (
          <Route key={path} path={path} element={<ProtectedRoute roles={["student"]}><CheckoutPage /></ProtectedRoute>} />
        ))}
        <Route path="/leaderboard" element={<LeaderboardFullPage />} />

        <Route path="/staff-login" element={<StaffLoginPage />} />
        <Route path="/parent-dashboard" element={<ParentDashboardPage />} />
        <Route path="/login" element={<StudentLoginPage />} />

        <Route path="/register" element={<StudentRegisterPage />} />

        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Student */}
        <Route
          path="/dashboard"
          element={<DashGate />}
        />

        <Route
          path="/dashboard/homework/:id"
          element={
            <ProtectedRoute roles={["student"]}>
              <HomeworkDetailsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/courses"
          element={
            <ProtectedRoute roles={["student"]}>
              <MyCoursesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/homework"
          element={
            <ProtectedRoute roles={["student"]}>
              <HomeworkPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/attendance/scan"
          element={
            <ProtectedRoute roles={["student"]}>
              <AttendanceScanPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/attendance"
          element={
            <ProtectedRoute roles={["student"]}>
              <MyAttendancePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/exams"
          element={
            <ProtectedRoute roles={["student"]}>
              <ExamsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/staff-login" element={<StaffLoginPage />} />
        <Route
          path="/dashboard/lesson/:id"
          element={
            <ProtectedRoute roles={["student"]}>
              <LessonRedirect />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/exams/:id"
          element={
            <ProtectedRoute roles={["student"]}>
              <QuizPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/announcements"
          element={
            <ProtectedRoute roles={["student"]}>
              <AnnouncementsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/forum"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentLayout>
                <ForumPage />
              </StudentLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/leaderboard"
          element={
            <ProtectedRoute roles={["student"]}>
              <LeaderboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/notes"
          element={
            <ProtectedRoute roles={["student"]}>
              <NotesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/questions"
          element={
            <ProtectedRoute roles={["student"]}>
              <QuestionsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/mistakes"
          element={
            <ProtectedRoute roles={["student"]}>
              <MyMistakesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/mistakes-review"
          element={
            <ProtectedRoute roles={["student"]}>
              <MistakesReviewQuizPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route path="/grade/:grade" element={<GradeCoursesPage />} />

        <Route path="/stage/:stage" element={<GradesPage />} />

        <Route
          path="/dashboard/home"
          element={
            <ProtectedRoute roles={["student"]}>
              <DashboardHomePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/chemistry-lab"
          element={
            <ProtectedRoute roles={["student"]}>
              <ChemistryLabPage />
            </ProtectedRoute>
          }
        />
        {/* Instructor */}

        <Route
          path="/instructor"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/courses"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorCourses />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/courses/create"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <CreateCourse />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/students"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorStudents />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/students/edit/:id"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <EditStudent />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/students/:id"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <StudentDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/submissions"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorHomeworkSubmissions />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/attendance"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorAttendance />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/questions"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorQuestions />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/notifications"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorNotifications />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/courses/edit/:id"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <EditCourse />
            </ProtectedRoute>
          }
        />

        <Route path="/instructor/subscription-codes" element={<ProtectedRoute roles={["instructor"]}><SubscriptionCodes /></ProtectedRoute>} />

        <Route
          path="/instructor/reports"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorReports />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/watch-progress"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorWatchProgress />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/leaderboard"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorLeaderboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/forum"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorForum />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor/subscriptions"
          element={
            <ProtectedRoute roles={["instructor"]}>
              <InstructorSubscriptions />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </div>
    </Suspense>
  );
}

export default function App() {
  if (MAINTENANCE_MODE) {
    return <MaintenanceMode />;
  }

  return (
    <AppProvider>
      <ThemeProvider>
        <BrowserRouter>
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 4000,
              style: {
                direction: "rtl",
                borderRadius: "16px",
                background: "#ffffff",
                color: "#111827",
                fontWeight: 600,
                boxShadow: "0 15px 40px rgba(0,0,0,.12)",
              },
              success: {
                iconTheme: {
                  primary: "#6323E6",
                  secondary: "#ffffff",
                },
              },
              error: {
                iconTheme: {
                  primary: "#EF4444",
                  secondary: "#ffffff",
                },
              },
            }}
          />

          <DomainRedirect />
          <VisitTracker />

          <PageTransitionProvider>
            <div className="overflow-x-hidden max-md:has-[.fs-card]:overflow-x-clip md:has-[.wb-pin]:overflow-x-clip w-full">
              <AppRoutes />
            </div>
            <MobileTabBar />
            <CityPrompt />
            <AllowPrompt />
            <CalmNudge />
          </PageTransitionProvider>
        </BrowserRouter>
      </ThemeProvider>
    </AppProvider>
  );
}