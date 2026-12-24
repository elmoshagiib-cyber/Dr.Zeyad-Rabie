import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar } from "@/components/layout/Navbar";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { Footer } from "@/components/layout/Footer";
import {
  Eye, EyeOff, Phone, Lock,
  Loader2, CheckCircle2, LogIn, X
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import HeroSection from '@/features/auth/components/HeroSection';
import PhoneLogin from '@/features/auth/components/PhoneLogin';
import { useIsPhone } from '@/features/auth/components/AuthKit';
import { FaWhatsapp } from 'react-icons/fa';
import { useLocation, useNavigate } from "react-router-dom";

const FORGOT_WHATSAPP = "https://wa.me/201109414585?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D9%86%D8%B3%D9%8A%D8%AA%20%D9%83%D9%84%D9%85%D8%A9%20%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1%20%D9%88%D8%A7%D8%AD%D8%AA%D8%A7%D8%AC%20%D9%85%D8%B3%D8%A7%D8%B9%D8%AF%D8%A9%20%D9%81%D9%8A%20%D8%A7%D8%B3%D8%AA%D8%B9%D8%A7%D8%AF%D8%A9%20%D8%A7%D9%84%D8%AF%D8%AE%D9%88%D9%84";

function parseDeviceInfo() {
  const ua = navigator.userAgent;

  let deviceType = "Desktop";
  if (/Mobi|Android/i.test(ua) && !/Tablet|iPad/i.test(ua)) deviceType = "Mobile";
  else if (/Tablet|iPad/i.test(ua)) deviceType = "Tablet";

  let os = "Unknown";
  if (/Windows NT 10/i.test(ua)) os = "Windows 10/11";
  else if (/Windows NT/i.test(ua)) os = "Windows";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Android/i.test(ua)) {
    const m = ua.match(/Android\s([0-9.]+)/);
    os = m ? `Android ${m[1]}` : "Android";
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    const m = ua.match(/OS\s([0-9_]+)/);
    os = m ? `iOS ${m[1].replace(/_/g, ".")}` : "iOS";
  } else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Unknown";
  if (/Edg\//i.test(ua)) {
    const m = ua.match(/Edg\/([0-9.]+)/);
    browser = m ? `Edge ${m[1].split(".")[0]}` : "Edge";
  } else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) {
    const m = ua.match(/Chrome\/([0-9.]+)/);
    browser = m ? `Chrome ${m[1].split(".")[0]}` : "Chrome";
  } else if (/Firefox\//i.test(ua)) {
    const m = ua.match(/Firefox\/([0-9.]+)/);
    browser = m ? `Firefox ${m[1].split(".")[0]}` : "Firefox";
  } else if (/Safari\//i.test(ua) && /Version\//i.test(ua)) {
    const m = ua.match(/Version\/([0-9.]+)/);
    browser = m ? `Safari ${m[1].split(".")[0]}` : "Safari";
  }

  let deviceName = "";
  const modelMatch = ua.match(/\(([^)]+)\)/);
  if (deviceType === "Mobile" || deviceType === "Tablet") {
    const androidModel = ua.match(/;\s([A-Za-z0-9\- ]+)\sBuild\//);
    if (androidModel) deviceName = androidModel[1].trim();
    else if (/iPhone/i.test(ua)) deviceName = "iPhone";
    else if (/iPad/i.test(ua)) deviceName = "iPad";
  }

  return {
    device_type: deviceType,
    device_name: deviceName || null,
    os,
    browser,
    user_agent: ua,
  };
}


const LoginPage = () => {
  const navigate = useNavigate();
  // جاي من إنشاء حساب: نكتبله رقمه جاهز
  const cameWith = (useLocation().state as { phone?: string } | null)?.phone || "";
  const { login } = useApp();
  const { isDark } = useTheme();
  const isPhone = useIsPhone();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginForm, setLoginForm] = useState({
  phone: cameWith,
  password: "",
});
const [errors, setErrors] = useState<{
  phone?: string;
  password?: string;
}>({});

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState(false);
const fieldIcon =
"w-4 h-4 text-[#6323e6] dark:text-[#9b78ff] flex-shrink-0";

  const [phoneFlashId, setPhoneFlashId] = useState(0);
  const [showPhoneFlash, setShowPhoneFlash] = useState(false);
  const [isPhoneFocused, setIsPhoneFocused] = useState(false);
  const [passwordFlashId, setPasswordFlashId] = useState(0);
  const [showPasswordFlash, setShowPasswordFlash] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const toastTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToast({ id: Date.now(), message });
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const triggerFlash = (
    setId: React.Dispatch<React.SetStateAction<number>>,
    setShow: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    setId((id) => id + 1);
    setShow(true);
    setTimeout(() => setShow(false), 500);
  };

  const validate = () => {
    const e: {
  phone?: string;
  password?: string;
} = {};
    if (!loginForm.phone.trim())
  e.phone = "رقم الهاتف مطلوب";

else if (
  !/^01[0125][0-9]{8}$/.test(loginForm.phone)
)
  e.phone = "رقم الهاتف غير صحيح";
    if (!loginForm.password) e.password = 'كلمة المرور مطلوبة';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleForgotPassword = async () => {
    setForgotError("");

    if (!/^01[0125][0-9]{8}$/.test(forgotPhone.trim())) {
      setForgotError("رقم الهاتف غير صحيح");
      return;
    }

    setForgotLoading(true);

// الإيميل بيتجاب ويتبعتله الرابط على السيرفر — مش بيوصل للمتصفح
    const forgotRes = await fetch("/api/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: forgotPhone.trim() }),
    }).catch(() => null);

    if (!forgotRes || (!forgotRes.ok && forgotRes.status !== 200)) {
      const body = forgotRes ? await forgotRes.json().catch(() => ({})) : {};
      setForgotError(body.error || "حدث خطأ أثناء إرسال الرابط، حاول مرة أخرى");
      setForgotLoading(false);
      return;
    }

    setForgotSuccess(true);
    setForgotLoading(false);
  };



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);

    try {
const phone = loginForm.phone.trim();

// تسجيل الدخول بيتم على السيرفر (/api/student-login):
// الإيميل مش بيوصل للمتصفح، وعداد المحاولات الفاشلة بيتطبق هناك
const loginRes = await fetch("/api/student-login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ phone, password: loginForm.password }),
});

const loginBody = await loginRes.json().catch(() => ({}));

if (!loginRes.ok || !loginBody.access_token) {
  if (loginRes.status === 429) {
    showToast(loginBody.error || "تم إيقاف الدخول مؤقتًا بسبب محاولات كثيرة خاطئة، حاول بعد 15 دقيقة");
  } else {
    setErrors({
      password: loginBody.error || "رقم الهاتف أو كلمة المرور غير صحيحة",
    });
  }
  setLoading(false);
  return;
}

const { data: authData, error: authError } = await supabase.auth.setSession({
  access_token: loginBody.access_token,
  refresh_token: loginBody.refresh_token,
});

if (authError || !authData.user) {
  setErrors({ password: "حدث خطأ أثناء تسجيل الدخول، حاول مرة أخرى" });
  setLoading(false);
  return;
}

// دلوقتي عندنا جلسة Auth حقيقية، نقدر نجيب بيانات الطالب
const { data: student, error: studentError } = await supabase
  .from("students")
  .select("*")
  .eq("auth_id", authData.user.id)
  .single();

if (studentError || !student) {
  await supabase.auth.signOut();

  setErrors({
    phone: "بيانات الطالب غير موجودة",
  });

  setLoading(false);
  return;
}

if (student.status !== "نشط") {
  await supabase.auth.signOut();

  showToast("الحساب لم يتم تفعيله بعد");

  setLoading(false);
  return;
}

// نسجل جلسة جديدة — ده هيطرد أي جهاز تاني تلقائيًا (جهاز واحد بس مسموح)
const sessionToken = crypto.randomUUID();

const { error: sessionError } = await supabase.rpc("start_single_session", {
  p_session_token: sessionToken,
});

if (sessionError) {
  console.error("START SESSION ERROR:", sessionError);
  showToast("حدث خطأ أثناء تسجيل الدخول");
  setLoading(false);
  return;
}

localStorage.setItem("session_token", sessionToken);


try {
  const deviceInfo = parseDeviceInfo();
  await supabase.from("student_login_sessions").insert({
    student_id: student.id,
    device_type: deviceInfo.device_type,
    device_name: deviceInfo.device_name,
    os: deviceInfo.os,
    browser: deviceInfo.browser,
    user_agent: deviceInfo.user_agent,
    last_activity_at: new Date().toISOString(),
  });

  await supabase
    .from("students")
    .update({
      last_login: new Date().toISOString(),
      device_name: `${deviceInfo.device_type} - ${deviceInfo.browser}`,
    })
    .eq("id", student.id);
} catch (sessionErr) {}

login({
  id: authData.user.id,
  studentId: student.id,
  name: student.full_name,
  role: "student",
  grade: student.grade,
  phone: student.phone,
  governorate: student.governorate,
  avatar_url: student.avatar_url,
});

setSuccess(true);
// الموبايل بيدخل على طول من غير شاشة "حسنًا"
if (isPhone) setTimeout(() => navigate("/", { replace: true }), 600);
else setShowSuccessModal(true);
    } catch (err: any) {
      console.error(err);

showToast(err.message || "حدث خطأ أثناء تسجيل الدخول");
    }

    setLoading(false);
  };

  return (
    <>
      {!isPhone && <Navbar />}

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
              className="h-full max-md:bg-none max-md:!bg-[#6323e6] max-md:dark:!bg-[#EACD2C] bg-gradient-to-r from-emerald-400 via-blue-500 to-pink-500"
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

      {isPhone ? (
        <PhoneLogin
          form={loginForm}
          errors={errors}
          loading={loading}
          success={success}
          onChange={(k, v) => {
            setLoginForm((p) => ({ ...p, [k]: v }));
            setErrors((p) => ({ ...p, [k]: undefined }));
          }}
          onSubmit={handleSubmit}
          helpUrl={FORGOT_WHATSAPP}
        />
      ) : (
      <div
  className={`
    min-h-screen
    pt-[62px]
    sm:pt-16
    bg-white
    dark:bg-[#09090B]
  `}
>

        {/* ── outer flex wrapper ── */}
        <div className="flex flex-col lg:flex-row lg:min-h-[calc(100vh-64px)]">


  {/* ══════════════════════════════════════════
              HERO IMAGE COLUMN
              • phone  : hidden
              • tablet : hidden
              • desktop: 42 % right, sticky full height
          ══════════════════════════════════════════ */}
          <motion.div
           className="
hidden
lg:block
lg:w-[42%]
overflow-hidden
"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="w-full h-full">
              <HeroSection image="/images/login-image.png" />
            </div>
          </motion.div>


          {/* ══════════════════════════════════════════
              FORM COLUMN
              • phone  : full width, order 1 (top)
              • tablet : full width, order 1 (top)
              • desktop: 58 % left, order 1
          ══════════════════════════════════════════ */}
          <motion.div
            className="
              w-full lg:w-[58%]
              order-2
              flex flex-col justify-center
              px-5 sm:px-10 md:px-16 lg:px-14 xl:px-20
              py-10 sm:py-12 lg:py-0
              min-h-[calc(100vh-62px)] lg:min-h-0
            "
            dir="rtl"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* inner container — centres on mobile, left-aligned on desktop */}
            <div className="w-full max-w-md mx-auto lg:max-w-lg xl:max-w-xl">

              {/* ── Title ── */}
              <motion.div
                className="mb-8 sm:mb-10"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.45 }}
              >
                <div className="flex items-center gap-2 mb-2 group cursor-default">
                 <LogIn className="w-6 h-6 sm:w-7 sm:h-7 text-[#6323e6] dark:text-[#9b78ff]" />
                  <h1 className={`text-2xl sm:text-3xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    <span className="font-black transition-colors duration-300 group-hover:text-[#6323e6] dark:group-hover:text-[#9b78ff]">
                      تسجيل
                    </span>{' '}
                   <span className="font-black text-[#6323e6] dark:text-[#9b78ff] transition-colors duration-300 group-hover:text-gray-900 dark:group-hover:text-white">
                      الدخول
                    </span>
                    {' '}:
                  </h1>
                </div>
                <p className={`text-sm sm:text-base ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  ادخل إلى حسابك باستخدام رقم الهاتف وكلمة المرور.
                </p>
              </motion.div>

              {/* ── FORM ── */}
              <motion.form
                onSubmit={handleSubmit}
                className="space-y-6 sm:space-y-7"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >

                {/* ── Phone ── */}
                <div className="flex flex-col gap-1">
                  <div
                    className={`
                      relative overflow-hidden
                      flex items-center gap-3
                      border-b-2 pt-4 pb-2
                      transition-colors duration-200
                      ${errors.phone
                        ? 'border-red-400'
                        : isDark
                          ? 'border-gray-700 focus-within:border-[#6323e6]'
                          : 'border-gray-200 focus-within:border-[#6323e6]'
                      }
                    `}
                  >
                    <AnimatePresence>
                      {showPhoneFlash && (
                        <motion.div
                          key={phoneFlashId}
                          className="absolute inset-0 bg-[#6323e6] dark:bg-[#6323e6] pointer-events-none"
                          style={{ transformOrigin: "right" }}
                          initial={{ opacity: 1, scaleX: 0 }}
                          animate={{ opacity: 0, scaleX: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.6, ease: "easeOut" }}
                        />
                      )}
                    </AnimatePresence>

                    <motion.div
                      initial={false}
                      animate={{ y: (isPhoneFocused || loginForm.phone.length > 0) ? -20 : 0 }}
                      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                      className="relative z-10 flex-shrink-0"
                    >
                      <Phone className={fieldIcon} />
                    </motion.div>

                    <div className="relative z-10 flex-1 min-w-0">
                      <motion.label
                        initial={false}
                        animate={{
                          y: (isPhoneFocused || loginForm.phone.length > 0) ? -20 : 0,
                          scale: (isPhoneFocused || loginForm.phone.length > 0) ? 0.8 : 1,
                        }}
                        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                        style={{ originX: 1, originY: 0 }}
                        className={`
                          absolute right-0 top-1/2 -translate-y-1/2
                          pointer-events-none select-none
                          text-sm sm:text-base font-medium whitespace-nowrap
                          transition-colors duration-200
                          ${(isPhoneFocused || loginForm.phone.length > 0)
                            ? (isDark ? "text-[#9b78ff]" : "text-[#6323e6]")
                            : (isDark ? "text-gray-500" : "text-gray-400")
                          }
                        `}
                      >
                        رقم الهاتف
                      </motion.label>

                      <input
                        type="tel"
                        value={loginForm.phone}
                        onChange={e => {
                          setLoginForm(p => ({ ...p, phone: e.target.value }));
                          setErrors(p => ({ ...p, phone: undefined }));
                        }}
                        onFocus={() => {
                          triggerFlash(setPhoneFlashId, setShowPhoneFlash);
                          setIsPhoneFocused(true);
                        }}
                        onBlur={() => setIsPhoneFocused(false)}
                        dir="ltr"
                        required
                        className={`
                          w-full bg-transparent border-0 outline-none
                          text-sm sm:text-base py-0.5
                          ${isDark ? 'text-white' : 'text-gray-700'}
                        `}
                      />
                    </div>
                  </div>
                  {errors.phone && (
                    <p className="text-xs text-red-500 text-right">{errors.phone}</p>
                  )}
                </div>

                {/* ── Password ── */}
                <div className="flex flex-col gap-1">
                  <div
                    className={`
                      relative overflow-hidden
                      flex items-center gap-3
                      border-b-2 pt-4 pb-2
                      transition-colors duration-200
                      ${errors.password
                        ? 'border-red-400'
                        : isDark
                          ? 'border-gray-700 focus-within:border-[#6323e6]'
                          : 'border-gray-200 focus-within:border-[#6323e6]'
                      }
                    `}
                  >
                    <AnimatePresence>
                      {showPasswordFlash && (
                        <motion.div
                          key={passwordFlashId}
                          className="absolute inset-0 bg-[#6323e6] dark:bg-[#6323e6] pointer-events-none"
                          style={{ transformOrigin: "right" }}
                          initial={{ opacity: 1, scaleX: 0 }}
                          animate={{ opacity: 0, scaleX: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.6, ease: "easeOut" }}
                        />
                      )}
                    </AnimatePresence>

                    <motion.div
                      initial={false}
                      animate={{ y: (isPasswordFocused || loginForm.password.length > 0) ? -20 : 0 }}
                      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                      className="relative z-10 flex-shrink-0"
                    >
                      <Lock className={fieldIcon} />
                    </motion.div>

                    <div className="relative z-10 flex-1 min-w-0">
                      <motion.label
                        initial={false}
                        animate={{
                          y: (isPasswordFocused || loginForm.password.length > 0) ? -20 : 0,
                          scale: (isPasswordFocused || loginForm.password.length > 0) ? 0.8 : 1,
                        }}
                        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                        style={{ originX: 1, originY: 0 }}
                        className={`
                          absolute right-0 top-1/2 -translate-y-1/2
                          pointer-events-none select-none
                          text-sm sm:text-base font-medium whitespace-nowrap
                          transition-colors duration-200
                          ${(isPasswordFocused || loginForm.password.length > 0)
                            ? (isDark ? "text-[#9b78ff]" : "text-[#6323e6]")
                            : (isDark ? "text-gray-500" : "text-gray-400")
                          }
                        `}
                      >
                        كلمة السر
                      </motion.label>

                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={loginForm.password}
                        onChange={e => {
                          setLoginForm(p => ({ ...p, password: e.target.value }));
                          setErrors(p => ({ ...p, password: undefined }));
                        }}
                        onFocus={() => {
                          triggerFlash(setPasswordFlashId, setShowPasswordFlash);
                          setIsPasswordFocused(true);
                        }}
                        onBlur={() => setIsPasswordFocused(false)}
                        dir="ltr"
                        required
                        className={`
                          w-full bg-transparent border-0 outline-none
                          text-sm sm:text-base py-0.5
                          ${isDark ? 'text-white' : 'text-gray-700'}
                        `}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="relative z-10 flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-red-500 text-right">{errors.password}</p>
                  )}
                </div>

                {/* ── Remember me + Forgot password ── */}
                <div className="flex items-center justify-between">

                  {/* Toggle switch */}
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setRememberMe(!rememberMe)}
                      aria-label="تذكرني"
                      className={`
                        relative flex-shrink-0
                        w-11 h-6 rounded-full
                        transition-colors duration-300
                        ${rememberMe
                          ? 'bg-[#6323e6] dark:bg-[#6323e6]'
                          : isDark ? 'bg-gray-700' : 'bg-gray-200'
                        }
                      `}
                    >
                      <motion.span
                        className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow"
                        animate={{ right: rememberMe ? '2px' : 'calc(100% - 22px)' }}
                        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                      />
                    </button>
                    <span className={`text-xs sm:text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      تذكرني
                    </span>
                  </div>

                
{/* Forgot password */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotModal(true);
                      setForgotPhone("");
                      setForgotError("");
                      setForgotSuccess(false);
                    }}
                    className="text-xs sm:text-sm font-semibold text-[#6323e6] dark:text-[#9b78ff]
hover:text-[#4a16b5] dark:hover:text-[#5219c8] transition-colors"
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>

                {/* ── Submit ── */}
                <motion.button
                  type="submit"
                  disabled={loading || success}
className="
w-full
py-3 sm:py-3.5
rounded-xl
bg-[#6323e6]
dark:bg-[#6323e6]
border-2
border-[#6323e6]
dark:border-[#6323e6]
hover:bg-transparent
hover:text-[#6323e6]
dark:hover:text-[#9b78ff]
text-white
font-black
text-sm sm:text-base
flex items-center justify-center gap-2
disabled:opacity-70
transition-all
duration-300
"
                  
                  whileHover={!loading && !success ? { scale: 1.012, y: -1 } : {}}
                  whileTap={!loading && !success ? { scale: 0.97 } : {}}
                >
                  <AnimatePresence mode="wait">
                    {loading ? (
                      <motion.div
                        key="loading"
                        className="flex items-center gap-2"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      >
                        <Loader2 className="w-5 h-5 animate-spin" />
                        جاري تسجيل الدخول...
                      </motion.div>
                    ) : success ? (
                      <motion.div
                        key="success"
                        className="flex items-center gap-2"
                        initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        تم بنجاح!
                      </motion.div>
                    ) : (
                      <motion.span
                        key="default"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      >
                        تسجيل الدخول
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>

              </motion.form>

              {/* ── Register prompt ── */}
              <motion.p
                className={`text-center text-xs sm:text-sm mt-6 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                لا يوجد لديك حساب؟{' '}
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="font-bold text-[#6323e6] dark:text-[#9b78ff]
hover:text-[#4a16b5] dark:hover:text-[#5219c8]
 transition-colors"
                >
                  أنشئ حسابك الآن !
                </button>
              </motion.p>

            </div>
          </motion.div>

        
        </div>


        {/* ═══════════════ FORGOT PASSWORD MODAL ═══════════════ */}
        <AnimatePresence>
          {showForgotModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-md p-6"
              onClick={() => setShowForgotModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className={`
                  w-full max-w-md rounded-[30px] p-8
                  ${isDark ? "bg-[#111111] border border-[#2A2A2A]" : "bg-white border border-gray-200"}
                  shadow-[0_25px_70px_rgba(15,23,42,.15)]
                `}
                dir="rtl"
              >
<div className="text-center">
                  <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#F3EEFF] dark:bg-[#1E103D]">
                    <Lock size={32} className="text-[#6323e6] dark:text-[#9b78ff]" />
                  </div>
                  <h2 className={`text-xl font-black ${isDark ? "text-white" : "text-gray-900"}`}>
                    نسيت كلمة المرور؟
                  </h2>
                  <p className={`mt-3 text-sm leading-7 ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                    تواصل مع فريق الدعم الفني عبر واتساب وسنقوم بمساعدتك
                    في استعادة الدخول لحسابك في أسرع وقت.
                  </p>

                  <a
                    href={FORGOT_WHATSAPP}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="
                      mt-6 w-full py-3 rounded-xl
                      bg-emerald-500 hover:bg-emerald-600
                      text-white font-black
                      flex items-center justify-center gap-2
                      transition-colors
                    "
                  >
                    <FaWhatsapp className="text-xl" />
                    تواصل عبر واتساب
                  </a>

                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className={`mt-3 w-full py-2 text-sm font-semibold ${isDark ? "text-gray-400 hover:text-white" : "text-gray-500 hover:text-gray-800"} transition-colors`}
                  >
                    إغلاق
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ═══════════════ SUCCESS MODAL ═══════════════ */}
        <AnimatePresence>
          {showSuccessModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-md p-6"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`
                  w-full max-w-md rounded-[30px] p-8 text-center
                  ${isDark ? "bg-[#111111] border border-[#2A2A2A]" : "bg-white border border-gray-200"}
                  shadow-[0_25px_70px_rgba(15,23,42,.15)]
                `}
                dir="rtl"
              >
                <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center">
                  <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
                    <motion.circle
                      cx="40"
                      cy="40"
                      r="36"
                      stroke="#22c55e"
                      strokeWidth="3"
                      fill="none"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                    />
                    <motion.path
                      d="M25 41 L35 51 L56 29"
                      stroke="#22c55e"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.4, delay: 0.5, ease: "easeOut" }}
                    />
                  </svg>
                </div>

                <h2 className={`text-2xl font-black ${isDark ? "text-white" : "text-gray-900"}`}>
                  تم تسجيل الدخول بنجاح !
                </h2>
                <p className={`mt-2 text-sm ${isDark ? "text-gray-400" : "text-gray-500"}`}>
                  اضغط حسنًا للإستمرار
                </p>

                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="
                    mt-6 w-full py-3 rounded-xl
                    bg-[#6323e6] hover:bg-[#4a16b5]
                    dark:bg-[#6323e6] dark:hover:bg-[#5219c8]
                    text-white font-black
                    transition-colors
                  "
                >
                  حسنًا
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <Footer />
      </div>
      )}
    </>
  );
};

export default LoginPage;