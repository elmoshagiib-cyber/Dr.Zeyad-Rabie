import { useState, useRef, useEffect } from "react";
import { askForCity, CITY_READY, CITY_SAVED } from "@/features/student/components/CityPrompt";
import { Camera, Edit2, CheckCircle, Star, Trophy, BookOpen, Award, Shield, Lock, Eye, EyeOff, Loader2, ChevronDown, Receipt, Copy, Image as ImageIcon , UserRound, Phone, PhoneCall, MapPin, Hash, X} from "lucide-react";
import StudentLayout from "@/features/student/layout/StudentLayout";
import QRCode from "react-qr-code";
import { PiGraduationCapFill, PiBuildingsFill, PiGlobeHemisphereEastFill, PiHashBold } from "react-icons/pi";
import { StudentIdCard } from "@/features/student/components/StudentIdCard";
import { KTitle } from "@/components/ui/KTitle";
import { MSummary } from "@/components/mobile/MKit";
import { StudentOverview } from "@/features/student/components/StudentOverview";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Avatar } from "@/components/ui/Avatar";
import { useApp } from "@/context/AppContext";
import { useTheme } from "@/context/ThemeContext";
import { CURRENT_STUDENT, COURSES, LEADERBOARD } from "@/data/mockData";
import { supabase } from "@/lib/supabase";
import { toPng } from "html-to-image";
interface SubCourseInfo {
  id: string;
  title: string;
}

interface StudentSubscriptionPayment {
  id: number;
  invoice_number: string;
  student_type: "online" | "center";
  amount: number;
  payment_method: "vodafone_cash" | "instapay";
  payment_status: "pending" | "verified" | "rejected" | "cancelled";
  subscription_start_date: string;
  subscription_end_date: string;
  subscription_code: string | null;
  created_at: string;
  courseData?: SubCourseInfo;
}

interface LeaderboardStats {
  points: number;
  badge: "gold" | "silver" | "diamond" | "none";
  rank_in_grade: number | null;
}

function ImageCropModal({  file,
  aspect,
  shape = "rect",
  onCancel,
  onCropped,
}: {
  file: File;
  aspect: number;
  shape?: "rect" | "circle";
  onCancel: () => void;
  onCropped: (blob: Blob) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragState = useRef<{ x: number; y: number; offset: { x: number; y: number } } | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [scale, setScale] = useState(1);
  const [minScale, setMinScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [viewW, setViewW] = useState(320);

  const viewH = Math.round(viewW / aspect);

  useEffect(() => {
    const computeWidth = () => {
      const screenW = window.innerWidth;
      const maxModalWidth = Math.min(screenW - 32, 420) - 40;
      const w = Math.max(200, Math.min(360, maxModalWidth));
      setViewW(w);
    };
    computeWidth();
    window.addEventListener("resize", computeWidth);
    return () => window.removeEventListener("resize", computeWidth);
  }, []);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      const s = Math.max(viewW / img.width, viewH / img.height);
      setMinScale(s);
      setScale(s);
      setOffset({ x: 0, y: 0 });
      setImgLoaded(true);
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, viewW]);

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale, offset, imgLoaded, viewW]);

  const draw = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    canvas.width = viewW;
    canvas.height = viewH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, viewW, viewH);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (viewW - w) / 2 + offset.x, (viewH - h) / 2 + offset.y, w, h);
  };

  const clamp = (o: { x: number; y: number }, s: number) => {
    const img = imgRef.current;
    if (!img) return o;
    const w = img.width * s;
    const h = img.height * s;
    const maxX = Math.max(0, (w - viewW) / 2);
    const maxY = Math.max(0, (h - viewH) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, o.x)), y: Math.min(maxY, Math.max(-maxY, o.y)) };
  };

  const down = (e: React.MouseEvent | React.TouchEvent) => {
    const p = "touches" in e ? e.touches[0] : (e as React.MouseEvent);
    dragState.current = { x: p.clientX, y: p.clientY, offset };
  };
  const move = (e: React.MouseEvent | React.TouchEvent) => {
    if (!dragState.current) return;
    const p = "touches" in e ? e.touches[0] : (e as React.MouseEvent);
    const dx = p.clientX - dragState.current.x;
    const dy = p.clientY - dragState.current.y;
    setOffset(clamp({ x: dragState.current.offset.x + dx, y: dragState.current.offset.y + dy }, scale));
  };
  const up = () => {
    dragState.current = null;
  };

  const zoom = (v: string) => {
    const s = Number(v);
    setScale(s);
    setOffset((o) => clamp(o, s));
  };

  const confirm = () => {
    const OUT_W = aspect >= 2 ? 1200 : 800;
    const OUT_H = Math.round(OUT_W / aspect);
    const out = document.createElement("canvas");
    out.width = OUT_W;
    out.height = OUT_H;
    const ctx = out.getContext("2d");
    const img = imgRef.current;
    if (!ctx || !img) return;
    const r = OUT_W / viewW;
    const w = img.width * scale * r;
    const h = img.height * scale * r;
    ctx.drawImage(img, (OUT_W - w) / 2 + offset.x * r, (OUT_H - h) / 2 + offset.y * r, w, h);
    out.toBlob(
      (blob) => {
        if (blob) onCropped(blob);
      },
      "image/jpeg",
      0.92
    );
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[100] p-3 sm:p-4">
      <div className="bg-white dark:bg-[#111111] w-full max-w-[420px] rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden border border-gray-200 dark:border-[#2A2A2A]">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-[#2A2A2A]">
          <h3 className="font-black text-gray-900 dark:text-white text-base sm:text-lg">اقصص الصورة</h3>
        </div>
        <div className="p-4 sm:p-5 flex flex-col items-center gap-3 sm:gap-4">
          <div
            className={`relative overflow-hidden touch-none select-none bg-gray-100 dark:bg-[#1A1A1A] ${
              shape === "circle" ? "rounded-full" : "rounded-xl sm:rounded-2xl"
            }`}
            style={{ width: viewW, height: viewH }}
            onMouseDown={down}
            onMouseMove={move}
            onMouseUp={up}
            onMouseLeave={up}
            onTouchStart={down}
            onTouchMove={move}
            onTouchEnd={up}
          >
            <canvas ref={canvasRef} className="w-full h-full cursor-move" />
          </div>

          {imgLoaded && (
            <div className="w-full flex items-center gap-2 sm:gap-3">
              <span className="text-[11px] sm:text-xs text-gray-400 font-bold whitespace-nowrap">تصغير</span>
              <input
                type="range"
                min={minScale}
                max={minScale * 3}
                step={0.01}
                value={scale}
                onChange={(e) => zoom(e.target.value)}
                className="flex-1 accent-[#6323e6] dark:accent-[#6323e6]"
              />
              <span className="text-[11px] sm:text-xs text-gray-400 font-bold whitespace-nowrap">تكبير</span>
            </div>
          )}
        </div>
        <div className="p-4 sm:p-5 border-t border-gray-100 dark:border-[#2A2A2A] flex gap-2.5 sm:gap-3">
          <Button onClick={confirm} className="flex-1 bg-[#6323e6] dark:bg-[#6323e6] hover:opacity-90 text-white rounded-xl h-11 sm:h-12 font-black text-sm">
            حفظ
          </Button>
          <Button variant="outline" onClick={onCancel} className="flex-1 rounded-xl h-11 sm:h-12 font-black text-sm">
            إلغاء
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, updateUser } = useApp();
  const { isDark } = useTheme();
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(user?.name || CURRENT_STUDENT.name);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setEditing(false);
    setTimeout(() => setSaved(false), 3000);
  };

  const enrolledCourses = CURRENT_STUDENT.enrolledCourses.map(ec => ({
    ...ec,
    course: COURSES.find(c => c.id === ec.courseId),
  }));

  const myRank = LEADERBOARD.find(l => l.rank === 12);

  const achievements = [
    { icon: "🏆", title: "متفوق", desc: "حصلت على 90%+ في 3 اختبارات", earned: true },
    { icon: "🔥", title: "مثابر", desc: "7 أيام متواصلة في الدراسة", earned: true },
    { icon: "📚", title: "قارئ نشط", desc: "شاهدت 20 درس هذا الأسبوع", earned: true },
    { icon: "⭐", title: "متميز", desc: "ترتيب ضمن أفضل 10 طلاب", earned: false },
    { icon: "🎯", title: "دقيق", desc: "أجبت صح على 50 سؤال متتالي", earned: false },
    { icon: "🚀", title: "سريع التعلم", desc: "أتممت كورس في أسبوع واحد", earned: false },
  ];

  const displayUser: any = user || {
    name: CURRENT_STUDENT.name,
    code: CURRENT_STUDENT.code,
    grade: CURRENT_STUDENT.grade,
    gradeLabel: CURRENT_STUDENT.gradeLabel,
    governorate: CURRENT_STUDENT.governorate,
    phone: CURRENT_STUDENT.phone,
  };

  const [avatarUrl, setAvatarUrl] = useState(displayUser.avatar_url || "");
  const [studentType, setStudentType] = useState<string>("");
  const [studentInfo, setStudentInfo] = useState<{ phone?: string; parent_phone?: string; governorate?: string; city?: string | null } | null>(null);
  const [showAllPayments, setShowAllPayments] = useState(false);
  // الموبايل: تبويبات صفحة الحساب
  const [mTab, setMTab] = useState<"stats" | "subs" | "account">("stats");
  // المدينة اتضافت من القايمة → نحدّث الصفحة من غير ريفريش
  useEffect(() => {
    const h = (e: Event) => setStudentInfo((p) => (p ? { ...p, ...(e as CustomEvent).detail } : p));
    window.addEventListener(CITY_SAVED, h);
    return () => window.removeEventListener(CITY_SAVED, h);
  }, []);
  const mt = (t: "stats" | "subs" | "account") => (mTab === t ? "" : "max-md:hidden");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [leaderboardStats, setLeaderboardStats] = useState<LeaderboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  const [cropFile, setCropFile] = useState<File | null>(null);
const [idFlipped, setIdFlipped] = useState(false);
const [showDetails, setShowDetails] = useState(false);
const detailsRef = useRef<HTMLDivElement>(null);

const toggleDetails = () => {
  setShowDetails((v) => {
    const next = !v;
    if (next) {
      setTimeout(() => {
        detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
    return next;
  });
};

  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateImageFile = (file: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP");
      return false;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("حجم الصورة يجب ألا يتجاوز 5MB");
      return false;
    }
    return true;
  };

  const onAvatarFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !validateImageFile(file)) return;
    setCropFile(file);
  };

  const uploadAvatarBlob = async (blob: Blob) => {
    try {
      setUploadingAvatar(true);

      if (!user?.id) {
        alert("يجب تسجيل الدخول أولاً");
        return;
      }

      const filePath = `${user.id}/avatar.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, blob, { upsert: true, contentType: "image/jpeg" });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
      const avatar = `${data.publicUrl}?t=${Date.now()}`;

      const { error } = await supabase
        .from("students")
        .update({ avatar_url: avatar })
        .eq("auth_id", user.id);

      if (error) throw error;

      setAvatarUrl(avatar);
      updateUser({ avatar_url: avatar });

      alert("تم تحديث الصورة بنجاح");
    } catch (err) {
      console.error(err);
      alert("حدث خطأ أثناء رفع الصورة");
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };



  const handleCropped = (blob: Blob) => {
    uploadAvatarBlob(blob);
    setCropFile(null);
  };

 const handleCropCancel = () => {
    setCropFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

const [subscriptionPayments, setSubscriptionPayments] = useState<StudentSubscriptionPayment[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<StudentSubscriptionPayment | null>(null);
  const invoiceCardRef = useRef<HTMLDivElement>(null);
  const [downloadingImage, setDownloadingImage] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  useEffect(() => {
    const loadPayments = async () => {
      if (!user?.id) {
        setLoadingPayments(false);
        return;
      }
      setLoadingPayments(true);

      const { data: studentRow } = await supabase
        .from("students")
        .select("id, type, phone, parent_phone, governorate, city")
        .eq("auth_id", user.id)
        .single();

      if (studentRow?.type) {
        setStudentType(studentRow.type);
      }
      if (studentRow) setStudentInfo(studentRow as any);

      if (!studentRow) {
        setLoadingPayments(false);
        return;
      }

      const { data, error } = await supabase
        .from("subscription_payments")
        .select("*")
        .eq("student_id", studentRow.id)
        .order("created_at", { ascending: false });

      if (error || !data) {
        setLoadingPayments(false);
        return;
      }

      const courseIds = [...new Set(data.map((p: any) => p.course_id))];
      const { data: coursesData } = courseIds.length
        ? await supabase.from("courses").select("id, title").in("id", courseIds)
        : { data: [] as any[] };

      const merged = data.map((p: any) => ({
        ...p,
        courseData: coursesData?.find((c: any) => c.id === p.course_id),
      }));

      setSubscriptionPayments(merged as StudentSubscriptionPayment[]);
      setLoadingPayments(false);
    };

    loadPayments();
  }, [user?.id]);

  useEffect(() => {
    const loadLeaderboardStats = async () => {
      if (!user?.id) {
        setLoadingStats(false);
        return;
      }
      setLoadingStats(true);

      const { data: studentRow } = await supabase
        .from("students")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (!studentRow) {
        setLoadingStats(false);
        return;
      }

      const { data: lbData, error: lbError } = await supabase
        .from("leaderboard_view")
        .select("points, badge, rank_in_grade")
        .eq("student_id", studentRow.id)
        .maybeSingle();

      if (lbError) console.error("leaderboard_view error:", lbError);

      if (lbData) {
        setLeaderboardStats(lbData as LeaderboardStats);
        setLoadingStats(false);
        return;
      }

      const { data: pointsData, error: pointsError } = await supabase
        .from("leaderboard_points_view")
        .select("points")
        .eq("student_id", studentRow.id)
        .maybeSingle();

      if (pointsError) console.error("leaderboard_points_view error:", pointsError);

      if (pointsData) {
        setLeaderboardStats({
          points: pointsData.points || 0,
          badge: "none",
          rank_in_grade: null,
        });
      } else {
        setLeaderboardStats(null);
      }

      setLoadingStats(false);
    };

    loadLeaderboardStats();
  }, [user?.id]);

  const badgeLabelAr: Record<string, string> = {
    gold: "الذهبية",
    silver: "الفضية",
    diamond: "الماسية",
    none: "لسه مأهلتش",
  };

  const getBadgeProgress = (stats: LeaderboardStats) => {
    const { badge, points, rank_in_grade } = stats;

    if (badge === "diamond") {
      return { message: "وصلت لأعلى شارة، الشارة الماسية!", color: "#22d3ee" };
    }

    if (badge === "gold") {
      if (rank_in_grade && rank_in_grade > 20) {
        const spotsLeft = rank_in_grade - 20;
        return { message: `ناقصك ${spotsLeft} مركز عشان توصل للشارة الماسية`, color: "#22d3ee" };
      }
      return { message: "وصلت لأعلى شارة، الشارة الماسية!", color: "#22d3ee" };
    }

    if (badge === "silver") {
      const remaining = Math.max(0, 80 - points);
      return remaining > 0
        ? { message: `ناقصك ${remaining} نقطة عشان توصل للشارة الذهبية`, color: "#f59e0b" }
        : { message: "أنت جاهز للترقية للشارة الذهبية!", color: "#f59e0b" };
    }

    const remaining = Math.max(0, 50 - points);
    return remaining > 0
      ? { message: `ناقصك ${remaining} نقطة عشان تدخل لوحة الشرف`, color: "#94a3b8" }
      : { message: "أنت جاهز تدخل لوحة الشرف!", color: "#94a3b8" };
  };

    const paymentStatusBadge = (status: string) => {
    const map: Record<string, { label: string; className: string }> = {
      pending: { label: "قيد المراجعة", className: "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400" },
      verified: { label: "تم التأكيد", className: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400" },
      rejected: { label: "مرفوض", className: "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400" },
      cancelled: { label: "ملغي", className: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400" },
    };
    const conf = map[status] || map.pending;
    return (
      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap ${conf.className}`}>
        {conf.label}
      </span>
    );
  };

  const subscriptionStatusBadge = (payment: StudentSubscriptionPayment) => {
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
      alert("حدث خطأ أثناء إنشاء الصورة");
    } finally {
      setDownloadingImage(false);
    }
  };

const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const passwordStrength = () => {
    const p = newPassword;
    if (!p) return null;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    if (s <= 1) return { label: "ضعيفة", color: "#ef4444", width: "25%" };
    if (s === 2) return { label: "متوسطة", color: "#f59e0b", width: "55%" };
    if (s === 3) return { label: "جيدة", color: "#3b82f6", width: "75%" };
    return { label: "قوية جداً", color: "#22c55e", width: "100%" };
  };

  const strength = passwordStrength();

  const handleChangePassword = async () => {
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("كلمتا المرور غير متطابقتين");
      return;
    }

    setPasswordLoading(true);

    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      setPasswordError("حدث خطأ أثناء تحديث كلمة المرور، حاول مرة أخرى");
      setPasswordLoading(false);
      return;
    }

    setPasswordSuccess(true);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordLoading(false);

    setTimeout(() => setPasswordSuccess(false), 4000);
  };

  return (
    <StudentLayout>
      <div className="max-w-5xl mx-auto px-3 pb-4 pt-0 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 lg:space-y-8 max-md:flex max-md:flex-col">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={onAvatarFileSelected}
        />

        {/* Header */}
        <div
          className="page-band 
            relative overflow-hidden
            rounded-2xl sm:rounded-3xl
            px-4 sm:px-6 md:px-8
            py-5 sm:py-6 md:py-7
            flex items-center justify-between gap-4
            bg-[#6323e6] dark:bg-[#6323e6]
          "
        >
          <div className="relative z-10 text-right">
            <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl font-black text-white mb-1 sm:mb-1.5">
              <span className="max-md:hidden">الملف الشخصي</span><span className="pb-k md:hidden">الملف الشخصـــي</span>
            </h1>
            <p className="text-white/80 text-[11px] xs:text-xs sm:text-sm">
              بياناتك واشتراكاتك وإعدادات حسابك
            </p>
          </div>

          <div data-sym="Pr" data-num="59"
            className="
              page-band-icon relative z-10 flex-shrink-0
              w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11
              rounded-xl sm:rounded-2xl
              bg-white/15
              flex items-center justify-center
            "
          >
            <Shield className="text-white w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>


        {/* ═══ الموبايل: هيدر الحساب (غلاف + صورة + الاسم + تبويبات) ═══ */}
        <div className="pf md:hidden max-md:order-0" style={{ marginInline: "calc(50% - 50vw)" }}>
          <div className="relative flex flex-col items-center px-3 pt-5 text-center">
            <div className="relative">
              <span className="pf-avatar block h-[112px] w-[112px] overflow-hidden rounded-full">
                {avatarUrl || displayUser.avatar_url ? (
                  <img src={avatarUrl || displayUser.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-[#6323e6] text-[34px] font-black text-white">
                    {(editName || displayUser.name || "").trim().split(/\s+/).slice(0, 2).map((w: string) => w[0]).join("")}
                  </span>
                )}
              </span>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                aria-label="غيّر الصورة"
                className="pf-cam absolute bottom-1 left-1 flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-60"
              >
                {uploadingAvatar ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
              </button>
            </div>
            <h2 className="pf-name mt-3 text-[21px] font-black leading-tight">{editName || displayUser.name}</h2>
            <div className="pf-meta mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-[12px] font-black">
              <span className="pf-chip flex items-center gap-1.5 rounded-full px-2.5 py-1"><PiGraduationCapFill size={15} className="pf-chip-i" /> {(displayUser.grade || displayUser.gradeLabel || "").replace("الصف ", "")}</span>
              <span className="pf-chip flex items-center gap-1.5 rounded-full px-2.5 py-1">
                {studentType === "center" ? <PiBuildingsFill size={15} className="pf-chip-y" /> : <PiGlobeHemisphereEastFill size={15} className="pf-chip-y" />}
                {studentType === "center" ? "طالب سنتر" : "طالب أونلاين"}
              </span>
              {displayUser.code && <span className="pf-chip flex items-center gap-1 rounded-full px-2.5 py-1" dir="ltr"><PiHashBold size={13} className="pf-chip-i" />{displayUser.code}</span>}
            </div>
            <p className="pf-bio mt-2 max-w-[300px] text-[12.5px] font-bold leading-relaxed">بيذاكر كيمياء مع مستر زياد ربيع على منصة الكيميائي ✦</p>

            {/* تبويبات */}
            <div className="pf-seg mt-5 grid w-full grid-cols-3 rounded-full p-1">
              {([["stats", "إحصائياتي"], ["subs", "اشتراكاتي"], ["account", "بياناتي"]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setMTab(k)} className={`h-10 rounded-full text-[13px] font-black transition-colors ${mTab === k ? "pf-seg-on" : "pf-seg-off"}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <style>{`
            .pf-cover { background: #6323e6; }
            html.dark .pf-cover { background: #180B36; }
            .pf-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px); background-size: 22px 22px; }
            .pf-ring { position: absolute; width: 220px; height: 220px; left: -60px; top: -90px; border-radius: 50%; border: 26px solid rgba(255,255,255,.07); }
            .pf-avatar { box-shadow: 0 0 0 5px #FFFFFF, 0 0 0 7px #6323e6; }
            html.dark .pf-avatar { box-shadow: 0 0 0 5px #000000, 0 0 0 7px #EACD2C; }
            .pf-cam { background: #EACD2C; color: #1F0A50; box-shadow: 0 0 0 3px #FFFFFF; }
            html.dark .pf-cam { box-shadow: 0 0 0 3px #000000; }
            .pf-name { color: #14101F; } html.dark .pf-name { color: #FFFFFF; }
            .pf-meta { color: #3F3A4D; } html.dark .pf-meta { color: #E4E4EA; }
            .pf-chip { background: #F2F2F3; } html.dark .pf-chip { background: #18181C; box-shadow: inset 0 0 0 1px #26262C; }
            .pf-chip-i { color: #6323e6; } html.dark .pf-chip-i { color: #BB9FFB; } @media (max-width: 767px) { html.dark .pf-chip-i { color: #EACD2C; } }
            .pf-chip-y { color: #B8960F; } html.dark .pf-chip-y { color: #EACD2C; }
            .pf-bio { color: #74747C; } html.dark .pf-bio { color: #8E8E98; }
            .pf-seg { background: #F2F2F3; } html.dark .pf-seg { background: #141417; box-shadow: inset 0 0 0 1px #232327; }
            .pf-seg-on { background: #6323e6; color: #FFFFFF; } html.dark .pf-seg-on { background: #2E2E34; color: #FFFFFF; box-shadow: inset 0 0 0 1px #3A3A42; }
            .pf-seg-off { color: #6323e6; } html.dark .pf-seg-off { color: #9A9AA4; }
            @media (max-width: 767px) {
              .pf-sec { background: #F6F6F7 !important; border: 0 !important; box-shadow: none !important; border-radius: 22px !important; }
              html.dark .pf-sec { background: #111114 !important; box-shadow: inset 0 0 0 1px #1F1F24 !important; }
              .pf-sec > div { padding: 16px !important; }
              .pf-sec h2 { font-size: 16px !important; color: #14101F !important; }
              html.dark .pf-sec h2 { color: #FFFFFF !important; }
              html.dark .pf-sec h2 ~ p { color: #8E8E98; } html.dark .pf-sec svg.lucide { color: #EACD2C; }
              .pf-info { gap: 0 !important; border-radius: 16px; overflow: hidden; background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; }
              html.dark .pf-info { background: #18181C; box-shadow: inset 0 0 0 1px #24242A; }
              .pf-info-row { display: flex; align-items: center; justify-content: space-between; gap: 12px;
                background: transparent !important; border: 0 !important; border-radius: 0 !important; padding: 13px 14px !important; }
              .pf-info-row + .pf-info-row { box-shadow: inset 0 1px 0 #F2F2F3; }
              html.dark .pf-info-row + .pf-info-row { box-shadow: inset 0 1px 0 #24242A; }
              .pf-tk { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; }
              html.dark .pf-tk { background: #18181C; box-shadow: inset 0 0 0 1px #24242A; }
              .pf-tk-cut { border-right: 2px dashed #EAEAEC; } html.dark .pf-tk-cut { border-right-color: #2A2A30; }
              .pf-tk-hole { background: #F6F6F7; } html.dark .pf-tk-hole { background: #111114; }
              .pf-tk-t { color: #14101F; } html.dark .pf-tk-t { color: #FFFFFF; }
              .pf-tk-m { color: #74747C; } html.dark .pf-tk-m { color: #9A9AA4; }
              .pf-tk-a { color: #6323e6; } html.dark .pf-tk-a { color: #EACD2C; }
              .pf-tile { background: #F6F6F7; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .pf-tile { background: #141417; box-shadow: inset 0 0 0 1px #222227; }
              .pf-tile-i { color: #6323e6; background: #FFFFFF; } html.dark .pf-tile-i { color: #EACD2C; background: #1F1F24; }
              .pf-info-row > p:first-child { margin: 0 !important; font-size: 12.5px !important; }
              .pf-info-row > p:last-child { font-size: 13.5px !important; color: #14101F !important; text-align: left; }
              html.dark .pf-info-row > p:last-child { color: #FFFFFF !important; }
            }
          `}</style>
        </div>

        {/* Success Message */}
        {saved && (
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-200 dark:border-emerald-900 rounded-xl sm:rounded-2xl p-3.5 sm:p-4 lg:p-5 flex items-center gap-2.5 sm:gap-3">
            <div className="bg-emerald-100 dark:bg-emerald-900/30 p-1.5 sm:p-2 rounded-lg sm:rounded-xl shrink-0">
              <CheckCircle size={18} className="text-emerald-600 dark:text-emerald-400 sm:w-5 sm:h-5" />
            </div>
            <p className="text-emerald-700 dark:text-emerald-400 font-bold text-xs sm:text-sm lg:text-base">
              تم حفظ التغييرات بنجاح!
            </p>
          </div>
        )}

        {/* إحصائيات الطالب (موبايل) — اتنقلت هنا من الرئيسية */}
        <div className={`md:hidden max-md:order-3 ${mt("stats")}`}><StudentOverview part="rings" /></div>

        {!loadingStats && leaderboardStats && (
          <Card className={`pf-sec max-md:order-4 ${mt("stats")} bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-2xl sm:rounded-3xl shadow-sm`}>
            <CardContent className="p-4 sm:p-6 lg:p-8">
              <div className="flex items-center gap-2.5 sm:gap-3 mb-4 sm:mb-5">
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#F3EEFF] dark:bg-[#1E103D] flex items-center justify-center shrink-0">
                  <Trophy size={18} className="text-[#6323e6] dark:text-[#9b78ff] sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl lg:text-2xl font-black text-[#6323e6] dark:text-white"><KTitle text="نقاطك ولوحة الشرف" /></h2>
                  <p className="text-[11px] sm:text-xs lg:text-sm text-gray-400 dark:text-gray-500">
                    ترتيبك الحالي وتقدمك نحو الشارة الجاية
                  </p>
                </div>
              </div>

              <div className="md:hidden">
                <MSummary
                  stats={[
                    { label: "نقاطك", value: Math.round(leaderboardStats.points) },
                    { label: "ترتيبك في الصف", value: leaderboardStats.rank_in_grade ? `#${leaderboardStats.rank_in_grade}` : "—" },
                    { label: "شارتك", value: <span className="text-[17px]">{badgeLabelAr[leaderboardStats.badge]}</span> },
                  ]}
                />
                <p className="mt-2.5 px-1 text-[13px] font-bold text-gray-600 dark:text-gray-300">{getBadgeProgress(leaderboardStats).message}</p>
              </div>
              <div className="max-md:hidden grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-5">
                <div className="bg-gray-50 dark:bg-[#1A1A1A] border border-gray-100 dark:border-[#2A2A2A] rounded-xl sm:rounded-2xl p-3.5 sm:p-4 text-center">
                  <p className="text-[10px] sm:text-[11px] text-gray-400 font-bold mb-1">نقاطك</p>
                  <p className="font-black text-[#6323e6] dark:text-white text-lg sm:text-xl">{leaderboardStats.points}</p>
                </div>
                <div className="bg-gray-50 dark:bg-[#1A1A1A] border border-gray-100 dark:border-[#2A2A2A] rounded-xl sm:rounded-2xl p-3.5 sm:p-4 text-center">
                  <p className="text-[10px] sm:text-[11px] text-gray-400 font-bold mb-1">شارتك</p>
                  <p className="font-black text-[#6323e6] dark:text-white text-lg sm:text-xl">{badgeLabelAr[leaderboardStats.badge]}</p>
                </div>
                <div className="bg-gray-50 dark:bg-[#1A1A1A] border border-gray-100 dark:border-[#2A2A2A] rounded-xl sm:rounded-2xl p-3.5 sm:p-4 text-center col-span-2 sm:col-span-1">
                  <p className="text-[10px] sm:text-[11px] text-gray-400 font-bold mb-1">ترتيبك في الصف</p>
                  <p className="font-black text-[#6323e6] dark:text-white text-lg sm:text-xl">
                    {leaderboardStats.rank_in_grade ? `#${leaderboardStats.rank_in_grade}` : "-"}
                  </p>
                </div>
              </div>

              <div
                className="max-md:hidden rounded-xl sm:rounded-2xl px-4 sm:px-5 py-3 sm:py-3.5 text-center font-black text-xs sm:text-sm"
                style={{
                  backgroundColor: `${getBadgeProgress(leaderboardStats).color}1A`,
                  color: getBadgeProgress(leaderboardStats).color,
                }}
              >
                {getBadgeProgress(leaderboardStats).message}
              </div>
            </CardContent>
          </Card>
        )}

        {cropFile && (
          <ImageCropModal
            file={cropFile}
            aspect={1}
            shape="circle"
            onCancel={handleCropCancel}
            onCropped={handleCropped}
          />
        )}

        <div className="grid lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8 max-md:order-1">
          {/* العمود الجانبي: كارت الـ ID */}
          <div className="lg:col-span-1 max-md:hidden">
            <div className="flex flex-col items-center lg:sticky lg:top-24">
              <StudentIdCard
                name={editName || displayUser.name}
                grade={displayUser.grade || displayUser.gradeLabel}
                studentId={displayUser.studentId}
                code={displayUser.code}
                type={studentType}
                avatarUrl={avatarUrl || displayUser.avatar_url}
                phone={studentInfo?.phone || displayUser.phone}
                parentPhone={studentInfo?.parent_phone}
                governorate={studentInfo?.governorate || displayUser.governorate}
                uploading={uploadingAvatar}
                onChangePhoto={() => fileInputRef.current?.click()}
              />

              <button
                onClick={toggleDetails}
                className="max-md:hidden mt-4 w-full max-w-[380px] mx-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl sm:rounded-2xl bg-[#F3EEFF] dark:bg-[#1E103D] text-[#6323e6] dark:text-[#9b78ff] font-black text-xs sm:text-sm hover:bg-[#E4D8FF] dark:hover:bg-[#281652] transition-all duration-300"
              >
                {showDetails ? "إخفاء باقي البيانات" : "عرض باقي البيانات"}
                <ChevronDown
                  size={16}
                  className={`transition-transform duration-300 ${showDetails ? "rotate-180" : ""}`}
                />
              </button>
            </div>
          </div>

          {/* العمود الرئيسي: الاشتراكات + البيانات + كلمة المرور */}
          <div className="lg:col-span-2 space-y-5 sm:space-y-6">
            {/* Subscription Invoices */}
            <Card className={`pf-sec ${mt("subs")} bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-2xl sm:rounded-3xl shadow-sm`}>
              <CardContent className="p-4 sm:p-6 lg:p-8">
                <div className="flex items-center gap-2.5 sm:gap-3 mb-4 sm:mb-6">
                  <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#F3EEFF] dark:bg-[#1E103D] flex items-center justify-center shrink-0">
                    <Receipt size={18} className="text-[#6323e6] dark:text-[#9b78ff] sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[16px] sm:text-xl lg:text-2xl font-black text-[#6323e6] dark:text-white"><KTitle text="الاشتراكات والفواتير" n={2} /></h2>
                    <p className="text-[11px] sm:text-xs lg:text-sm text-gray-400 dark:text-gray-500">
                      تاريخ اشتراكاتك ومدفوعاتك
                    </p>
                  </div>
                </div>

                {loadingPayments ? (
                  <div className="py-10 text-center text-gray-400 text-xs sm:text-sm font-bold">
                    جاري التحميل...
                  </div>
                ) : subscriptionPayments.length === 0 ? (
                  <div className="py-10 text-center">
                    <Receipt className="mx-auto text-gray-300 dark:text-gray-700 mb-3" size={40} />
                    <p className="text-gray-500 dark:text-gray-400 font-bold text-xs sm:text-sm">
                      لا توجد اشتراكات مسجلة بعد
                    </p>
                  </div>
                ) : (
                  <div>
                    <ul className="space-y-2.5">
                      {(showAllPayments ? subscriptionPayments : subscriptionPayments.slice(0, 3)).map((p) => {
                        const st =
                          p.payment_status === "verified" ? { t: "مدفوع", c: "#16A34A" }
                          : p.payment_status === "rejected" ? { t: "مرفوض", c: "#DC2626" }
                          : p.payment_status === "cancelled" ? { t: "ملغي", c: "#64748B" }
                          : { t: "قيد المراجعة", c: "#D97706" };
                        const end = p.subscription_end_date ? new Date(p.subscription_end_date) : null;
                        const daysLeft = end ? Math.ceil((end.getTime() - Date.now()) / 86400000) : null;
                        return (
                          <li key={p.id}>
                            <button
                              onClick={() => { setSelectedInvoice(p); setShowInvoiceModal(true); }}
                              className="pf-tk relative flex w-full overflow-hidden rounded-[18px] text-right active:scale-[.99] transition-transform"
                            >
                              <span className="pf-tk-bar w-[5px] shrink-0" style={{ background: st.c }} />
                              <span className="min-w-0 flex-1 p-3.5">
                                <span className="flex items-center gap-2">
                                  <span className="pf-tk-t truncate text-[14.5px] font-black">{p.courseData?.title || "اشتراك"}</span>
                                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-black" style={{ color: st.c, background: `color-mix(in srgb, ${st.c} 12%, transparent)` }}>{st.t}</span>
                                </span>
                                <span className="pf-tk-m mt-1 block truncate text-[11.5px] font-bold">
                                  {new Date(p.created_at).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short", year: "numeric" })} · {p.student_type === "online" ? "أونلاين" : "سنتر"}
                                  {p.payment_status === "verified" && daysLeft !== null && (daysLeft > 0 ? ` · فاضل ${daysLeft} يوم` : " · انتهى")}
                                </span>
                              </span>
                              {/* خط التقطيع */}
                              <span className="pf-tk-cut relative w-0 shrink-0">
                                <span className="pf-tk-hole absolute -top-2 -right-2 h-4 w-4 rounded-full" />
                                <span className="pf-tk-hole absolute -bottom-2 -right-2 h-4 w-4 rounded-full" />
                              </span>
                              <span className="flex w-[84px] shrink-0 flex-col items-center justify-center py-3">
                                <span className="pf-tk-a text-[19px] font-black leading-none tabular-nums" dir="ltr">{p.amount}</span>
                                <span className="pf-tk-m mt-1 text-[10.5px] font-bold">جنيه</span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    {subscriptionPayments.length > 3 && (
                      <button
                        onClick={() => setShowAllPayments((v) => !v)}
                        className="mt-2 flex h-10 w-full items-center justify-center gap-1 rounded-[14px] bg-[#F2EEFB] text-[12.5px] font-black text-[#6323e6] dark:bg-[#18181C] dark:text-[#EACD2C]"
                      >
                        {showAllPayments ? "أقل" : `كل الفواتير (${subscriptionPayments.length})`}
                        <ChevronDown size={15} className={showAllPayments ? "rotate-180" : ""} />
                      </button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Personal Info */}
            {(
            <div ref={detailsRef} className={`${showDetails ? "" : "md:hidden"} ${mt("account")}`}>
            <Card className="max-md:hidden pf-sec bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-2xl sm:rounded-3xl shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
              <CardContent className="p-4 sm:p-6 lg:p-8">
                <h2 className="text-lg sm:text-xl lg:text-2xl font-black text-[#6323e6] dark:text-white mb-4 sm:mb-6"><KTitle text="البيانات الشخصية" /></h2>
                <div className="pf-info grid sm:grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                  {[
                    { label: "الاسم بالكامل", value: editName },
                    { label: "رقم الهاتف", value: studentInfo?.phone || displayUser.phone || "—" },
                    { label: "هاتف ولي الأمر", value: studentInfo?.parent_phone || "—" },
                    { label: "الصف الدراسي", value: displayUser.gradeLabel || "الصف الثالث الثانوي" },
                    { label: "المحافظة", value: studentInfo?.governorate || displayUser.governorate || "—" },
                    ...(studentInfo?.city ? [{ label: "المدينة", value: studentInfo.city }] : []),
                  ].map((field, i) => (
                    <div
                      key={i}
                      className="pf-info-row bg-gray-50 dark:bg-[#1A1A1A] border border-gray-100 dark:border-[#2A2A2A] rounded-xl sm:rounded-2xl p-3.5 sm:p-4 lg:p-5 hover:border-[#6323e6] dark:hover:border-[#6323e6] transition-all duration-300 min-w-0"
                    >
                      <p className="text-[11px] sm:text-xs lg:text-sm text-gray-400 dark:text-gray-500 mb-1 sm:mb-1.5 font-bold">
                        {field.label}
                      </p>
                      <p className="font-black text-[#6323e6] dark:text-white text-xs sm:text-sm lg:text-base break-words">
                        {field.value}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            </div>
            )}

            {/* بياناتي (موبايل) — مربعات زي الإحصائيات */}
            <div className={`md:hidden ${mt("account")}`}>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { k: "الاسم", v: editName || displayUser.name, I: UserRound, c: "#7C3AED", wide: true },
                  { k: "رقم الموبايل", v: studentInfo?.phone || displayUser.phone || "—", I: Phone, c: "#0891B2", ltr: true },
                  { k: "ولي الأمر", v: studentInfo?.parent_phone || "—", I: PhoneCall, c: "#EA580C", ltr: true },
                  { k: "الصف", v: (displayUser.grade || displayUser.gradeLabel || "—").replace("الصف ", ""), I: BookOpen, c: "#6323e6" },
                  { k: "المحافظة", v: studentInfo?.governorate || displayUser.governorate || "—", I: MapPin, c: "#16A34A" },
                  ...(studentInfo?.city || CITY_READY ? [{ k: "المدينة", v: studentInfo?.city || "دوس وضيفها", I: MapPin, c: "#0D9488", add: !!studentInfo && !studentInfo.city }] : []),
                  { k: "نوع الاشتراك", v: studentType === "center" ? "سنتر" : "أونلاين", I: Shield, c: "#D97706" },
                  { k: "كود الطالب", v: displayUser.code ? `#${displayUser.code}` : "—", I: Hash, c: "#DB2777", ltr: true },
                ].map((x) => (
                  <div key={x.k} role={x.add ? "button" : undefined} tabIndex={x.add ? 0 : undefined} onClick={x.add ? askForCity : undefined} onKeyDown={x.add ? (e) => e.key === "Enter" && askForCity() : undefined} className={`pf-tile relative rounded-[18px] p-3.5 ${x.wide ? "col-span-2" : ""} ${x.add ? "ring-2 ring-[#EACD2C]" : ""}`} style={{ ["--c" as string]: x.c }}>
                    <span className="pf-tile-i flex h-9 w-9 items-center justify-center rounded-[12px]"><x.I size={17} /></span>
                    <p className="pf-tk-m mt-2.5 text-[11px] font-bold">{x.k}</p>
                    <p className="pf-tk-t mt-0.5 truncate text-[14.5px] font-black" dir={x.ltr ? "ltr" : undefined} style={x.ltr ? { textAlign: "right" } : undefined}>{x.v}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* كود السنتر (موبايل) */}
            {studentType === "center" && (
              <div className={`md:hidden ${mt("account")} flex items-center gap-4 rounded-[22px] bg-[#6323e6] p-4 text-white dark:bg-[#180B36] dark:ring-1 dark:ring-[#6323E6]/25`}>
                <div className="shrink-0 rounded-[14px] bg-white p-2">
                  <QRCode value={JSON.stringify({ p: "zeyadrabie", id: displayUser.studentId ?? null, code: displayUser.code ?? null, type: "center" })} size={256} level="M" fgColor="#1F0A50" className="h-[84px] w-[84px]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[15px] font-black">كود السنتر</p>
                  <p className="mt-1 text-[12px] font-bold leading-relaxed text-white/75">اعرض الكود ده في السنتر عشان يتأكدوا إنك طالب سنتر مع مستر زياد ربيع.</p>
                  {displayUser.code && <p className="mt-2 inline-block rounded-md bg-white/15 px-2 py-0.5 text-[12px] font-black tracking-wider" dir="ltr">#{displayUser.code}</p>}
                </div>
              </div>
            )}

            {/* Change Password */}
            <Card className={`pf-sec ${mt("account")} bg-white dark:bg-[#111111] border border-gray-100 dark:border-[#2A2A2A] rounded-2xl sm:rounded-3xl shadow-sm`}>
              <CardContent className="p-4 sm:p-6 lg:p-8">
                <button
                  type="button"
                  onClick={() => setShowPasswordForm((v) => !v)}
                  className="w-full flex items-center gap-2.5 sm:gap-3"
                >
                  <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#F3EEFF] dark:bg-[#1E103D] flex items-center justify-center shrink-0">
                    <Lock size={18} className="text-[#6323e6] dark:text-[#9b78ff] sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    <h2 className="text-lg sm:text-xl lg:text-2xl font-black text-[#6323e6] dark:text-white"><KTitle text="تغيير كلمة المرور" /></h2>
                    <p className="text-[11px] sm:text-xs lg:text-sm text-gray-400 dark:text-gray-500">
                      اختر كلمة مرور جديدة لحسابك
                    </p>
                  </div>
                  <ChevronDown
                    size={20}
                    className={`text-gray-400 shrink-0 transition-transform duration-300 ${
                      showPasswordForm ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {showPasswordForm && (
                  <div className="mt-5 sm:mt-6">
                    {passwordSuccess && (
                      <div className="bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-200 dark:border-emerald-900 rounded-xl sm:rounded-2xl p-3.5 sm:p-4 mb-4 sm:mb-5 flex items-center gap-2.5 sm:gap-3">
                        <CheckCircle size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 sm:w-5 sm:h-5" />
                        <p className="text-emerald-700 dark:text-emerald-400 font-bold text-xs sm:text-sm">
                          تم تغيير كلمة المرور بنجاح!
                        </p>
                      </div>
                    )}

                    <div className="space-y-3.5 sm:space-y-4">
                      {/* New Password */}
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2.5 sm:gap-3 bg-gray-50 dark:bg-[#1A1A1A] border border-gray-100 dark:border-[#2A2A2A] rounded-xl sm:rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 focus-within:border-[#6323e6] dark:focus-within:border-[#6323e6] transition-colors">
                          <Lock size={15} className="text-[#6323e6] dark:text-[#9b78ff] flex-shrink-0 sm:w-4 sm:h-4" />
                          <input
                            type={showPassword ? "text" : "password"}
                            placeholder="كلمة المرور الجديدة"
                            value={newPassword}
                            onChange={(e) => {
                              setNewPassword(e.target.value);
                              setPasswordError("");
                            }}
                            dir="ltr"
                            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                          >
                            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>

                        {strength && (
                          <div className="mt-1.5">
                            <div className="h-1 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{ background: strength.color, width: strength.width }}
                              />
                            </div>
                            <p className="text-[10px] sm:text-[11px] text-gray-400 mt-1">
                              قوة كلمة المرور:{" "}
                              <span style={{ color: strength.color, fontWeight: 700 }}>
                                {strength.label}
                              </span>
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Confirm Password */}
                      <div className="flex items-center gap-2.5 sm:gap-3 bg-gray-50 dark:bg-[#1A1A1A] border border-gray-100 dark:border-[#2A2A2A] rounded-xl sm:rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 focus-within:border-[#6323e6] dark:focus-within:border-[#6323e6] transition-colors">
                        <Lock size={15} className="text-[#6323e6] dark:text-[#9b78ff] flex-shrink-0 sm:w-4 sm:h-4" />
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="تأكيد كلمة المرور"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            setPasswordError("");
                          }}
                          dir="ltr"
                          className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                        >
                          {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>

                      {passwordError && (
                        <p className="text-[11px] sm:text-xs text-red-500 font-bold break-words">{passwordError}</p>
                      )}

                      <Button
                        onClick={handleChangePassword}
                        disabled={passwordLoading || !newPassword || !confirmPassword}
                        className="w-full bg-[#6323e6] dark:bg-[#6323e6] hover:opacity-90 text-white rounded-xl sm:rounded-2xl h-11 sm:h-12 font-black disabled:opacity-60 text-sm"
                      >
                        {passwordLoading ? (
                          <span className="flex items-center justify-center gap-2">
                            <Loader2 size={17} className="animate-spin" />
                            جاري الحفظ...
                          </span>
                        ) : (
                          "حفظ كلمة المرور الجديدة"
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          </div>

        {showInvoiceModal && selectedInvoice && (() => {
          const inv = selectedInvoice;
          const st =
            inv.payment_status === "verified"
              ? { t: "تم الدفع", c: "#16A34A", bg: "#DCFCE7" }
              : inv.payment_status === "rejected"
              ? { t: "مرفوضة", c: "#DC2626", bg: "#FEE2E2" }
              : inv.payment_status === "cancelled"
              ? { t: "ملغية", c: "#64748B", bg: "#F1F5F9" }
              : { t: "قيد المراجعة", c: "#D97706", bg: "#FEF3C7" };
          const d = new Date(inv.created_at);
          const close = () => { setShowInvoiceModal(false); setSelectedInvoice(null); };
          return (
            <div className="fixed inset-0 z-[130] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={close}>
              <div dir="rtl" className="max-h-[94vh] w-full max-w-[420px] overflow-y-auto px-3 pb-3 pt-6 sm:p-0" onClick={(e) => e.stopPropagation()}>
                {/* الإيصال (ده اللي بيتحمل كصورة) */}
                <div ref={invoiceCardRef} className="inv relative overflow-hidden rounded-[28px] bg-white text-[#14101F]">
                  {/* الهيدر */}
                  <div className="inv-head relative overflow-hidden px-6 pb-7 pt-6 text-white">
                    <span className="inv-grid" />
                    <div className="relative flex items-center justify-between">
                      <img src="/images/brand/alkemiaei-white.svg?v=2" alt="منصة الكيميائي" className="h-7 w-auto" />
                      <span className="rounded-full px-3 py-1 text-[11.5px] font-black" style={{ color: st.c, background: st.bg }}>{st.t}</span>
                    </div>
                    <div className="relative mt-6 flex items-center gap-3">
                      <span className="inv-ico flex h-12 w-12 items-center justify-center rounded-full" style={{ background: st.bg, color: st.c }}>
                        {inv.payment_status === "verified" ? <CheckCircle size={26} strokeWidth={2.6} /> : inv.payment_status === "rejected" ? <X size={24} strokeWidth={2.8} /> : <Loader2 size={22} strokeWidth={2.6} />}
                      </span>
                      <div>
                        <p className="text-[15px] font-black">{inv.payment_status === "verified" ? "تم الدفع بنجاح" : inv.payment_status === "rejected" ? "العملية اترفضت" : "بنراجع العملية"}</p>
                        <p className="text-[11.5px] font-bold text-white/65">إيصال اشتراك كورس</p>
                      </div>
                    </div>
                    <p className="relative mt-1 flex items-baseline gap-1.5" dir="ltr" style={{ justifyContent: "flex-end" }}>
                      <span className="text-[15px] font-black text-white/80">ج.م</span>
                      <span className="text-[44px] font-black leading-none tabular-nums">{inv.amount}</span>
                    </p>
                    <p className="relative mt-2 text-[12px] font-bold text-white/70">
                      {d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {d.toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" })}
                    </p>
                  </div>

                  {/* خط التقطيع */}
                  <div className="relative h-6">
                    <span className="absolute -right-3 top-0 h-6 w-6 rounded-full bg-[#1b1b1f]" />
                    <span className="absolute -left-3 top-0 h-6 w-6 rounded-full bg-[#1b1b1f]" />
                    <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-[#E5E1EF]" />
                  </div>

                  {/* التفاصيل */}
                  <div className="px-6 pb-2">
                    <p className="text-[11px] font-bold text-[#8A8A99]">الكورس</p>
                    <p className="mt-0.5 text-[16px] font-black leading-snug">{inv.courseData?.title || "—"}</p>

                    <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5">
                      {[
                        ["نوع الاشتراك", inv.student_type === "online" ? "أونلاين" : "سنتر"],
                        ["طريقة الدفع", inv.payment_method === "vodafone_cash" ? "فودافون كاش" : "إنستاباي"],
                        ["بداية الاشتراك", inv.subscription_start_date ? new Date(inv.subscription_start_date).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short", year: "numeric" }) : "—"],
                        ["نهاية الاشتراك", inv.subscription_end_date ? new Date(inv.subscription_end_date).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short", year: "numeric" }) : "—"],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <p className="text-[11px] font-bold text-[#8A8A99]">{k}</p>
                          <p className="mt-0.5 text-[13.5px] font-black">{v}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 space-y-2.5 rounded-[18px] bg-[#FAF8FC] px-4 py-3.5">
                      <div className="flex items-center justify-between text-[13px] font-bold">
                        <span className="text-[#8A8A99]">قيمة الاشتراك</span>
                        <span className="tabular-nums" dir="ltr">{inv.amount} ج.م</span>
                      </div>
                      <div className="flex items-center justify-between text-[13px] font-bold">
                        <span className="text-[#8A8A99]">رسوم الخدمة</span>
                        <span className="tabular-nums" dir="ltr">0 ج.م</span>
                      </div>
                      <div className="border-t border-dashed border-[#E5E1EF] pt-2.5 flex items-center justify-between">
                        <span className="text-[14px] font-black">الإجمالي</span>
                        <span className="text-[17px] font-black text-[#6323e6] tabular-nums" dir="ltr">{inv.amount} ج.م</span>
                      </div>
                    </div>

                    {inv.subscription_code && inv.payment_status === "verified" && (
                      <div className="mt-4 rounded-[18px] border-2 border-dashed border-[#6323e6]/30 bg-[#F3EEFF] px-4 py-3.5 text-center">
                        <p className="text-[11px] font-bold text-[#8A8A99]">كود الاشتراك</p>
                        <p className="mt-1 text-[22px] font-black tracking-[4px] text-[#6323e6]" dir="ltr">{inv.subscription_code}</p>
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-[11px] font-bold text-[#8A8A99]">رقم الفاتورة</span>
                      <span className="break-all text-left text-[12.5px] font-black" dir="ltr">{inv.invoice_number}</span>
                    </div>
                  </div>

                  {/* QR + شكر */}
                  <div className="mx-6 mt-5 flex items-center gap-3 rounded-[18px] border border-dashed border-[#E5E1EF] p-3">
                    <div className="shrink-0 rounded-[10px] bg-white p-1 ring-1 ring-[#EDEAF5]">
                      <QRCode value={`ZR-INV:${inv.invoice_number}`} size={256} level="M" fgColor="#1F0A50" className="h-[64px] w-[64px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-black">إيصال موثّق</p>
                      <p className="mt-0.5 text-[11px] font-bold leading-relaxed text-[#8A8A99]">احتفظ بالإيصال ده — رقم الفاتورة والـ QR بيثبتوا عملية الدفع.</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-2 pb-6 pt-4">
                    <img src="/images/brand/alkemiaei-purple.svg?v=3" alt="" className="h-5 w-auto opacity-80" />
                    <span className="text-[10.5px] font-bold text-[#A1A1AA]">· شكرًا لثقتك</span>
                  </div>
                </div>

                {/* الأزرار */}
                <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2">
                  <button
                    onClick={downloadInvoiceAsImage}
                    disabled={downloadingImage}
                    className="flex h-12 items-center justify-center gap-2 rounded-[16px] bg-[#6323e6] text-[14px] font-black text-white disabled:opacity-70"
                  >
                    <ImageIcon size={17} /> {downloadingImage ? "بنجهّز الصورة…" : "حمّل الإيصال"}
                  </button>
                  <button
                    onClick={() => copyToClipboard(inv.subscription_code || inv.invoice_number, inv.subscription_code ? "code" : "invoice")}
                    className="flex h-12 items-center gap-1.5 rounded-[16px] bg-white/10 px-4 text-[13px] font-black text-white"
                  >
                    <Copy size={15} /> {copiedField ? "اتنسخ ✓" : inv.subscription_code ? "انسخ الكود" : "انسخ الرقم"}
                  </button>
                  <button onClick={close} className="flex h-12 items-center rounded-[16px] bg-white/10 px-4 text-[13px] font-black text-white">قفل</button>
                </div>
              </div>
              <style>{`
                .inv-head { background: #6323e6; }
                .inv-ico { box-shadow: 0 0 0 5px rgba(255,255,255,.12); }
                .inv-grid { position: absolute; inset: 0; pointer-events: none;
                  background-image: linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px);
                  background-size: 20px 20px; -webkit-mask-image: linear-gradient(to left, #000 10%, transparent 85%); mask-image: linear-gradient(to left, #000 10%, transparent 85%); }
              `}</style>
            </div>
          );
        })()}
      </div>
    </StudentLayout>
  );
}