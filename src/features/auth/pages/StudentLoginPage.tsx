import React, { useState } from 'react';
import { Navbar } from "@/components/layout/Navbar";
import { useApp } from "@/context/AppContext";
import { getUi } from "@/lib/ui";
import { supabase } from "@/lib/supabase";
import { Footer } from "@/components/layout/Footer";
import { X } from 'lucide-react';
import PhoneLogin from '@/features/auth/components/PhoneLogin';
import { useIsPhone } from '@/features/auth/components/AuthKit';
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
  const isPhone = useIsPhone();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loginForm, setLoginForm] = useState({
  phone: cameWith,
  password: "",
});
const [errors, setErrors] = useState<{
  phone?: string;
  password?: string;
}>({});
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

  const validate = () => {
    const e: {
  phone?: string;
  password?: string;
} = {};
    if (!loginForm.phone.trim())
  e.phone = "اكتب رقم موبايلك";

else if (
  !/^01[0125][0-9]{8}$/.test(loginForm.phone)
)
  e.phone = "الرقم مش مظبوط، راجعه";
    if (!loginForm.password) e.password = 'اكتب كلمة السر';
    setErrors(e);
    return Object.keys(e).length === 0;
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
  await supabase.auth.signOut({ scope: "local" });

  setErrors({
    phone: "بيانات الطالب غير موجودة",
  });

  setLoading(false);
  return;
}

if (student.status !== "نشط") {
  await supabase.auth.signOut({ scope: "local" });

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
// بيدخل على طول بعد ما الدورق يكمّل
setTimeout(() => navigate(getUi() === "web" ? "/dashboard/today" : "/", { replace: true }), 600);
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
      {!isPhone && <Footer />}
    </>
  );
};

export default LoginPage;