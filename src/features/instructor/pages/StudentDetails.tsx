import {
  MapPin,
  BookOpen,
  Monitor,
  Activity,
  BarChart3,
  User,
  Bell,
  Plus,
  Power,
  Trash2,
  Eye,
  GraduationCap,
  Calendar,
  Phone,
  Mail,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  KeyRound,
  Unlock,
  Copy,
  Check,
  Clock,
  Award,
  TrendingUp,
  PlayCircle,
  FileText,
  Receipt,
  MessageCircle,
  Search,
  Image as ImageIcon,
  Pencil,
  X,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/Card";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { motion } from "framer-motion";
import { toPng } from "html-to-image";
import { safeUrl } from "@/lib/safeUrl";
interface Student {
  id: number;
  full_name: string;
  code: string | null;
  grade: string;
  phone: string;
  parent_phone: string | null;
  governorate: string | null;
  city?: string | null;
  avatar_url: string | null;
  is_blocked: boolean;
  status: string;
  type: string;
  watched_lessons: number;
  total_lessons: number;
  completed_homework: number;
  total_homework: number;
  attendance_percentage: number;
  total_watch_minutes: number;
  last_login: string | null;
  last_activity: string | null;
  device_name: string | null;
  subscription_status: string | null;
  subscription_end_date: string | null;
  created_at: string;
}

// ============================================================
// نظام الاشتراكات والمدفوعات — إعدادات الأسعار المركزية
// ============================================================
const SUBSCRIPTION_PRICING: Record<"online" | "center", number> = {
  online: 220,
  center: 30,
};

interface SubscriptionPayment {
  id: number;
  student_id: number;
  course_id: string;
  invoice_number: string;
  student_type: "online" | "center";
  subscription_type: string;
  amount: number;
  payment_method: "vodafone_cash" | "instapay" | "wallet";
  payer_phone: string | null;
  payment_status: "pending" | "verified" | "rejected" | "cancelled";
  payment_verified_at: string | null;
  subscription_start_date: string;
  subscription_end_date: string;
  subscription_code: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  courseData?: Course;
}

interface Course {
  id: string;
  title: string;
  grade: string;
  is_published: boolean;
  is_hidden: boolean;
}

interface StudentCourse {
  id: number;
  student_id: number;
  course_id: string;  active: boolean;
  subscription_type: string;
  created_at: string;
  expires_at: string | null;
  courseData?: Course;
}

interface Exam {
  title: string;
}

interface ExamResult {
  id: number;
  student_id: number;
  exam_id: number;
  score: number;
  percentage?: number;
  passed?: boolean;
  correct_answers?: number;
  wrong_answers?: number;
  total_questions?: number;
  answered_questions?: number;
  started_at?: string | null;
  completed_at?: string | null;
  submitted_at: string | null;
  exams: Exam | null;
  courseTitle?: string;
}

interface HomeworkSubmission {
  id: number;
  student_id: number;
  homework_id: number;
  grade: number | null;
  feedback?: string | null;
  file_url?: string | null;
  file_name?: string | null;
  status?: string | null;
  submitted_at: string | null;
  graded_at?: string | null;
  homeworks?: {
    id: number;
    title: string;
    total_score?: number;
    due_date?: string | null;
    course_sections?: {
      id: string;
      course_id: string;
      courses?: {
        id: string;
        title: string;
      } | null;
    } | null;
  };
}

interface LessonProgress {
  id: number;
  student_id: number;
  lesson_id: string;
  course_id: string;
  watched_seconds: number;
  video_duration: number;
  progress_percent: number;
  is_completed: boolean;
  watch_count: number;
  last_position: number;
  last_watched_at: string | null;
  created_at: string;
  updated_at: string;
}

interface CourseItem {
  id: string;
  section_id: string;
  type: string;
  title: string;
}

interface LessonDetail {
  id: string;
  title: string;
  sortOrder: number;
  isCompleted: boolean;
  progressPercent: number;
  lastWatchedAt: string | null;
  watchedSeconds: number;
  videoDuration: number;
}

interface LoginSession {
  id: string;
  device_type: string | null;
  device_name: string | null;
  os: string | null;
  browser: string | null;
  first_login_at: string;
  last_activity_at: string;
}


interface CourseWithProgress extends StudentCourse {
  totalLessons: number;
  completedLessons: number;
  completionPercent: number;
  lastLesson: string;
  lastWatchedAt: string | null;
  lessons: LessonDetail[];
  daysSinceLastWatch: number | null;
  isStalled: boolean;
  needsFollowup: boolean;
  followupNote: string | null;
}

type SubPaymentsFilterType = "all" | "online" | "center" | "active" | "expired" | "verified" | "rejected";

export function StudentDetails() {
    const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "courses" | "payments" | "homework" | "activity">("overview");
  const [courses, setCourses] = useState<StudentCourse[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [homeworkResults, setHomeworkResults] = useState<HomeworkSubmission[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
  const [coursesWithProgress, setCoursesWithProgress] = useState<CourseWithProgress[]>([]);
  const [loginSessions, setLoginSessions] = useState<LoginSession[]>([]);
  const [examOpensCount, setExamOpensCount] = useState(0);
  const [sessionsPage, setSessionsPage] = useState(1);
  const sessionsPerPage = 5;
  const [examsPage, setExamsPage] = useState(1);
  const examsPerPage = 5;
  const [homeworksPage, setHomeworksPage] = useState(1);
  const homeworksPerPage = 5;
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);

  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [announcementPriority, setAnnouncementPriority] = useState("important");
  
  const [selectedCourse, setSelectedCourse] = useState("");
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [clearingAttempts, setClearingAttempts] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [copied, setCopied] = useState(false);

  // ── سجل الاشتراكات والمدفوعات ──────────────────────────
  const [subscriptionPayments, setSubscriptionPayments] = useState<SubscriptionPayment[]>([]);
  const [subPaymentsPage, setSubPaymentsPage] = useState(1);
  const subPaymentsPerPage = 5;
 const [subPaymentsFilter, setSubPaymentsFilter] = useState<SubPaymentsFilterType>("all");
    const [subPaymentsSearch, setSubPaymentsSearch] = useState("");
  const [showAddSubscriptionModal, setShowAddSubscriptionModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<SubscriptionPayment | null>(null);
  const invoiceCardRef = useRef<HTMLDivElement>(null);
  const [downloadingImage, setDownloadingImage] = useState(false);
  const [savingSubscription, setSavingSubscription] = useState(false);
const [copiedField, setCopiedField] = useState<string | null>(null);
const [editingPaymentId, setEditingPaymentId] = useState<number | null>(null);
const [deletingPaymentId, setDeletingPaymentId] = useState<number | null>(null);
const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

const showToast = (message: string) => {
  if (toastTimeoutRef.current) {
    clearTimeout(toastTimeoutRef.current);
  }
  setToast({ id: Date.now(), message });
  toastTimeoutRef.current = setTimeout(() => {
    setToast(null);
  }, 4000);
};
  const [subForm, setSubForm] = useState({
    course_id: "",
    student_type: "online" as "online" | "center",
    payment_method: "vodafone_cash" as "vodafone_cash" | "instapay" | "wallet",
    amount: SUBSCRIPTION_PRICING.online,
    payer_phone: "",
    subscription_code: "",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: (() => {
      const d = new Date();
      d.setMonth(d.getMonth() + 1);
      return d.toISOString().slice(0, 10);
    })(),
    payment_status: "verified" as "pending" | "verified" | "rejected",
    notes: "",
  });

  const loadStudent = async () => {
    const { data, error } = await supabase
      .from("students")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      
    }

    if (data) {
      setStudent(data as Student);
    }
  };

  const loadCourses = async () => {
    const { data, error } = await supabase
      .from("student_courses")
      .select("*")
      .eq("student_id", Number(id));

    if (error) {
      
      return;
    }

    if (!data?.length) {
      setCourses([]);
      return;
    }

    const courseIds = data.map((item) => item.course_id);

    const { data: coursesData } = await supabase
      .from("courses")
      .select("*")
      .in("id", courseIds);

    const mergedData: StudentCourse[] = data.map((item) => ({
      ...item,
      courseData: coursesData?.find((c) => c.id === item.course_id),
    }));

    mergedData.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    setCourses(mergedData);
  };

  const loadAvailableCourses = async () => {
    if (!student) return;

    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .eq("is_published", true)
      .eq("is_hidden", false)
      .eq("grade", student.grade);

    if (error) {
      
      return;
    }

    setAvailableCourses((data as Course[]) || []);
  };

    const loadLoginSessions = async () => {
    const { data, error } = await supabase
      .from("student_login_sessions")
      .select("*")
      .eq("student_id", Number(id))
      .order("last_activity_at", { ascending: false });

    if (error) {
      
      return;
    }

    setLoginSessions((data as LoginSession[]) || []);
  };

  const loadSubscriptionPayments = async () => {
    const { data, error } = await supabase
      .from("subscription_payments")
      .select("*")
      .eq("student_id", Number(id))
      .order("created_at", { ascending: false });

    if (error) {
      return;
    }

    const courseIds = [...new Set((data || []).map((p: any) => p.course_id))];

    const { data: coursesData } = courseIds.length
      ? await supabase.from("courses").select("*").in("id", courseIds)
      : { data: [] as any[] };

    const merged = (data || []).map((p: any) => ({
      ...p,
      courseData: coursesData?.find((c: any) => c.id === p.course_id),
    }));

    setSubscriptionPayments(merged as SubscriptionPayment[]);
  };

  
  const loadLessonProgress = async () => {
    const { data, error } = await supabase
      .from("lesson_progress")
      .select("*")
      .eq("student_id", Number(id));

    if (error) {
      
      return;
    }

    setLessonProgress((data as LessonProgress[]) || []);
  };

  const loadExamOpensCount = async () => {
    const { count, error } = await supabase
      .from("exam_opens")
      .select("id", { count: "exact", head: true })
      .eq("student_id", Number(id));

    if (error) {
      return;
    }

    setExamOpensCount(count || 0);
  };

const loadCoursesWithProgress = async () => {
    if (!courses.length) {
      setCoursesWithProgress([]);
      return;
    }

    const courseIds = courses.map((c) => c.course_id);

    // الخطوة 1: هات كل الـ sections بتاعة الكورسات دي


    const { data: sectionsData, error: sectionsErr } = await supabase
      .from("course_sections")
      .select("id, course_id")
      .in("course_id", courseIds);



    const sectionIds = (sectionsData || []).map((s: any) => s.id);

    // الخطوة 2: هات كل دروس الفيديو (type = video) اللي جوه الـ sections دي
const { data: lessonsData } = await supabase
      .from("course_items")
      .select("id, section_id, title, type, sort_order")
      .in("section_id", sectionIds)
      .eq("type", "video")
      .order("sort_order", { ascending: true });

    // الخطوة 3: هات تقدم الطالب في كل الدروس دي
    const lessonIds = (lessonsData || []).map((l: any) => l.id);

const { data: progressData, error: progressErr } = await supabase
      .from("lesson_progress")
      .select("*")
      .eq("student_id", Number(id))
      .in("lesson_id", lessonIds.length ? lessonIds : ["00000000-0000-0000-0000-000000000000"]);


const coursesWithStats: CourseWithProgress[] = courses.map((course) => {
      // sections بتاعة الكورس ده تحديدًا
      const courseSectionIds = (sectionsData || [])
        .filter((s: any) => s.course_id === course.course_id)
        .map((s: any) => s.id);

      // دروس الكورس ده تحديدًا
      const courseLessons = (lessonsData || []).filter((l: any) =>
        courseSectionIds.includes(l.section_id)
      );

      const courseLessonIds = courseLessons.map((l: any) => l.id);

      // تقدم الطالب في دروس الكورس ده بس
      const courseProgress = (progressData || []).filter((p: any) =>
        courseLessonIds.includes(p.lesson_id)
      );

const totalLessons = courseLessons.length;
      const completedLessons = courseProgress.filter((p: any) => p.is_completed).length;
      const sumProgress = courseLessons.reduce((sum: number, l: any) => {
        const p = courseProgress.find((pr: any) => pr.lesson_id === l.id);
        return sum + (p?.progress_percent || 0);
      }, 0);
      const completionPercent = totalLessons > 0 ? Math.round(sumProgress / totalLessons) : 0;

      const lastProgress = [...courseProgress].sort((a: any, b: any) =>
        new Date(b.last_watched_at || 0).getTime() - new Date(a.last_watched_at || 0).getTime()
      )[0];

      const lastLesson = lastProgress
        ? courseLessons.find((l: any) => l.id === lastProgress.lesson_id)
        : null;

      // قائمة تفصيلية لكل درس
      const lessons: LessonDetail[] = courseLessons.map((l: any) => {
        const p = courseProgress.find((pr: any) => pr.lesson_id === l.id);
        return {
          id: l.id,
          title: l.title,
          sortOrder: l.sort_order || 0,
          isCompleted: p?.is_completed || false,
          progressPercent: p?.progress_percent || 0,
          lastWatchedAt: p?.last_watched_at || null,
          watchedSeconds: p?.watched_seconds || 0,
          videoDuration: p?.video_duration || 0,
        };
      });

      // حساب عدد الأيام منذ آخر مشاهدة
      const daysSinceLastWatch = lastProgress?.last_watched_at
        ? Math.floor(
            (Date.now() - new Date(lastProgress.last_watched_at).getTime()) / (1000 * 60 * 60 * 24)
          )
        : null;

      // هل الطالب متعثر؟
      // - اشترك من أكتر من 5 أيام ومفيش أي مشاهدة خالص
      // - أو آخر مشاهدة كانت من أكتر من 5 أيام والكورس لسه مش مكتمل
      const daysSinceEnrolled = course.created_at
        ? Math.floor((Date.now() - new Date(course.created_at).getTime()) / (1000 * 60 * 60 * 24))
        : 0;

      const isStalled =
        completionPercent < 100 &&
        ((!lastProgress && daysSinceEnrolled >= 5) ||
          (daysSinceLastWatch !== null && daysSinceLastWatch >= 5));

      return {
        ...course,
        totalLessons,
        completedLessons,
        completionPercent,
        lastLesson: lastLesson?.title || "-",
        lastWatchedAt: lastProgress?.last_watched_at || null,
        lessons,
        daysSinceLastWatch,
        isStalled,
        needsFollowup: (course as any).needs_followup || false,
        followupNote: (course as any).followup_note || null,
      };
    });

    setCoursesWithProgress(coursesWithStats);
  };

  const loadExamResults = async () => {
    const { data } = await supabase
      .from("exam_results")
      .select(`*, exams (title)`)
      .eq("student_id", Number(id))
      .order("submitted_at", { ascending: false });

    if (!data) return;

    // هات أسماء الكورسات بتاعة كل امتحان عن طريق course_items
    const examIds = data.map((r: any) => r.exam_id).filter(Boolean);

    let courseTitleMap: Record<string, string> = {};

    if (examIds.length > 0) {
      const { data: itemsData } = await supabase
        .from("course_items")
        .select(`
          exam_id,
          section_id,
          course_sections (
            course_id,
            courses ( title )
          )
        `)
        .in("exam_id", examIds)
        .eq("type", "quiz");

      (itemsData || []).forEach((item: any) => {
        const title = item.course_sections?.courses?.title;
        if (item.exam_id && title) {
          courseTitleMap[String(item.exam_id)] = title;
        }
      });
    }

    const merged = data.map((r: any) => ({
      ...r,
      courseTitle: courseTitleMap[String(r.exam_id)] || "-",
    }));

    setExamResults(merged as ExamResult[]);
  };

  const loadHomeworkResults = async () => {
    const { data, error } = await supabase
      .from("homework_submissions")
      .select(`
        *,
        homeworks (
          id,
          title,
          total_score,
          due_date,
          course_sections (
            id,
            course_id,
            courses ( id, title )
          )
        )
      `)
      .eq("student_id", Number(id))
      .order("submitted_at", { ascending: false });

    if (error) {
      return;
    }

    if (data) {
      setHomeworkResults(data as HomeworkSubmission[]);
    }
  };

  const toggleFollowup = async (course: CourseWithProgress) => {
    const newValue = !course.needsFollowup;
    let note = course.followupNote;

    if (newValue) {
      note = window.prompt("اكتب ملاحظة قصيرة عن سبب المتابعة (اختياري):", course.followupNote || "") || "";
    }

    const { error } = await supabase
      .from("student_courses")
      .update({
        needs_followup: newValue,
        followup_note: newValue ? note : null,
        followup_flagged_at: newValue ? new Date().toISOString() : null,
      })
      .eq("id", course.id);

    if (error) {
      showToast("حصل خطأ أثناء تحديث حالة المتابعة");
      return;
    }

    loadCoursesWithProgress();
  };

  const [expandedCourseId, setExpandedCourseId] = useState<number | null>(null);

    const toggleCourseActive = async (course: CourseWithProgress) => {
    const newActive = !course.active;
    const confirmed = window.confirm(
      newActive ? "هل تريد تفعيل هذا الكورس للطالب؟" : "هل تريد إلغاء تفعيل هذا الكورس للطالب؟"
    );
    if (!confirmed) return;

    const { data, error } = await supabase
      .from("student_courses")
      .update({ active: newActive })
      .eq("id", course.id)
      .select();

    if (error) {
      showToast("حصل خطأ أثناء تحديث حالة الكورس: " + error.message);
      return;
    }

    if (!data || data.length === 0) {
      showToast("لم يتم التحديث. غالبًا صلاحيات قاعدة البيانات (RLS) لا تسمح بتعديل هذا الجدول.");
      return;
    }

    await loadCourses();
  };


  const deleteCourse = async (courseId: number) => {
    const confirmed = window.confirm("هل أنت متأكد من حذف الكورس؟");
    if (!confirmed) return;

    await supabase.from("student_courses").delete().eq("id", courseId);

    const { data: remainingCourses } = await supabase
      .from("student_courses")
      .select("id")
      .eq("student_id", Number(id));

    if (!remainingCourses || remainingCourses.length === 0) {
      await supabase
        .from("students")
        .update({ subscription_status: "expired" })
        .eq("id", id);
    }

    await loadCourses();
    await loadStudent();
  };
  
const addCourse = async () => {
    if (!selectedCourse) return;

    const alreadyExists = courses.some((c) => String(c.course_id) === String(selectedCourse));

    if (alreadyExists) {
      showToast("الطالب مشترك بالفعل في هذا الكورس");
      return;
    }

    const { data, error } = await supabase
      .from("student_courses")
      .insert({
        student_id: Number(id),
        course_id: selectedCourse,
        active: true,
        subscription_type: "إداري",
      })
      .select();

    if (error) {
      showToast(error.message);
      return;
    }

    await supabase
      .from("students")
      .update({ subscription_status: "active" })
      .eq("id", id);

    setShowCourseModal(false);
    setSelectedCourse("");
    await loadCourses();
    await loadStudent();
  };

  const generateInvoiceNumber = async (): Promise<string> => {
    const { data } = await supabase
      .from("subscription_payments")
      .select("invoice_number")
      .order("id", { ascending: false })
      .limit(1);

    const last = data?.[0]?.invoice_number as string | undefined;
    const lastNum = last ? parseInt(last.replace("INV-", ""), 10) : 0;
    const nextNum = (isNaN(lastNum) ? 0 : lastNum) + 1;
    return `INV-${String(nextNum).padStart(5, "0")}`;
  };

  const openAddSubscriptionModal = () => {
    const start = new Date();
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);

    setEditingPaymentId(null);
    setSubForm({
      course_id: availableCourses[0] ? String(availableCourses[0].id) : "",
      student_type: "online",
      payment_method: "vodafone_cash",
      amount: SUBSCRIPTION_PRICING.online,
      payer_phone: "",
      subscription_code: "",
      start_date: start.toISOString().slice(0, 10),
      end_date: end.toISOString().slice(0, 10),
      payment_status: "verified",
      notes: "",
    });
    setShowAddSubscriptionModal(true);
  };

  const openRenewSubscriptionModal = (course: CourseWithProgress) => {
    const start = new Date();
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);

    const type: "online" | "center" = student?.type === "online" ? "online" : "center";

    setEditingPaymentId(null);
    setSubForm({
      course_id: String(course.course_id),
      student_type: type,
      payment_method: "vodafone_cash",
      amount: SUBSCRIPTION_PRICING[type],
      payer_phone: "",
      subscription_code: "",
      start_date: start.toISOString().slice(0, 10),
      end_date: end.toISOString().slice(0, 10),
      payment_status: "verified",
      notes: "",
    });
    setShowAddSubscriptionModal(true);
  };

  const openEditSubscriptionModal = (payment: SubscriptionPayment) => {
    setEditingPaymentId(payment.id);
    setSubForm({
      course_id: payment.course_id,
      student_type: payment.student_type,
      payment_method: payment.payment_method,
      amount: payment.amount,
      payer_phone: payment.payer_phone || "",
      subscription_code: payment.subscription_code || "",
      start_date: payment.subscription_start_date.slice(0, 10),
      end_date: payment.subscription_end_date.slice(0, 10),
      payment_status: payment.payment_status === "cancelled" ? "pending" : payment.payment_status,
      notes: payment.notes || "",
    });
    setShowAddSubscriptionModal(true);
  };

  const deleteSubscriptionPayment = async (paymentId: number) => {
    const confirmed = window.confirm("هل أنت متأكد من حذف عملية الاشتراك دي؟ الإجراء ده مش قابل للتراجع.");
    if (!confirmed) return;

    const payment = subscriptionPayments.find((p) => p.id === paymentId);

    setDeletingPaymentId(paymentId);

    const { data, error } = await supabase
      .from("subscription_payments")
      .delete()
      .eq("id", paymentId)
      .select();

    if (error) {
      setDeletingPaymentId(null);
      showToast("حصل خطأ أثناء حذف الاشتراك: " + error.message);
      return;
    }

    if (!data || data.length === 0) {
      setDeletingPaymentId(null);
      showToast("لم يتم حذف الاشتراك. غالبًا صلاحيات قاعدة البيانات (RLS) لا تسمح بحذف هذا الجدول.");
      return;
    }

    // لو الدفعة اللي اتمسحت كانت مؤكدة، لازم نتأكد إن مفيش دفعة تانية مؤكدة
    // لنفس الكورس قبل ما نلغي تفعيله للطالب
    if (payment?.payment_status === "verified" && payment.course_id) {
      const { data: remainingVerified } = await supabase
        .from("subscription_payments")
        .select("id")
        .eq("student_id", Number(id))
        .eq("course_id", payment.course_id)
        .eq("payment_status", "verified");

      if (!remainingVerified || remainingVerified.length === 0) {
        await supabase
          .from("student_courses")
          .update({ active: false })
          .eq("student_id", Number(id))
          .eq("course_id", payment.course_id);
      }
    }

    setDeletingPaymentId(null);

    await Promise.all([loadSubscriptionPayments(), loadCourses(), loadStudent()]);
  };

  const saveSubscriptionPayment = async () => {
    const originalPayment = editingPaymentId
      ? subscriptionPayments.find((p) => p.id === editingPaymentId)
      : null;

    if (!subForm.course_id) {
      showToast("اختر الكورس أولاً");
      return;
    }
    if (!subForm.amount || Number(subForm.amount) <= 0) {
      showToast("المبلغ يجب أن يكون أكبر من صفر");
      return;
    }
    if (
      (subForm.payment_method === "vodafone_cash" || subForm.payment_method === "instapay") &&
      !subForm.payer_phone.trim()
    ) {
      showToast("رقم الموبايل المحول منه مطلوب");
      return;
    }
    if (subForm.payment_status === "verified" && !subForm.subscription_code.trim()) {
      showToast("كود الاشتراك مطلوب عند تأكيد الدفع");
      return;
    }
    if (new Date(subForm.end_date) <= new Date(subForm.start_date)) {
      showToast("تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية");
      return;
    }

    setSavingSubscription(true);

    try {
      if (subForm.payment_status === "verified" && subForm.subscription_code.trim()) {
        const { data: existingCode } = await supabase
          .from("subscription_payments")
          .select("id")
          .eq("subscription_code", subForm.subscription_code.trim())
          .eq("payment_status", "verified")
          .maybeSingle();

        if (existingCode) {
          showToast("هذا الكود مستخدم بالفعل في اشتراك آخر");
          setSavingSubscription(false);
          return;
        }
      }

      const payload: any = {
        student_id: Number(id),
        course_id: subForm.course_id,
        student_type: subForm.student_type,
        subscription_type: "monthly",
        amount: Number(subForm.amount),
        payment_method: subForm.payment_method,
        payer_phone: subForm.payer_phone.trim() || null,
        payment_status: subForm.payment_status,
        payment_verified_at: subForm.payment_status === "verified" ? new Date().toISOString() : null,
        subscription_start_date: subForm.start_date,
        subscription_end_date: subForm.end_date,
        subscription_code: subForm.subscription_code.trim() || null,
        notes: subForm.notes.trim() || null,
      };

      if (editingPaymentId) {
        const { error: updateError } = await supabase
          .from("subscription_payments")
          .update(payload)
          .eq("id", editingPaymentId);

        if (updateError) {
          showToast("حدث خطأ أثناء تعديل الاشتراك: " + updateError.message);
          setSavingSubscription(false);
          return;
        }
      } else {
        payload.invoice_number = await generateInvoiceNumber();

        const { error: insertError } = await supabase.from("subscription_payments").insert(payload);

        if (insertError) {
          showToast("حدث خطأ أثناء حفظ الاشتراك: " + insertError.message);
          setSavingSubscription(false);
          return;
        }
      }

      // لو ده تعديل وكان فيه تغيير في الكورس أو الحالة اتحولت من "مؤكد" لحاجة تانية،
      // نتأكد إن الكورس القديم يتلغي تفعيله لو مفيش دفعة تانية مؤكدة ليه
      if (
        originalPayment &&
        originalPayment.payment_status === "verified" &&
        (originalPayment.course_id !== subForm.course_id || subForm.payment_status !== "verified")
      ) {
        const { data: remainingVerified } = await supabase
          .from("subscription_payments")
          .select("id")
          .eq("student_id", Number(id))
          .eq("course_id", originalPayment.course_id)
          .eq("payment_status", "verified")
          .neq("id", editingPaymentId as number);

        if (!remainingVerified || remainingVerified.length === 0) {
          await supabase
            .from("student_courses")
            .update({ active: false })
            .eq("student_id", Number(id))
            .eq("course_id", originalPayment.course_id);
        }
      }

      if (subForm.payment_status === "verified") {
        const { data: existingCourseSub } = await supabase
          .from("student_courses")
          .select("id")
          .eq("student_id", Number(id))
          .eq("course_id", subForm.course_id)
          .maybeSingle();

        if (existingCourseSub) {
          await supabase
            .from("student_courses")
            .update({
              active: true,
              expires_at: new Date(subForm.end_date).toISOString(),
              subscription_type: "كود اشتراك",
            })
            .eq("id", existingCourseSub.id);
        } else {
          await supabase.from("student_courses").insert({
            student_id: Number(id),
            course_id: subForm.course_id,
                active: true,
            subscription_type: "كود اشتراك",
            expires_at: new Date(subForm.end_date).toISOString(),
          });
        }

        await supabase
          .from("students")
          .update({
            subscription_status: "active",
            subscription_end_date: subForm.end_date,
          })
          .eq("id", id);
      }

      await Promise.all([loadSubscriptionPayments(), loadCourses(), loadStudent()]);

      setShowAddSubscriptionModal(false);
      setSavingSubscription(false);
      setEditingPaymentId(null);
      showToast(editingPaymentId ? "تم تعديل الاشتراك بنجاح" : "تم حفظ الاشتراك بنجاح");
    } catch (err: any) {
      showToast(err?.message || "حدث خطأ غير متوقع أثناء حفظ الاشتراك");
      setSavingSubscription(false);
    }
  };

 const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

 const downloadInvoiceAsImage = async () => {
    if (!invoiceCardRef.current || !selectedInvoice) return;
    setDownloadingImage(true);
    try {
      const dataUrl = await toPng(invoiceCardRef.current, {
        backgroundColor: "#ffffff",
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement("a");
      link.download = `فاتورة-${selectedInvoice.invoice_number}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error(err);
      showToast("حدث خطأ أثناء إنشاء الصورة");
    } finally {
      setDownloadingImage(false);
    }
  };

  const buildWhatsappMessage = (payment: SubscriptionPayment) => {
    const courseName = payment.courseData?.title || "الكورس";
    const typeLabel = payment.student_type === "online" ? "Online" : "Center";

    return `تم تأكيد اشتراكك في منصة مستر زياد ربيع بنجاح.

اسم الكورس: ${courseName}
نوع الاشتراك: ${typeLabel}
مدة الاشتراك: شهر
قيمة الاشتراك: ${payment.amount} جنيه

كود الاشتراك:
${payment.subscription_code || "-"}

تاريخ بداية الاشتراك:
${new Date(payment.subscription_start_date).toLocaleDateString("ar-EG-u-nu-latn")}

تاريخ انتهاء الاشتراك:
${new Date(payment.subscription_end_date).toLocaleDateString("ar-EG-u-nu-latn")}

طريقة التفعيل:
ادخل إلى المنصة ثم اختر "تفعيل الاشتراك"، وبعدها اختر "${courseName}" وأدخل كود الاشتراك.

في حالة وجود أي مشكلة أثناء التفعيل، تواصل معنا على WhatsApp.`;
  };

  const paymentStatusBadge = (status: string) => {
    const map: Record<string, { label: string; className: string }> = {
      pending: {
        label: "قيد المراجعة",
        className: "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400",
      },
      verified: {
        label: "تم التأكيد",
        className: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400",
      },
      rejected: {
        label: "مرفوض",
        className: "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400",
      },
      cancelled: {
        label: "ملغي",
        className: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
      },
    };
    const conf = map[status] || map.pending;
    return (
      <span className={`px-2 py-1 rounded-lg text-xs font-black whitespace-nowrap ${conf.className}`}>
        {conf.label}
      </span>
    );
  };

  const subscriptionStatusBadge = (payment: SubscriptionPayment) => {
    if (payment.payment_status !== "verified") {
      return (
        <span className="px-2 py-1 rounded-lg text-xs font-black whitespace-nowrap bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
          -
        </span>
      );
    }
    const isActive = new Date(payment.subscription_end_date) > new Date();
    return isActive ? (
      <span className="px-2 py-1 rounded-lg text-xs font-black whitespace-nowrap bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400">
        نشط
      </span>
    ) : (
      <span className="px-2 py-1 rounded-lg text-xs font-black whitespace-nowrap bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
        منتهي
      </span>
    );
  };

const sendAnnouncement = async () => {
  if (!student) return;

  if (!announcementMessage.trim()) {
    showToast("اكتب الرسالة أولاً");
    return;
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      showToast("يجب تسجيل الدخول أولاً");
      return;
    }

    // 1) إنشاء الإشعار
    const { data: notification, error: notificationError } =
      await supabase
        .from("notifications")
        .insert({
          title: "رسالة من المستر",
          content: announcementMessage,
          type: "announcement",
          target_type: "student",
          target_value: String(student.id),
          recipient_count: 1,
          created_by: user.id,
          is_sent: true,
          sent_at: new Date().toISOString(),
          is_pinned: false,
          is_active: true,
          icon: "bell",
          color: "#10B981",
        })
        .select()
        .single();

    if (notificationError) {
      
      showToast("حدث خطأ أثناء إنشاء الإشعار");
      return;
    }

    // 2) ربط الإشعار بالطالب
    const { error: readError } = await supabase
      .from("notification_reads")
      .insert({
        notification_id: notification.id,
        student_id: student.id,
        read_at: null,
      });

    if (readError) {

      // حذف الإشعار لو فشل ربطه بالطالب
      await supabase
        .from("notifications")
        .delete()
        .eq("id", notification.id);

      showToast("حدث خطأ أثناء إرسال الإشعار للطالب");
      return;
    }

    showToast("تم إرسال الرسالة بنجاح");

    setAnnouncementMessage("");
    setAnnouncementPriority("important");
    setShowAnnouncementModal(false);
  } catch (error) {
    
    showToast("حدث خطأ أثناء الإرسال");
  }
};

  const generateNewPassword = async () => {
    if (!student) return;

    setPasswordError("");
    setPasswordLoading(true);
    setNewPassword("");
    setCopied(false);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(
        "https://ffkuhskhzmhjwrbyswjm.supabase.co/functions/v1/admin-reset-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({ phone: student.phone }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setPasswordError(result.error || "حدث خطأ أثناء توليد كلمة المرور");
        setPasswordLoading(false);
        return;
      }

      setNewPassword(result.new_password);
      setPasswordLoading(false);
    } catch (err) {
      setPasswordError("حدث خطأ في الاتصال بالسيرفر");
      setPasswordLoading(false);
    }
  };

  const copyPassword = () => {
    navigator.clipboard.writeText(newPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clearRegisterAttempts = async () => {
    if (!student) return;

    const confirmed = window.confirm(
      `هل تريد إلغاء الحظر المؤقت لمحاولات التسجيل الخاصة برقم ${student.phone}؟`
    );
    if (!confirmed) return;

    setClearingAttempts(true);

    // نجرب كل الأشكال المحتملة لرقم الموبايل (بصفر - من غير صفر - بكود الدولة)
    const rawPhone = student.phone.trim();
    const digitsOnly = rawPhone.replace(/\D/g, "");
    const withoutLeadingZero = digitsOnly.replace(/^0+/, "");
    const possibleFormats = [
      ...new Set([
        rawPhone,
        digitsOnly,
        withoutLeadingZero,
        "0" + withoutLeadingZero,
        "20" + withoutLeadingZero,
        "+20" + withoutLeadingZero,
      ]),
    ];

    let totalAffected = 0;
    let lastError: string | null = null;

    for (const format of possibleFormats) {
      const { data, error } = await supabase.rpc("clear_register_attempts", {
        p_identifier: format,
      });

      if (error) {
        lastError = error.message;
        continue;
      }

      totalAffected += Number(data) || 0;
    }

    setClearingAttempts(false);

    if (lastError && totalAffected === 0) {
      showToast("حصل خطأ أثناء إلغاء الحظر: " + lastError);
      return;
    }

    if (totalAffected === 0) {
      showToast("لم يتم العثور على سجل حظر بهذا الرقم. جرب تتأكد من رقم الطالب أو يبقى مفيش حظر أصلاً.");
      return;
    }

    showToast("تم إلغاء الحظر بنجاح، يقدر الطالب يحاول يسجل تاني دلوقتي");
  };

  const toggleStudentStatus = async () => {
    if (!student) return;

    const confirmed = window.confirm(
      student.is_blocked ? "هل تريد تفعيل هذا الطالب؟" : "هل تريد إيقاف هذا الطالب؟"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("students")
      .update({
        is_blocked: !student.is_blocked,
        status: !student.is_blocked ? "موقوف" : "نشط",
      })
      .eq("id", student.id);

    if (error) {
      showToast(error.message);
      return;
    }

    loadStudent();
  };

  useEffect(() => {
    if (student) {
      loadAvailableCourses();
    }
  }, [student]);

  useEffect(() => {
    loadCoursesWithProgress();
  }, [courses, lessonProgress]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        loadStudent(),
        loadCourses(),
        loadExamResults(),
        loadHomeworkResults(),
        loadLessonProgress(),
        loadLoginSessions(),
        loadSubscriptionPayments(),
        loadExamOpensCount()
      ]);
      setLoading(false);
    };
    loadData();
  }, [id]);

  if (loading) {
    return (
      <DashboardLayout type="instructor" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-[#6323E6] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400 font-bold">جاري تحميل بيانات الطالب...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!student) {
    return (
      <DashboardLayout type="instructor" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <AlertCircle className="mx-auto text-gray-300 dark:text-gray-700 mb-4" size={64} />
            <p className="text-gray-600 dark:text-gray-400 font-bold text-lg">الطالب غير موجود</p>
            <Button onClick={() => navigate(-1)} className="mt-4 bg-[#6323E6] hover:bg-[#4E18BF]">
              العودة
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const uniqueCourses = [...new Set(courses.map((c) => c.course_id))];
  const coursesNeedingAttention = coursesWithProgress.filter((c) => c.needsFollowup || c.isStalled).length;
  const pendingPaymentsCount = subscriptionPayments.filter((p) => p.payment_status === "pending").length;
  const ungradedHomeworkCount = homeworkResults.filter((h) => h.grade === null || h.grade === undefined).length;

  // حساب حالة الاشتراك الحقيقية من الكورسات الفعلية (مش من عمود الطالب المخزّن)
  const now = new Date();
  const activeCourseSubs = coursesWithProgress.filter(
    (c) => c.active && (!c.expires_at || new Date(c.expires_at) > now)
  );
  const realSubscriptionStatus: "active" | "expired" =
    activeCourseSubs.length > 0 ? "active" : "expired";
  const permanentActiveExists = activeCourseSubs.some((c) => !c.expires_at);
  const activeExpiryDates = activeCourseSubs
    .map((c) => c.expires_at)
    .filter((d): d is string => !!d);
  const realSubscriptionEndDate =
    activeExpiryDates.length > 0
      ? activeExpiryDates.reduce((latest, d) =>
          new Date(d) > new Date(latest) ? d : latest
        )
      : null;

  // ── ملخص الاشتراكات والمدفوعات ──────────────────────────
  const verifiedPayments = subscriptionPayments.filter((p) => p.payment_status === "verified");
  const latestVerifiedPayment = verifiedPayments.length
    ? [...verifiedPayments].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )[0]
    : null;
  const daysRemaining = latestVerifiedPayment
    ? Math.ceil(
        (new Date(latestVerifiedPayment.subscription_end_date).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24)
      )
    : null;

  const filteredSubPayments = subscriptionPayments.filter((p) => {
    if (
      subPaymentsSearch.trim() &&
      !p.invoice_number.toLowerCase().includes(subPaymentsSearch.trim().toLowerCase())
    ) {
      return false;
    }
    if (subPaymentsFilter === "all") return true;
    if (subPaymentsFilter === "online") return p.student_type === "online";
    if (subPaymentsFilter === "center") return p.student_type === "center";
    if (subPaymentsFilter === "verified") return p.payment_status === "verified";
    if (subPaymentsFilter === "rejected") return p.payment_status === "rejected";
    if (subPaymentsFilter === "active")
      return p.payment_status === "verified" && new Date(p.subscription_end_date) > new Date();
    if (subPaymentsFilter === "expired")
      return p.payment_status === "verified" && new Date(p.subscription_end_date) <= new Date();
    return true;
  });

  // نحسب دلوقتي من بيانات coursesWithProgress الحقيقية بدل الأعمدة المخزنة القديمة
  const realTotalLessons = coursesWithProgress.reduce((sum, c) => sum + c.totalLessons, 0);
  const realWatchedLessons = coursesWithProgress.reduce((sum, c) => sum + c.completedLessons, 0);
  const lessonsPercent = realTotalLessons > 0 ? Math.round((realWatchedLessons / realTotalLessons) * 100) : 0;

  const realTotalWatchMinutes = Math.round(
    lessonProgress.reduce((sum, p) => sum + (p.watched_seconds || 0), 0) / 60
  );

  const homeworkPercent = student.total_homework > 0 ? Math.round((student.completed_homework / student.total_homework) * 100) : 0;
  const overallProgress = Math.round((lessonsPercent + homeworkPercent) / 2);

  const totalScores = examResults.reduce((sum, exam) => sum + (exam.score || 0), 0);
  const averageScore = examResults.length > 0 ? Math.round(totalScores / examResults.length) : 0;
  const highestScore = examResults.length > 0 ? Math.max(...examResults.map((e) => e.score || 0)) : 0;
  const lowestScore = examResults.length > 0 ? Math.min(...examResults.map((e) => e.score || 0)) : 0;
  
  // الواجبات المسلّمة فعليًا (submitted_at موجود)
  const completedHomework = homeworkResults.length;
  const totalHomework = student.total_homework || completedHomework;
  const remainingHomework = Math.max(totalHomework - completedHomework, 0);

  // متوسط الدرجات كنسبة مئوية من الدرجة الكلية لكل واجب
  const homeworkScores = homeworkResults.filter(
    (h) => h.grade !== null && h.grade !== undefined
  );
  const avgHomeworkScore = homeworkScores.length > 0
    ? Math.round(
        homeworkScores.reduce((sum, h) => {
          const total = h.homeworks?.total_score || 100;
          return sum + (h.grade! / total) * 100;
        }, 0) / homeworkScores.length
      )
    : 0;

const totalWatchHours = Math.floor(realTotalWatchMinutes / 60);
  const remainingMinutes = realTotalWatchMinutes % 60;

  const lastWatchedProgress = lessonProgress.sort((a, b) => 
    new Date(b.last_watched_at || 0).getTime() - new Date(a.last_watched_at || 0).getTime()
  )[0];

  return (
    <DashboardLayout type="instructor" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}>
      {toast && (
        <div
          key={toast.id}
          className="fixed top-5 left-1/2 -translate-x-1/2 sm:left-auto sm:right-5 sm:translate-x-0 z-[100] w-[92%] sm:w-full max-w-sm bg-white dark:bg-[#1A1A1A] rounded-xl shadow-2xl border border-gray-200 dark:border-[#2A2A2A] overflow-hidden animate-in slide-in-from-top-3 fade-in duration-300"
        >
          <div className="flex items-start justify-between gap-3 px-4 py-3">
            <p className="text-sm font-bold text-gray-800 dark:text-gray-100 text-right flex-1">
              {toast.message}
            </p>
            <button
              onClick={() => setToast(null)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors flex-shrink-0"
            >
              <X size={16} />
            </button>
          </div>

          <div className="h-1 w-full bg-gray-100 dark:bg-[#2A2A2A] overflow-hidden">
            <div
              key={toast.id}
              className="h-full bg-gradient-to-r from-emerald-400 via-purple-500 to-pink-500"
              style={{
                animation: "toast-shrink 4s linear forwards",
              }}
            />
          </div>
        </div>
      )}

      <style>{`
        @keyframes toast-shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>

        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="ins-hero"
        >

          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="ins-ic w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/10 backdrop-blur border border-white/10 flex items-center justify-center text-xl font-black overflow-hidden flex-shrink-0 relative">
                {student.avatar_url ? (
                  <img src={student.avatar_url} alt={student.full_name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-white">{student.full_name?.charAt(0)}</span>
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl lg:text-2xl font-black truncate">{student.full_name}</h1>
              </div>
            </div>

            <Button
              onClick={() => navigate(`/instructor/students/edit/${student.id}`)}
              className="flex items-center gap-1.5 h-9 sm:h-10 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-xl border border-white/20 px-3 sm:px-4 text-xs sm:text-sm font-bold text-white transition-colors flex-shrink-0"
            >
              تعديل البيانات
            </Button>
          </div>
        </motion.div>

        <div className="space-y-6 max-w-7xl mx-auto">
          <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-3xl shadow-sm">
            <CardContent className="p-4 lg:p-6">
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={() => setShowCourseModal(true)}
                  className="bg-[#6323E6] hover:bg-[#4E18BF] text-white rounded-xl font-bold shadow-md h-12"
                >
                  <Plus size={18} className="ml-2" />
                  إضافة كورس
                </Button>

                <Button
                  onClick={() => navigate(`/instructor/wallets?student=${student.id}`)}
                  className="bg-[#EACD2C] hover:bg-[#DDBF1F] !text-[#17112B] rounded-xl font-bold h-12"
                >
                  <Wallet size={18} className="ml-2" />
                  اشحن المحفظة
                </Button>

                <Button
                  variant="outline"
                  onClick={() => {
                    setShowPasswordModal(true);
                    setNewPassword("");
                    setPasswordError("");
                  }}
                  className="border-2 border-purple-200 text-purple-600 hover:bg-purple-50 dark:border-purple-900 dark:text-purple-400 dark:hover:bg-purple-950/30 rounded-xl font-bold h-12 transition-all duration-300"
                >
                  <KeyRound size={18} className="ml-2" />
                  توليد باسورد جديد
                </Button>
                <Button
                  variant="outline"
                  onClick={clearRegisterAttempts}
                  disabled={clearingAttempts}
                  className="border-2 border-amber-200 text-amber-600 !hover:bg-amber-50 hover:!bg-amber-50 dark:border-amber-900 dark:text-amber-400 hover:dark:!bg-amber-950/30 rounded-xl font-bold h-12 transition-all duration-300 disabled:opacity-70"
                >
                  <Unlock size={18} className="ml-2" />
                  {clearingAttempts ? "جاري الإلغاء..." : "إلغاء حظر التسجيل"}
                </Button>
                <Button
                  variant="outline"
                  onClick={toggleStudentStatus}
                  className={`border-2 rounded-xl font-bold h-12 transition-all duration-300 ${
                    student.is_blocked
                      ? "border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                      : "border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                  }`}
                >
                  <Power size={18} className="ml-2" />
                  {student.is_blocked ? "تفعيل الطالب" : "إيقاف الطالب"}
                </Button>
              </div>
            </CardContent>
          </Card>
          {coursesWithProgress.some((c) => c.needsFollowup || c.isStalled) && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/20 px-5 py-4 flex items-center gap-3">
              <AlertCircle className="text-amber-600 flex-shrink-0" size={20} />
              <p className="text-sm font-bold text-amber-700 dark:text-amber-400">
                {coursesWithProgress.filter((c) => c.needsFollowup).length} كورس محتاج متابعة
                {" • "}
                {coursesWithProgress.filter((c) => !c.needsFollowup && c.isStalled).length} كورس متعثر —
                راجع قسم "الاشتراكات والكورسات" تحت
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] border-t-4 border-t-sky-500 bg-white dark:bg-[#111111] p-4 lg:p-5 shadow-sm hover:shadow-lg transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">محاضرة مشاهدة</p>
                <div className="w-8 h-8 rounded-full bg-sky-50 dark:bg-sky-950/30 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="text-sky-600" size={16} />
                </div>
              </div>
              <h3 className="text-2xl lg:text-3xl font-black text-sky-600">{realWatchedLessons}</h3>
            </div>

            <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] border-t-4 border-t-emerald-500 bg-white dark:bg-[#111111] p-4 lg:p-5 shadow-sm hover:shadow-lg transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">واجب محلول</p>
                <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="text-emerald-600" size={16} />
                </div>
              </div>
              <h3 className="text-2xl lg:text-3xl font-black text-emerald-600">{completedHomework}</h3>
            </div>

            <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] border-t-4 border-t-amber-500 bg-white dark:bg-[#111111] p-4 lg:p-5 shadow-sm hover:shadow-lg transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">كورس مشترك</p>
                <div className="w-8 h-8 rounded-full bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center flex-shrink-0">
                  <GraduationCap className="text-amber-600" size={16} />
                </div>
              </div>
              <h3 className="text-2xl lg:text-3xl font-black text-amber-500">{uniqueCourses.length}</h3>
            </div>

            <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] border-t-4 border-t-gray-300 dark:border-t-gray-600 bg-white dark:bg-[#111111] p-4 lg:p-5 shadow-sm hover:shadow-lg transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">نسبة الإنجاز</p>
                <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
                  <Activity className="text-gray-500" size={16} />
                </div>
              </div>
              <h3 className="text-2xl lg:text-3xl font-black text-gray-900 dark:text-white">{lessonsPercent}%</h3>
            </div>

            <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] border-t-4 border-t-[#6323E6] bg-white dark:bg-[#111111] p-4 lg:p-5 shadow-sm hover:shadow-lg transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">مرات فتح الاختبار</p>
                <div className="w-8 h-8 rounded-full bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center flex-shrink-0">
                  <FileText className="text-[#6323E6]" size={16} />
                </div>
              </div>
              <h3 className="text-2xl lg:text-3xl font-black text-[#6323E6]">{examOpensCount}</h3>
            </div>
          </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {[
              { key: "overview", label: "نظرة عامة", icon: <User size={16} />, count: 0 },
              { key: "courses", label: "الكورسات", icon: <BookOpen size={16} />, count: coursesNeedingAttention },
              { key: "payments", label: "المدفوعات", icon: <Receipt size={16} />, count: pendingPaymentsCount },
              { key: "homework", label: "الواجبات والامتحانات", icon: <FileText size={16} />, count: ungradedHomeworkCount },
              { key: "activity", label: "النشاط والأجهزة", icon: <Monitor size={16} />, count: 0 },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                className={`flex items-center gap-2 h-11 px-4 rounded-xl text-sm font-bold whitespace-nowrap transition-colors flex-shrink-0 ${
                  activeTab === tab.key
                    ? "bg-[#6323E6] text-white shadow-md"
                    : "bg-white dark:bg-[#111111] text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-[#2A2A2A] hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                }`}
              >
                {tab.icon}
                {tab.label}
                {tab.count > 0 && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black flex items-center justify-center ${
                      activeTab === tab.key ? "bg-white/25 text-white" : "bg-red-500 text-white"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {activeTab === "overview" && (
          <>
          <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-3xl shadow-sm">
            <CardContent className="p-6 lg:p-8">
              <div className="mb-6">
                <h2 className="text-2xl lg:text-3xl font-black text-gray-900 dark:text-white mb-2">بيانات الطالب</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">معلومات الطالب الأساسية</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
                <InfoCardItem label="الصف الدراسي" value={student.grade} icon={<GraduationCap size={18} />} />
                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-4 border border-gray-100 dark:border-[#2A2A2A] hover:border-[#6323E6] transition-all duration-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Monitor size={18} className="text-gray-500 dark:text-gray-400" />
                    <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">نوع الطالب</p>
                  </div>
                  <span
                    className={`inline-block px-2 py-1 rounded-lg text-xs font-black border whitespace-nowrap ${
                      student.type === "online"
                        ? "bg-purple-50 text-[#6323E6] border-purple-200 dark:bg-purple-950/30 dark:border-purple-900"
                        : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:border-amber-900"
                    }`}
                  >
                    {student.type === "online" ? "أونلاين" : "سنتر"}
                  </span>
                </div>
                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-4 border border-gray-100 dark:border-[#2A2A2A] hover:border-[#6323E6] transition-all duration-200">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Phone size={18} className="text-gray-500 dark:text-gray-400" />
                      <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">رقم الطالب</p>
                    </div>
                    {student.phone && (
                      <button
                        onClick={() => window.open(`https://wa.me/${student.phone.replace(/^0/, "20")}`, "_blank")}
                        className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center flex-shrink-0 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                        title="تواصل واتساب"
                      >
                        <MessageCircle size={13} />
                      </button>
                    )}
                  </div>
                  <p className="font-bold text-gray-900 dark:text-white text-sm" dir="ltr">{student.phone}</p>
                </div>
                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-4 border border-gray-100 dark:border-[#2A2A2A] hover:border-[#6323E6] transition-all duration-200">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Phone size={18} className="text-gray-500 dark:text-gray-400" />
                      <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">رقم ولي الأمر</p>
                    </div>
                    {student.parent_phone && (
                      <button
                        onClick={() => window.open(`https://wa.me/${student.parent_phone!.replace(/^0/, "20")}`, "_blank")}
                        className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center flex-shrink-0 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                        title="تواصل واتساب"
                      >
                        <MessageCircle size={13} />
                      </button>
                    )}
                  </div>
                  <p className="font-bold text-gray-900 dark:text-white text-sm" dir="ltr">{student.parent_phone || "-"}</p>
                </div>
                <InfoCardItem label="المحافظة" value={student.governorate || "-"} icon={<Mail size={18} />} />
                <InfoCardItem label="المدينة" value={student.city || "-"} icon={<MapPin size={18} />} />
              </div>

              <div className={`rounded-2xl p-5 border flex items-center justify-between flex-wrap gap-4 ${
                realSubscriptionStatus === "active"
                  ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900"
                  : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900"
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    realSubscriptionStatus === "active" ? "bg-emerald-100 dark:bg-emerald-900/40" : "bg-red-100 dark:bg-red-900/40"
                  }`}>
                    {realSubscriptionStatus === "active" ? (
                      <CheckCircle2 className="text-emerald-600" size={22} />
                    ) : (
                      <XCircle className="text-red-600" size={22} />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-0.5">حالة الاشتراك</p>
                    <p className={`font-black text-base ${
                      realSubscriptionStatus === "active" ? "text-emerald-600" : "text-red-600"
                    }`}>
                      {realSubscriptionStatus === "active" ? "نشط" : "منتهي"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-0.5">تاريخ انتهاء الاشتراك</p>
                  <p className="font-bold text-gray-900 dark:text-white text-sm">
                    {permanentActiveExists
                      ? "اشتراك دائم"
                      : realSubscriptionEndDate
                      ? new Date(realSubscriptionEndDate).toLocaleDateString("ar-EG-u-nu-latn")
                      : "-"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-3xl shadow-sm">
            <CardContent className="p-6 lg:p-8">
              <div className="mb-6">
                <h2 className="text-2xl lg:text-3xl font-black text-gray-900 dark:text-white mb-2">نظرة عامة على الأداء</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">ملخص شامل لتقدم ونشاط الطالب</p>
              </div>

              <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-6 border border-gray-100 dark:border-[#2A2A2A] mb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-black text-gray-900 dark:text-white">التقدم الكلي في جميع الكورسات</h3>
                  <span className="text-3xl font-black text-[#6323E6]">{overallProgress}%</span>
                </div>
                <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#6323E6] to-[#4E18BF] rounded-full transition-all duration-500"
                    style={{ width: `${overallProgress}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-4 border border-gray-100 dark:border-[#2A2A2A]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center flex-shrink-0">
                      <BookOpen size={14} className="text-[#6323E6]" />
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">المحاضرات</p>
                  </div>
                  <p className="text-gray-900 dark:text-white font-black text-lg">
                    {realTotalLessons > 0 ? `${realWatchedLessons} / ${realTotalLessons}` : "لا يوجد دروس بعد"}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-4 border border-gray-100 dark:border-[#2A2A2A]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 size={14} className="text-emerald-600" />
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">الواجبات</p>
                  </div>
                  <p className="text-gray-900 dark:text-white font-black text-lg">
                    {student.completed_homework || 0} / {student.total_homework || 0}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-4 border border-gray-100 dark:border-[#2A2A2A]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      (student.attendance_percentage || 0) >= 80
                        ? "bg-emerald-50 dark:bg-emerald-950/30"
                        : (student.attendance_percentage || 0) >= 50
                        ? "bg-amber-50 dark:bg-amber-950/30"
                        : "bg-red-50 dark:bg-red-950/30"
                    }`}>
                      <TrendingUp size={14} className={
                        (student.attendance_percentage || 0) >= 80
                          ? "text-emerald-600"
                          : (student.attendance_percentage || 0) >= 50
                          ? "text-amber-600"
                          : "text-red-600"
                      } />
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">الحضور</p>
                  </div>
                  <p className={`font-black text-lg ${
                    (student.attendance_percentage || 0) >= 80
                      ? "text-emerald-600"
                      : (student.attendance_percentage || 0) >= 50
                      ? "text-amber-600"
                      : "text-red-600"
                  }`}>
                    {student.attendance_percentage || 0}%
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-4 border border-gray-100 dark:border-[#2A2A2A]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center flex-shrink-0">
                      <Clock size={14} className="text-[#6323E6]" />
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">وقت المشاهدة</p>
                  </div>
                  <p className="text-gray-900 dark:text-white font-black text-lg">
                    {totalWatchHours}س {remainingMinutes}د
                  </p>
                </div>
              </div>

              {lastWatchedProgress?.last_watched_at && (
                <div className="mt-4 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <Calendar size={14} />
                  آخر مشاهدة: {new Date(lastWatchedProgress.last_watched_at).toLocaleDateString("ar-EG-u-nu-latn")}
                </div>
              )}
            </CardContent>
          </Card>
          </>
          )}

          {activeTab === "courses" && (
          <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] border-r-4 border-r-[#6323E6] rounded-3xl shadow-sm overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-[#2A2A2A]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
                    <BookOpen className="text-[#6323E6]" size={20} />
                  </div>
                  <div>
                    <h3 className="font-black text-gray-900 dark:text-white">الاشتراكات والكورسات</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{uniqueCourses.length} كورس</p>
                  </div>
                </div>
              </div>

{coursesWithProgress.length > 0 ? (
                <div className="p-6 space-y-4">
                  {coursesWithProgress.map((course) => (
                    <div
                      key={course.id}
                      className={`rounded-2xl p-5 border transition-all ${
                        course.needsFollowup
                          ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900"
                          : course.isStalled
                          ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900"
                          : "bg-gray-50 dark:bg-[#1A1A1A] border-gray-100 dark:border-[#2A2A2A] hover:border-[#6323E6]"
                      }`}
                    >
                      <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
                        <div className="flex-1 min-w-[200px]">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <h4 className="font-black text-gray-900 dark:text-white">{course.courseData?.title}</h4>
                            {course.needsFollowup && (
                              <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                                يحتاج متابعة
                              </span>
                            )}
                            {!course.needsFollowup && course.isStalled && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                                متعثر
                              </span>
                            )}
                            {course.expires_at && new Date(course.expires_at) < new Date() && (
                              <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                                الاشتراك منتهي
                              </span>
                            )}
                            {!course.active && (
                              <span className="px-2 py-0.5 rounded-full bg-gray-400 text-white text-[10px] font-bold">
                                غير مفعّل
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap text-[11px]">
                            <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-[#111111] border border-gray-200 dark:border-[#2A2A2A] text-gray-600 dark:text-gray-300 font-bold">
                              <Calendar size={11} />
                              اشترك في {course.created_at ? new Date(course.created_at).toLocaleDateString("ar-EG-u-nu-latn") : "-"}
                            </span>
                            {course.expires_at ? (
                              new Date(course.expires_at) < new Date() ? (
                                <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 font-bold">
                                  <XCircle size={11} />
                                  انتهى في {new Date(course.expires_at).toLocaleDateString("ar-EG-u-nu-latn")}
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 font-bold">
                                  <Clock size={11} />
                                  باقي {Math.max(Math.ceil((new Date(course.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)), 0)} يوم
                                </span>
                              )
                            ) : (
                              <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 font-bold">
                                ♾️ اشتراك دائم
                              </span>
                            )}
                            {course.daysSinceLastWatch !== null && (
                              <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-bold">
                                <Eye size={11} />
                                آخر مشاهدة {course.daysSinceLastWatch === 0 ? "النهاردة" : `من ${course.daysSinceLastWatch} يوم`}
                              </span>
                            )}
                          </div>
                          {course.needsFollowup && course.followupNote && (
                            <p className="text-xs text-red-600 dark:text-red-400 font-bold mt-2">
                              ملاحظة: {course.followupNote}
                            </p>
                          )}
                        </div>
<div className="flex gap-2 flex-shrink-0">
                          {(course.needsFollowup || course.isStalled) && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const phone = (student.phone || "").replace(/^0/, "20");
                                const courseName = course.courseData?.title || "الكورس";
                                const reason = course.followupNote
                                  ? ` (${course.followupNote})`
                                  : "";
                                const message = `السلام عليكم ${student.full_name}، لاحظنا إنك متأخر شوية في متابعة "${courseName}"${reason}. محتاج أي مساعدة أو فيه حاجة مش واضحة؟`;
                                window.open(
                                  `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
                                  "_blank"
                                );
                              }}
                              className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-950/30 rounded-lg text-xs font-bold h-8"
                            >
                              <Phone size={14} className="ml-1" />
                              واتساب
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleFollowup(course)}
                            className={`rounded-lg text-xs font-bold h-8 ${
                              course.needsFollowup
                                ? "text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400"
                                : "text-amber-600 border-amber-200 hover:bg-amber-50 dark:border-amber-900 dark:text-amber-400"
                            }`}
                          >
                            {course.needsFollowup ? "إلغاء المتابعة" : "تحتاج متابعة"}
                          </Button>
                          {course.expires_at &&
                            Math.ceil((new Date(course.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) <= 7 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openRenewSubscriptionModal(course)}
                                className="text-[#6323E6] border-purple-200 hover:bg-purple-50 dark:border-purple-900 dark:text-purple-400 dark:hover:bg-purple-950/30 rounded-lg text-xs font-bold h-8"
                              >
                                <Receipt size={14} className="ml-1" />
                                تجديد الاشتراك
                              </Button>
                            )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleCourseActive(course)}
                            className={`rounded-lg text-xs font-bold h-8 ${
                              course.active
                                ? "text-gray-600 border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800/30"
                                : "text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                            }`}
                          >
                            <Power size={14} className="ml-1" />
                            {course.active ? "إلغاء التفعيل" : "تفعيل"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deleteCourse(course.id)}
                            className="text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30 rounded-lg text-xs font-bold h-8"
                          >
                            <Trash2 size={14} className="ml-1" />
                            حذف
                          </Button>
                        </div>
                      </div>
                      
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-gray-600 dark:text-gray-400">نسبة الإنجاز</span>
                          <span className="text-sm font-black text-[#6323E6]">{course.completionPercent}%</span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#6323E6] to-[#4E18BF] rounded-full transition-all duration-500"
                            style={{ width: `${course.completionPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 mb-3">
                        <div className="bg-white dark:bg-[#111111] rounded-xl p-3 border border-gray-100 dark:border-[#2A2A2A]">
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold mb-1">محاضرات مكتملة</p>
                          <p className="font-black text-sm text-gray-900 dark:text-white">{course.completedLessons} / {course.totalLessons}</p>
                        </div>
                        <div className="bg-white dark:bg-[#111111] rounded-xl p-3 border border-gray-100 dark:border-[#2A2A2A]">
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold mb-1">وقت المشاهدة</p>
                          <p className="font-black text-sm text-gray-900 dark:text-white" dir="ltr">
                            {formatWatchTime(course.lessons.reduce((sum, l) => sum + (l.watchedSeconds || 0), 0))}
                          </p>
                        </div>
                        <div className="bg-white dark:bg-[#111111] rounded-xl p-3 border border-gray-100 dark:border-[#2A2A2A]">
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold mb-1">آخر محاضرة</p>
                          <p className="font-bold text-xs text-gray-900 dark:text-white truncate">{course.lastLesson}</p>
                        </div>
                      </div>

                      {course.lessons.length > 0 && (
                        <button
                          onClick={() =>
                            setExpandedCourseId(expandedCourseId === course.id ? null : course.id)
                          }
                          className="text-xs font-bold text-[#6323E6] hover:text-[#4E18BF] transition-colors"
                        >
                          {expandedCourseId === course.id ? "إخفاء تفاصيل المحاضرات ▲" : "عرض تفاصيل كل محاضرة ▼"}
                        </button>
                      )}

                      {expandedCourseId === course.id && (
                        <div className="mt-3 space-y-2">
                          {course.lessons.map((lesson) => (
                            <div
                              key={lesson.id}
                              className="flex items-center justify-between bg-white dark:bg-[#111111] rounded-xl p-3 border border-gray-100 dark:border-[#2A2A2A]"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {lesson.isCompleted ? (
                                  <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0" />
                                ) : lesson.progressPercent > 0 ? (
                                  <Clock size={16} className="text-amber-500 flex-shrink-0" />
                                ) : (
                                  <XCircle size={16} className="text-gray-300 flex-shrink-0" />
                                )}
                                <p className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">
                                  {lesson.title}
                                </p>
                              </div>
                              <div className="flex items-center gap-3 flex-shrink-0 min-w-[180px]">
                                <span className="text-[10px] text-gray-400 whitespace-nowrap">
                                  {lesson.lastWatchedAt
                                    ? new Date(lesson.lastWatchedAt).toLocaleDateString("ar-EG-u-nu-latn")
                                    : "لم يشاهد"}
                                </span>
                                <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 whitespace-nowrap" dir="ltr">
                                  {formatWatchTime(lesson.watchedSeconds)} / {formatWatchTime(lesson.videoDuration)}
                                </span>
                                <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden min-w-[50px]">
                                  <div
                                    className={`h-full rounded-full transition-all duration-500 ${
                                      lesson.isCompleted
                                        ? "bg-emerald-500"
                                        : lesson.progressPercent > 0
                                        ? "bg-amber-500"
                                        : "bg-gray-300"
                                    }`}
                                    style={{ width: `${lesson.progressPercent}%` }}
                                  />
                                </div>
                                <span
                                  className={`text-xs font-black w-9 text-left ${
                                    lesson.isCompleted
                                      ? "text-emerald-600"
                                      : lesson.progressPercent > 0
                                      ? "text-amber-600"
                                      : "text-gray-400"
                                  }`}
                                >
                                  {lesson.progressPercent}%
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                
                <div className="py-16 text-center">
                  <BookOpen className="mx-auto text-gray-300 dark:text-gray-700 mb-4" size={48} />
                  <p className="text-gray-500 dark:text-gray-400 font-bold">لا توجد اشتراكات حالياً</p>
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {activeTab === "payments" && (
          <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-3xl shadow-sm overflow-hidden">
            <CardContent className="p-0">
              <div className="p-6 lg:p-8 pb-4">
                <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                  <div>
                    <h2 className="text-2xl lg:text-3xl font-black text-gray-900 dark:text-white mb-2">سجل الاشتراكات والمدفوعات</h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">تاريخ كل عمليات الدفع والاشتراك لهذا الطالب</p>
                  </div>
                  <Button
                    onClick={openAddSubscriptionModal}
                    className="bg-[#6323E6] hover:bg-[#4E18BF] text-white rounded-xl font-bold h-11 px-5"
                  >
                    <Plus size={16} className="ml-1.5" />
                    إضافة اشتراك
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">إجمالي المدفوع</p>
                    <p className="text-lg font-black text-emerald-600">
                      {verifiedPayments.reduce((sum, p) => sum + (p.amount || 0), 0)} ج.م
                    </p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">اشتراكات نشطة</p>
                    <p className="text-lg font-black text-[#6323E6]">
                      {subscriptionPayments.filter((p) => p.payment_status === "verified" && new Date(p.subscription_end_date) > new Date()).length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">قيد المراجعة</p>
                    <p className="text-lg font-black text-amber-600">{pendingPaymentsCount}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">إجمالي العمليات</p>
                    <p className="text-lg font-black text-gray-900 dark:text-white">{subscriptionPayments.length}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      value={subPaymentsSearch}
                      onChange={(e) => { setSubPaymentsSearch(e.target.value); setSubPaymentsPage(1); }}
                      placeholder="بحث برقم الفاتورة..."
                      className="w-full h-10 pr-9 pl-3 rounded-xl border border-gray-200 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] text-sm text-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-[#6323E6]"
                    />
                  </div>
                  {([
                    { key: "all", label: "الكل" },
                    { key: "verified", label: "مؤكد" },
                    { key: "pending", label: "قيد المراجعة" },
                    { key: "rejected", label: "مرفوض" },
                    { key: "active", label: "نشط" },
                    { key: "expired", label: "منتهي" },
                    { key: "online", label: "أونلاين" },
                    { key: "center", label: "سنتر" },
                  ] as { key: SubPaymentsFilterType; label: string }[]).map((f) => (
                    <button
                      key={f.key}
                      onClick={() => { setSubPaymentsFilter(f.key); setSubPaymentsPage(1); }}
                      className={`h-9 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border ${
                        subPaymentsFilter === f.key
                          ? "bg-[#6323E6] text-white border-[#6323E6]"
                          : "bg-white dark:bg-[#1A1A1A] text-gray-600 dark:text-gray-300 border-gray-200 dark:border-[#2A2A2A] hover:bg-gray-50 dark:hover:bg-[#222]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredSubPayments.length === 0 ? (
                <div className="py-16 text-center">
                  <Receipt className="mx-auto text-gray-300 dark:text-gray-700 mb-4" size={48} />
                  <p className="text-gray-500 dark:text-gray-400 font-bold">لا توجد عمليات اشتراك مسجلة بعد</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto border-t border-gray-100 dark:border-[#2A2A2A]">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-[#1A1A1A] text-gray-500 dark:text-gray-400">
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">رقم الفاتورة</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">الكورس</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">نوع الطالب</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">المبلغ</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">طريقة الدفع</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">تاريخ الاشتراك</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">تاريخ الانتهاء</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">حالة الدفع</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">حالة الاشتراك</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredSubPayments
                          .slice((subPaymentsPage - 1) * subPaymentsPerPage, subPaymentsPage * subPaymentsPerPage)
                          .map((p) => (
                            <tr
                              key={p.id}
                              onClick={() => { setSelectedInvoice(p); setShowInvoiceModal(true); }}
                              className="border-t border-gray-100 dark:border-[#2A2A2A] cursor-pointer hover:bg-[#F2EEFC] dark:hover:bg-[#171717] transition-colors"
                            >
                              <td className="px-4 py-3 font-black text-[#6323E6] whitespace-nowrap">{p.invoice_number}</td>
                              <td className="px-4 py-3 font-bold text-gray-900 dark:text-white whitespace-nowrap">{p.courseData?.title || "-"}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">{p.student_type === "online" ? "أونلاين" : "سنتر"}</td>
                              <td className="px-4 py-3 font-bold text-gray-900 dark:text-white whitespace-nowrap">{p.amount} جنيه</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">{p.payment_method === "wallet" ? "المحفظة" : p.payment_method === "vodafone_cash" ? "Vodafone Cash" : "InstaPay"}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">{new Date(p.subscription_start_date).toLocaleDateString("ar-EG-u-nu-latn")}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">{new Date(p.subscription_end_date).toLocaleDateString("ar-EG-u-nu-latn")}</td>
                              <td className="px-4 py-3">{paymentStatusBadge(p.payment_status)}</td>
                              <td className="px-4 py-3">{subscriptionStatusBadge(p)}</td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); openEditSubscriptionModal(p); }}
                                    className="w-8 h-8 rounded-lg border border-purple-200 dark:border-purple-900 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/30 flex items-center justify-center transition-colors"
                                  >
                                    <Pencil size={14} />
                                  </button>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); deleteSubscriptionPayment(p.id); }}
                                    disabled={deletingPaymentId === p.id}
                                    className="w-8 h-8 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center transition-colors disabled:opacity-40"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between px-4 py-4 border-t border-gray-100 dark:border-[#2A2A2A]">
                    <span className="text-xs font-bold text-[#6323E6]">
                      {(subPaymentsPage - 1) * subPaymentsPerPage + 1} -{" "}
                      {Math.min(subPaymentsPage * subPaymentsPerPage, filteredSubPayments.length)} من {filteredSubPayments.length}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSubPaymentsPage((p) => Math.max(1, p - 1))}
                        disabled={subPaymentsPage === 1}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                      >
                        ‹
                      </button>
                      <span className="w-8 h-8 rounded-lg bg-[#6323E6] text-white flex items-center justify-center text-xs font-black">
                        {subPaymentsPage}
                      </span>
                      <button
                        onClick={() =>
                          setSubPaymentsPage((p) => (p * subPaymentsPerPage < filteredSubPayments.length ? p + 1 : p))
                        }
                        disabled={subPaymentsPage * subPaymentsPerPage >= filteredSubPayments.length}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                      >
                        ›
                      </button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
          )}

          {activeTab === "homework" && (
          <>
          <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-3xl shadow-sm overflow-hidden">
            <CardContent className="p-0">
              <div className="p-6 lg:p-8 pb-4">
                <h2 className="text-2xl lg:text-3xl font-black text-gray-900 dark:text-white mb-2">الواجبات</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">إحصائيات وسجل الواجبات المسلّمة</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">واجبات مسلّمة</p>
                    <p className="text-lg font-black text-gray-900 dark:text-white">{completedHomework} / {totalHomework}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">لسه محتاجة تصحيح</p>
                    <p className="text-lg font-black text-amber-600">{ungradedHomeworkCount}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">متوسط الدرجات</p>
                    <p className={`text-lg font-black ${avgHomeworkScore >= 80 ? "text-emerald-600" : avgHomeworkScore >= 50 ? "text-amber-600" : "text-red-600"}`}>
                      {homeworkScores.length > 0 ? `${avgHomeworkScore}%` : "-"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">واجبات متبقية</p>
                    <p className="text-lg font-black text-gray-900 dark:text-white">{remainingHomework}</p>
                  </div>
                </div>
              </div>

              {homeworkResults.length === 0 ? (
                <div className="py-16 text-center">
                  <FileText className="mx-auto text-gray-300 dark:text-gray-700 mb-4" size={48} />
                  <p className="text-gray-500 dark:text-gray-400 font-bold">لا توجد واجبات محلولة</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto border-t border-gray-100 dark:border-[#2A2A2A]">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-[#1A1A1A] text-gray-500 dark:text-gray-400">
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">#</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">اسم الواجب</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">الكورس</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">الدرجة</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">النسبة</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">الحالة</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">تاريخ التسليم</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">تاريخ التصحيح</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">الملف</th>
                        </tr>
                      </thead>
                      <tbody>
                        {homeworkResults
                          .slice((homeworksPage - 1) * homeworksPerPage, homeworksPage * homeworksPerPage)
                          .map((hw, idx) => {
                            const total = hw.homeworks?.total_score || 100;
                            const hasGrade = hw.grade !== null && hw.grade !== undefined;
                            const percent = hasGrade ? Math.round((hw.grade! / total) * 100) : null;
                            const courseTitle = hw.homeworks?.course_sections?.courses?.title || "-";

                            return (
                              <tr key={hw.id} className="border-t border-gray-100 dark:border-[#2A2A2A]">
                                <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                                  {(homeworksPage - 1) * homeworksPerPage + idx + 1}
                                </td>
                                <td className="px-4 py-3 font-bold text-gray-900 dark:text-white whitespace-nowrap">
                                  {hw.homeworks?.title || `واجب #${hw.homework_id}`}
                                </td>
                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                  {courseTitle}
                                </td>
                                <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                                  {hasGrade ? `${hw.grade} / ${total}` : "-"}
                                </td>
                                <td className="px-4 py-3">
                                  {hasGrade ? (
                                    <span
                                      className={`font-black ${
                                        percent! >= 80
                                          ? "text-emerald-600"
                                          : percent! >= 50
                                          ? "text-amber-600"
                                          : "text-red-600"
                                      }`}
                                    >
                                      {percent}%
                                    </span>
                                  ) : (
                                    "-"
                                  )}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`px-2 py-1 rounded-lg text-xs font-black whitespace-nowrap ${
                                      hasGrade
                                        ? "bg-[#F3EEFF] text-[#6323E6] dark:bg-[#1E103D] dark:text-[#6323E6]"
                                        : "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400"
                                    }`}
                                  >
                                    {hasGrade ? "تم التصحيح" : "بانتظار التصحيح"}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                  {hw.submitted_at ? new Date(hw.submitted_at).toLocaleString("ar-EG-u-nu-latn") : "-"}
                                </td>
                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                  {hw.graded_at ? new Date(hw.graded_at).toLocaleString("ar-EG-u-nu-latn") : "-"}
                                </td>
                                <td className="px-4 py-3">
                                  {hw.file_url ? (
                                    <a
                                      href={safeUrl(hw.file_url)}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[#6323E6] hover:text-[#4E18BF] font-bold text-xs underline whitespace-nowrap"
                                    >
                                      عرض الملف
                                    </a>
                                  ) : (
                                    <span className="text-gray-400 text-xs">-</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between px-4 py-4 border-t border-gray-100 dark:border-[#2A2A2A]">
                    <span className="text-xs font-bold text-[#6323E6]">
                      {(homeworksPage - 1) * homeworksPerPage + 1} -{" "}
                      {Math.min(homeworksPage * homeworksPerPage, homeworkResults.length)} من {homeworkResults.length}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setHomeworksPage((p) => Math.max(1, p - 1))}
                        disabled={homeworksPage === 1}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                      >
                        ‹
                      </button>
                      <span className="w-8 h-8 rounded-lg bg-[#6323E6] text-white flex items-center justify-center text-xs font-black">
                        {homeworksPage}
                      </span>
                      <button
                        onClick={() =>
                          setHomeworksPage((p) => (p * homeworksPerPage < homeworkResults.length ? p + 1 : p))
                        }
                        disabled={homeworksPage * homeworksPerPage >= homeworkResults.length}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                      >
                        ›
                      </button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
          

          <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-3xl shadow-sm overflow-hidden">
            <CardContent className="p-0">
              <div className="p-6 lg:p-8 pb-4">
                <h2 className="text-2xl lg:text-3xl font-black text-gray-900 dark:text-white mb-2">الامتحانات</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">نتائج وسجل الاختبارات</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">عدد المحاولات</p>
                    <p className="text-lg font-black text-gray-900 dark:text-white">{examResults.length}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">متوسط الدرجات</p>
                    <p className="text-lg font-black text-[#6323E6]">{examResults.length > 0 ? averageScore : "-"}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">أعلى درجة</p>
                    <p className="text-lg font-black text-emerald-600">{examResults.length > 0 ? highestScore : "-"}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#1A1A1A] p-4">
                    <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">أقل درجة</p>
                    <p className="text-lg font-black text-red-600">{examResults.length > 0 ? lowestScore : "-"}</p>
                  </div>
                </div>
              </div>

              {examResults.length === 0 ? (
                <div className="py-16 text-center">
                  <Award className="mx-auto text-gray-300 dark:text-gray-700 mb-4" size={48} />
                  <p className="text-gray-500 dark:text-gray-400 font-bold">لم يتم أداء أي اختبارات</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto border-t border-gray-100 dark:border-[#2A2A2A]">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-[#1A1A1A] text-gray-500 dark:text-gray-400">
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">#</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">اسم الامتحان</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">المحاولة</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">الكورس</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">عدد الأسئلة</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">المحلولة</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">الصحيحة</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">الدرجة</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">وقت البدء</th>
                          <th className="text-right font-bold px-4 py-3 whitespace-nowrap">وقت الانتهاء</th>
                        </tr>
                      </thead>
                      <tbody>
                        {examResults
                          .slice((examsPage - 1) * examsPerPage, examsPage * examsPerPage)
                          .map((exam, idx) => (
                            <tr key={exam.id} className="border-t border-gray-100 dark:border-[#2A2A2A]">
                              <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                                {(examsPage - 1) * examsPerPage + idx + 1}
                              </td>
                              <td className="px-4 py-3 font-bold text-gray-900 dark:text-white whitespace-nowrap">
                                {exam.exams?.title || `اختبار #${exam.exam_id}`}
                              </td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                                {(exam as any).attempt_number ?? "-"}
                              </td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {exam.courseTitle || "-"}
                              </td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                                {exam.total_questions ?? "-"}
                              </td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                                {exam.answered_questions ?? "-"}
                              </td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                                {exam.correct_answers ?? "-"}
                              </td>
                              <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                                {exam.score ?? "-"}
                              </td>
                              
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {exam.started_at ? new Date(exam.started_at).toLocaleString("ar-EG-u-nu-latn") : "-"}
                              </td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {exam.completed_at
                                  ? new Date(exam.completed_at).toLocaleString("ar-EG-u-nu-latn")
                                  : exam.submitted_at
                                  ? new Date(exam.submitted_at).toLocaleString("ar-EG-u-nu-latn")
                                  : "-"}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between px-4 py-4 border-t border-gray-100 dark:border-[#2A2A2A]">
                    <span className="text-xs font-bold text-[#6323E6]">
                      {(examsPage - 1) * examsPerPage + 1} -{" "}
                      {Math.min(examsPage * examsPerPage, examResults.length)} من {examResults.length}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setExamsPage((p) => Math.max(1, p - 1))}
                        disabled={examsPage === 1}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                      >
                        ‹
                      </button>
                      <span className="w-8 h-8 rounded-lg bg-[#6323E6] text-white flex items-center justify-center text-xs font-black">
                        {examsPage}
                      </span>
                      <button
                        onClick={() =>
                          setExamsPage((p) => (p * examsPerPage < examResults.length ? p + 1 : p))
                        }
                        disabled={examsPage * examsPerPage >= examResults.length}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                      >
                        ›
                      </button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
          </>
          )}

          {activeTab === "activity" && (
          <>
          <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-3xl shadow-sm">
            <CardContent className="p-6 lg:p-8">
              <div className="mb-6">
                <h2 className="text-2xl lg:text-3xl font-black text-gray-900 dark:text-white mb-2">نشاط الطالب</h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm">آخر الأنشطة والتفاعلات</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-5 border border-gray-100 dark:border-[#2A2A2A]">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
                      <Calendar className="text-[#6323E6]" size={20} />
                    </div>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400">آخر دخول</p>
                  </div>
                  <p className="font-bold text-gray-900 dark:text-white text-sm">
                    {student.last_login ? new Date(student.last_login).toLocaleString("ar-EG-u-nu-latn") : "لم يسجل دخول بعد"}
                  </p>
                </div>

                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-5 border border-gray-100 dark:border-[#2A2A2A]">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
                      <Monitor className="text-[#6323E6]" size={20} />
                    </div>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400">آخر جهاز استخدمه</p>
                  </div>
                  <p className="font-bold text-gray-900 dark:text-white text-sm">
                    {loginSessions[0]
                      ? `${loginSessions[0].device_type || "-"} • ${loginSessions[0].os || "-"} • ${loginSessions[0].browser || "-"}`
                      : student.device_name || "غير محدد"}
                  </p>
                </div>

                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-5 border border-gray-100 dark:border-[#2A2A2A]">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
                      <Activity className="text-[#6323E6]" size={20} />
                    </div>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400">إجمالي مرات الدخول</p>
                  </div>
                  <p className="font-black text-gray-900 dark:text-white text-xl">{loginSessions.length}</p>
                </div>

                <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-5 border border-gray-100 dark:border-[#2A2A2A]">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
                      <Monitor className="text-[#6323E6]" size={20} />
                    </div>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400">عدد الأجهزة المستخدمة</p>
                  </div>
                  <p className="font-black text-gray-900 dark:text-white text-xl">
                    {new Set(loginSessions.map((s) => s.device_name).filter(Boolean)).size || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-3xl shadow-sm overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-[#2A2A2A]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
                    <Monitor className="text-[#6323E6]" size={20} />
                  </div>
                  <div>
                    <h3 className="font-black text-gray-900 dark:text-white">سجل الأجهزة وتسجيلات الدخول</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{loginSessions.length} تسجيل</p>
                  </div>
                </div>
              </div>

              {loginSessions.length > 0 ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-[#1A1A1A] text-gray-500 dark:text-gray-400">
                          <th className="text-right font-bold px-6 py-3 whitespace-nowrap">نوع الجهاز</th>
                          <th className="text-right font-bold px-6 py-3 whitespace-nowrap">اسم الجهاز</th>
                          <th className="text-right font-bold px-6 py-3 whitespace-nowrap">نظام التشغيل</th>
                          <th className="text-right font-bold px-6 py-3 whitespace-nowrap">المتصفح</th>
                          <th className="text-right font-bold px-6 py-3 whitespace-nowrap">آخر نشاط</th>
                          <th className="text-right font-bold px-6 py-3 whitespace-nowrap">تاريخ تسجيل الدخول</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loginSessions
                          .slice((sessionsPage - 1) * sessionsPerPage, sessionsPage * sessionsPerPage)
                          .map((s) => (
                            <tr key={s.id} className="border-t border-gray-100 dark:border-[#2A2A2A]">
                              <td className="px-6 py-4 font-bold text-gray-900 dark:text-white whitespace-nowrap">{s.device_type || "-"}</td>
                              <td className="px-6 py-4 text-gray-600 dark:text-gray-300 whitespace-nowrap">{s.device_name || "Unknown"}</td>
                              <td className="px-6 py-4 text-gray-600 dark:text-gray-300 whitespace-nowrap">{s.os || "-"}</td>
                              <td className="px-6 py-4 text-gray-600 dark:text-gray-300 whitespace-nowrap">{s.browser || "-"}</td>
                              <td className="px-6 py-4 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {new Date(s.last_activity_at).toLocaleString("ar-EG-u-nu-latn")}
                              </td>
                              <td className="px-6 py-4 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {new Date(s.first_login_at).toLocaleString("ar-EG-u-nu-latn")}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-[#2A2A2A]">
                    <span className="text-xs font-bold text-[#6323E6]">
                      {(sessionsPage - 1) * sessionsPerPage + 1} - {Math.min(sessionsPage * sessionsPerPage, loginSessions.length)} من {loginSessions.length}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSessionsPage((p) => Math.max(1, p - 1))}
                        disabled={sessionsPage === 1}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                      >
                        ‹
                      </button>
                      <span className="w-8 h-8 rounded-lg bg-[#6323E6] text-white flex items-center justify-center text-xs font-black">
                        {sessionsPage}
                      </span>
                      <button
                        onClick={() =>
                          setSessionsPage((p) =>
                            p * sessionsPerPage < loginSessions.length ? p + 1 : p
                          )
                        }
                        disabled={sessionsPage * sessionsPerPage >= loginSessions.length}
                        className="w-8 h-8 rounded-lg border border-gray-200 dark:border-[#2A2A2A] flex items-center justify-center disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                      >
                        ›
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-16 text-center">
                  <Monitor className="mx-auto text-gray-300 dark:text-gray-700 mb-4" size={48} />
                  <p className="text-gray-500 dark:text-gray-400 font-bold">لا يوجد سجل تسجيل دخول بعد</p>
                </div>
              )}
            </CardContent>
          </Card>
          </>
          )}
        </div>

      {showAnnouncementModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#111111] w-full max-w-[650px] rounded-3xl shadow-2xl overflow-hidden border border-gray-200 dark:border-[#2A2A2A]">
            <div className="p-6 border-b border-gray-100 dark:border-[#2A2A2A]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
                  <Bell className="text-[#6323E6]" size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-gray-900 dark:text-white">رسالة خاصة للطالب</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">ستظهر هذه الرسالة لهذا الطالب فقط أسفل شريط التنقل.</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="font-bold text-sm mb-2 block">أهمية الرسالة</label>
                <select
                  value={announcementPriority}
                  onChange={(e) => setAnnouncementPriority(e.target.value)}
                  className="w-full h-12 rounded-xl border border-gray-200 dark:border-[#2A2A2A] bg-white dark:bg-[#1A1A1A] px-4"
                >
                  <option value="normal">عادية</option>
                  <option value="important">مهمة</option>
                  <option value="urgent">عاجلة</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-sm mb-2 block">الرسالة</label>
                <textarea
                  rows={6}
                  value={announcementMessage}
                  onChange={(e) => setAnnouncementMessage(e.target.value)}
                  placeholder="اكتب الرسالة التي ستظهر لهذا الطالب..."
                  className="w-full rounded-xl border border-gray-200 dark:border-[#2A2A2A] bg-white dark:bg-[#1A1A1A] p-4 resize-none"
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 dark:border-[#2A2A2A] flex gap-3">
              <Button
                onClick={sendAnnouncement}
                className="flex-1 bg-[#6323E6] hover:bg-[#4E18BF] text-white rounded-xl h-12 font-black"
              >
                إرسال الرسالة
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowAnnouncementModal(false)}
                className="flex-1 rounded-xl h-12 font-black"
              >
                إلغاء
              </Button>
            </div>
          </div>
        </div>
      )}

      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#111111] w-full max-w-[480px] rounded-3xl shadow-2xl overflow-hidden border border-gray-200 dark:border-[#2A2A2A]">
            <div className="p-6 border-b border-gray-100 dark:border-[#2A2A2A]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
                  <KeyRound className="text-purple-600" size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-gray-900 dark:text-white">توليد كلمة مرور جديدة</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">للطالب: {student.full_name}</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {!newPassword && !passwordLoading && (
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-7">
                  سيتم توليد كلمة مرور عشوائية جديدة لهذا الطالب وتحديثها فورًا.
                  تأكد من إرسالها للطالب مباشرة بعد النسخ (عبر واتساب مثلاً)، حيث لن تظهر هذه الكلمة مرة أخرى.
                </p>
              )}

              {passwordLoading && (
                <div className="flex flex-col items-center justify-center py-6 gap-3">
                  <div className="w-8 h-8 border-4 border-[#6323E6] border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">جاري توليد كلمة المرور...</p>
                </div>
              )}

              {passwordError && (
                <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl p-4">
                  <p className="text-sm text-red-700 dark:text-red-400 font-bold">{passwordError}</p>
                </div>
              )}

              {newPassword && (
                <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-5">
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-2">كلمة المرور الجديدة:</p>
                  <div className="flex items-center gap-2">
                    <span
                      dir="ltr"
                      className="flex-1 bg-white dark:bg-[#1A1A1A] rounded-xl px-4 py-3 font-black text-lg tracking-wider text-gray-900 dark:text-white text-center border border-gray-200 dark:border-[#2A2A2A]"
                    >
                      {newPassword}
                    </span>
                    <button
                      onClick={copyPassword}
                      className="h-12 w-12 flex-shrink-0 rounded-xl bg-[#6323E6] hover:bg-[#4E18BF] text-white flex items-center justify-center transition-colors"
                    >
                      {copied ? <Check size={20} /> : <Copy size={20} />}
                    </button>
                  </div>
                  {copied && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-2 text-center">تم النسخ بنجاح ✓</p>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-100 dark:border-[#2A2A2A] flex gap-3">
              {!newPassword ? (
                <>
                  <Button
                    onClick={generateNewPassword}
                    disabled={passwordLoading}
                    className="flex-1 bg-[#6323E6] hover:bg-[#4E18BF] text-white rounded-xl h-12 font-black disabled:opacity-70"
                  >
                    {passwordLoading ? "جاري التوليد..." : "توليد كلمة المرور"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowPasswordModal(false)}
                    className="flex-1 rounded-xl h-12 font-black"
                  >
                    إلغاء
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => setShowPasswordModal(false)}
                  className="flex-1 bg-[#6323E6] hover:bg-[#4E18BF] text-white rounded-xl h-12 font-black"
                >
                  تم
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {showCourseModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#111111] w-full max-w-[500px] rounded-3xl shadow-2xl p-6 border border-gray-200 dark:border-[#2A2A2A]">
            <h3 className="text-xl font-black text-gray-900 dark:text-white mb-6">إضافة كورس للطالب</h3>
            <div className="space-y-4">
              <div>
                <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">اختر الكورس</label>
                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6]"
                >
                  <option value="">اختر الكورس</option>
                  {availableCourses.length === 0 ? (
                    <option disabled>لا توجد كورسات منشورة لهذا الصف الدراسي</option>
                  ) : (
                    availableCourses.map((course) => {
                      const subscribed = courses.some((c) => String(c.course_id) === String(course.id));
                      return (
                        <option key={course.id} value={course.id} disabled={subscribed}>
                          {course.title}
                          {subscribed ? " (مشترك بالفعل)" : ""}
                        </option>
                      );
                    })
                  )}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <Button onClick={addCourse} className="flex-1 bg-[#6323E6] hover:bg-[#4E18BF] text-white rounded-xl font-black h-12">
                  إضافة
                </Button>
                <Button variant="outline" onClick={() => setShowCourseModal(false)} className="flex-1 border-2 border-gray-200 dark:border-[#2A2A2A] hover:bg-gray-50 dark:hover:bg-[#1A1A1A] rounded-xl font-black h-12">
                  إلغاء
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAddSubscriptionModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#111111] w-full max-w-[600px] max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl border border-gray-200 dark:border-[#2A2A2A]">
            <div className="p-6 border-b border-gray-100 dark:border-[#2A2A2A]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center">
                  <Receipt className="text-[#6323E6]" size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-gray-900 dark:text-white">
                    {editingPaymentId ? "تعديل الاشتراك" : "إضافة اشتراك جديد"}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">للطالب: {student.full_name}</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">الكورس</label>
                <select
                  value={subForm.course_id}
                  onChange={(e) => setSubForm((p) => ({ ...p, course_id: e.target.value }))}
                  className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6]"
                >
                  <option value="">اختر الكورس</option>
                  {availableCourses.map((course) => (
                    <option key={course.id} value={course.id}>{course.title}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">نوع الطالب</label>
                  <select
                    value={subForm.student_type}
                    onChange={(e) => {
                      const type = e.target.value as "online" | "center";
                      setSubForm((p) => ({ ...p, student_type: type, amount: SUBSCRIPTION_PRICING[type] }));
                    }}
                    className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6]"
                  >
                    <option value="online">Online</option>
                    <option value="center">Center</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">طريقة الدفع</label>
                  <select
                    value={subForm.payment_method}
                    onChange={(e) => setSubForm((p) => ({ ...p, payment_method: e.target.value as any }))}
                    className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6]"
                  >
                    <option value="vodafone_cash">Vodafone Cash</option>
                    <option value="instapay">InstaPay</option>
                    {subForm.payment_method === "wallet" && <option value="wallet">المحفظة</option>}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">المبلغ (جنيه)</label>
                  <input
                    type="number"
                    min={1}
                    value={subForm.amount}
                    onChange={(e) => setSubForm((p) => ({ ...p, amount: Number(e.target.value) }))}
                    className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6]"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">رقم الموبايل المحول منه</label>
                  <input
                    type="tel"
                    value={subForm.payer_phone}
                    onChange={(e) => setSubForm((p) => ({ ...p, payer_phone: e.target.value }))}
                    placeholder="01XXXXXXXXX"
                    dir="ltr"
                    className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6] text-center"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">كود الاشتراك</label>
                <input
                  type="text"
                  value={subForm.subscription_code}
                  onChange={(e) => setSubForm((p) => ({ ...p, subscription_code: e.target.value.toUpperCase() }))}
                  placeholder="XXXX-XXXX"
                  dir="ltr"
                  className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6] text-center tracking-widest font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">تاريخ بداية الاشتراك</label>
                  <input
                    type="date"
                    value={subForm.start_date}
                    onChange={(e) => {
                      const start = e.target.value;
                      const end = new Date(start);
                      end.setMonth(end.getMonth() + 1);
                      setSubForm((p) => ({ ...p, start_date: start, end_date: end.toISOString().slice(0, 10) }));
                    }}
                    className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6]"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">تاريخ انتهاء الاشتراك</label>
                  <input
                    type="date"
                    value={subForm.end_date}
                    onChange={(e) => setSubForm((p) => ({ ...p, end_date: e.target.value }))}
                    className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">حالة الدفع</label>
                <select
                  value={subForm.payment_status}
                  onChange={(e) => setSubForm((p) => ({ ...p, payment_status: e.target.value as any }))}
                  className="w-full h-12 border border-gray-200 dark:border-[#2A2A2A] rounded-xl px-4 bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6323E6]"
                >
                  <option value="verified">تم التأكيد</option>
                  <option value="pending">قيد المراجعة</option>
                  <option value="rejected">مرفوض</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-gray-900 dark:text-white text-sm mb-2 block">ملاحظات (اختياري)</label>
                <textarea
                  rows={3}
                  value={subForm.notes}
                  onChange={(e) => setSubForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 dark:border-[#2A2A2A] bg-white dark:bg-[#1A1A1A] p-4 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#6323E6]"
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 dark:border-[#2A2A2A] flex gap-3">
              <Button
                onClick={saveSubscriptionPayment}
                disabled={savingSubscription}
                className="flex-1 bg-[#6323E6] hover:bg-[#4E18BF] text-white rounded-xl font-black h-12 disabled:opacity-70"
              >
                {savingSubscription ? "جاري الحفظ..." : editingPaymentId ? "حفظ التعديل" : "حفظ الاشتراك"}
              </Button>
              <Button
                variant="outline"
                onClick={() => { setShowAddSubscriptionModal(false); setEditingPaymentId(null); }}
                className="flex-1 border-2 border-gray-200 dark:border-[#2A2A2A] hover:bg-gray-50 dark:hover:bg-[#1A1A1A] rounded-xl font-black h-12"
              >
                إلغاء
              </Button>
            </div>
          </div>
        </div>
      )}

      {showInvoiceModal && selectedInvoice && (
  <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
    <div className="w-full max-w-[420px] max-h-[90vh] overflow-y-auto">
      {/* ===== الجزء اللي بيتحول لصورة (الإيصال) ===== */}
      <div ref={invoiceCardRef} className="relative bg-white rounded-t-[28px] overflow-hidden">
        {/* العنوان */}
        <div className="pt-7 pb-1 px-6 text-center">
          <h2 className="text-gray-900 font-black text-xl">إيصال</h2>
          <p className="text-gray-400 text-xs font-bold mt-1.5" dir="ltr">
            معاملة {selectedInvoice.invoice_number}
          </p>
        </div>

        <div className="px-5 pb-6 pt-4 space-y-3">
          {/* الخدمة / مقدم الخدمة */}
          <div className="bg-gray-50 rounded-2xl px-5 py-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">الخدمة</span>
              <span className="text-gray-900 font-black text-sm">اشتراك كورس</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">مقدم الخدمة</span>
              <span className="text-gray-900 font-black text-sm">منصة مستر زياد ربيع</span>
            </div>
          </div>

          {/* التاريخ / الوقت */}
          <div className="bg-gray-50 rounded-2xl px-5 py-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">التاريخ</span>
              <span className="text-gray-900 font-black text-sm" dir="ltr">
                {new Date(selectedInvoice.created_at).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" })}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">الوقت</span>
              <span className="text-gray-900 font-black text-sm" dir="ltr">
                {new Date(selectedInvoice.created_at).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            </div>
          </div>

          {/* رقم الفاتورة / رقم الهاتف */}
          <div className="bg-gray-50 rounded-2xl px-5 py-4 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-400 text-[11px] font-bold whitespace-nowrap">رقم الفاتورة</span>
              <span className="text-gray-900 font-black text-sm text-left break-all" dir="ltr">
                {selectedInvoice.invoice_number}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">رقم الهاتف</span>
              <span className="text-gray-900 font-black text-sm" dir="ltr">
                {selectedInvoice.payer_phone || "-"}
              </span>
            </div>
          </div>

          {/* الحالة / الكورس / نوع الاشتراك */}
          <div className="bg-gray-50 rounded-2xl px-5 py-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">الحالة</span>
              <span
                className={`font-black text-sm ${
                  selectedInvoice.payment_status === "verified"
                    ? "text-emerald-600"
                    : selectedInvoice.payment_status === "rejected"
                    ? "text-red-600"
                    : "text-amber-600"
                }`}
              >
                {selectedInvoice.payment_status === "verified"
                  ? "عملية ناجحة"
                  : selectedInvoice.payment_status === "rejected"
                  ? "عملية مرفوضة"
                  : "قيد المراجعة"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-gray-400 text-[11px] font-bold whitespace-nowrap">الكورس</span>
              <span className="text-gray-900 font-black text-sm text-left">
                {selectedInvoice.courseData?.title || "-"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">نوع الاشتراك</span>
              <span className="text-gray-900 font-black text-sm">
                {selectedInvoice.student_type === "online" ? "Online" : "Center"}
              </span>
            </div>
          </div>

          {/* المبلغ / طريقة الدفع / رسوم الخدمة */}
          <div className="bg-gray-50 rounded-2xl px-5 py-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">المبلغ</span>
              <span className="text-gray-900 font-black text-sm" dir="ltr">
                {selectedInvoice.amount} ج.م.
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">طريقة الدفع</span>
              <span className="text-gray-900 font-black text-sm">
                {selectedInvoice.payment_method === "wallet" ? "المحفظة" : selectedInvoice.payment_method === "vodafone_cash" ? "Vodafone Cash" : "InstaPay"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-[11px] font-bold">رسوم الخدمة</span>
              <span className="text-gray-900 font-black text-sm" dir="ltr">0 ج.م.</span>
            </div>
          </div>

          {/* المبلغ الإجمالي */}
          <div className="bg-gray-50 rounded-2xl px-5 py-4 flex items-center justify-between">
            <span className="text-gray-900 font-black text-sm">المبلغ الإجمالي</span>
            <span className="text-gray-900 font-black text-base" dir="ltr">
              {selectedInvoice.amount} ج.م.
            </span>
          </div>

          {/* كود الاشتراك */}
          {selectedInvoice.subscription_code && (
            <div className="rounded-2xl border-2 border-dashed border-[#6323E6]/40 bg-[#F2EEFC] px-5 py-4 text-center">
              <p className="text-[11px] font-bold text-gray-400 mb-1.5">كود الاشتراك</p>
              <p className="text-2xl font-black text-[#6323E6] tracking-[4px]" dir="ltr">
                {selectedInvoice.subscription_code}
              </p>
            </div>
          )}

          {selectedInvoice.notes && (
            <div className="text-[11px] text-gray-400 text-center pt-1">{selectedInvoice.notes}</div>
          )}
        </div>

        {/* شريط باركود شكلي زي الإيصالات */}
        <div className="px-6 pb-6 flex items-center justify-center gap-[2px] h-8">
          {Array.from({ length: 40 }).map((_, i) => (
            <div
              key={i}
              className="bg-gray-800"
              style={{ width: i % 3 === 0 ? "2px" : "1px", height: i % 5 === 0 ? "100%" : "70%" }}
            />
          ))}
        </div>

        <p className="pb-6 text-center text-[10px] text-gray-300 font-bold">شكراً لثقتكم بمنصة مستر زياد ربيع</p>
      </div>

      {/* ===== الأزرار (مش بتتحول لصورة) ===== */}
      <div className="bg-white dark:bg-[#111111] rounded-b-[28px] border-t border-gray-100 dark:border-[#2A2A2A] p-5 space-y-3 shadow-2xl">
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => copyToClipboard(selectedInvoice.invoice_number, "invoice")}
            className="flex flex-col items-center gap-1 py-2.5 rounded-xl border border-gray-200 dark:border-[#2A2A2A] hover:bg-gray-50 dark:hover:bg-[#1A1A1A] transition-colors"
          >
            <Copy size={16} className="text-[#6323E6]" />
            <span className="text-[11px] font-bold text-gray-600 dark:text-gray-300">
              {copiedField === "invoice" ? "تم النسخ ✓" : "نسخ الفاتورة"}
            </span>
          </button>
          <button
            onClick={() => selectedInvoice.subscription_code && copyToClipboard(selectedInvoice.subscription_code, "code")}
            disabled={!selectedInvoice.subscription_code}
            className="flex flex-col items-center gap-1 py-2.5 rounded-xl border border-gray-200 dark:border-[#2A2A2A] hover:bg-gray-50 dark:hover:bg-[#1A1A1A] transition-colors disabled:opacity-40"
          >
            <Copy size={16} className="text-[#6323E6]" />
            <span className="text-[11px] font-bold text-gray-600 dark:text-gray-300">
              {copiedField === "code" ? "تم النسخ ✓" : "نسخ الكود"}
            </span>
          </button>
          <button
            onClick={() => selectedInvoice.payer_phone && copyToClipboard(selectedInvoice.payer_phone, "phone")}
            disabled={!selectedInvoice.payer_phone}
            className="flex flex-col items-center gap-1 py-2.5 rounded-xl border border-gray-200 dark:border-[#2A2A2A] hover:bg-gray-50 dark:hover:bg-[#1A1A1A] transition-colors disabled:opacity-40"
          >
            <Copy size={16} className="text-[#6323E6]" />
            <span className="text-[11px] font-bold text-gray-600 dark:text-gray-300">
              {copiedField === "phone" ? "تم النسخ ✓" : "نسخ رقم التحويل"}
            </span>
          </button>
        </div>

        <Button
          onClick={downloadInvoiceAsImage}
          disabled={downloadingImage}
          className="w-full bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl h-11 font-bold flex items-center justify-center gap-2 disabled:opacity-70"
        >
          <ImageIcon size={16} />
          {downloadingImage ? "جاري إنشاء الصورة..." : "تحميل الفاتورة كصورة"}
        </Button>

        <Button
          variant="outline"
          onClick={() => { setShowInvoiceModal(false); setSelectedInvoice(null); }}
          className="w-full rounded-xl h-11 font-bold"
        >
          إغلاق
        </Button>
      </div>
    </div>
  </div>
)}
    </DashboardLayout>
  );
}

function formatWatchTime(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "00:00";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

function InfoCardItem({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="bg-gray-50 dark:bg-[#1A1A1A] rounded-2xl p-4 border border-gray-100 dark:border-[#2A2A2A] hover:border-[#6323E6] transition-all duration-200">
      <div className="flex items-start gap-2 mb-2">
        <span className="text-gray-500 dark:text-gray-400 mt-0.5">{icon}</span>
        <p className="text-gray-500 dark:text-gray-400 text-xs font-bold">{label}</p>
      </div>
      <p className="font-bold text-gray-900 dark:text-white text-sm line-clamp-2">{value}</p>
    </div>
  );
}