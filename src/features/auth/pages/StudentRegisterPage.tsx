import React, { useState } from 'react';
import { Footer } from "@/components/layout/Footer";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { supabase } from "@/lib/supabase";
import { X } from 'lucide-react';
import RegisterWizard, { RegisterDone } from '@/features/auth/components/RegisterWizard';

import { useIsPhone } from '@/features/auth/components/AuthKit';

const GRADES = [
  'الصف الأول الثانوي',
  'الصف الثاني الثانوي',
  'الصف الثالث الثانوي',
  'الصف الأول الإعدادي',
  'الصف الثاني الإعدادي',
  'الصف الثالث الإعدادي',
];


const GOVERNORATES = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'البحر الأحمر',
  'البحيرة', 'الفيوم', 'الغربية', 'الإسماعيلية', 'المنوفية',
  'المنيا', 'القليوبية', 'الوادي الجديد', 'السويس', 'أسوان',
  'أسيوط', 'بني سويف', 'بورسعيد', 'دمياط', 'الشرقية',
  'جنوب سيناء', 'كفر الشيخ', 'مطروح', 'الأقصر', 'قنا',
  'شمال سيناء', 'سوهاج',
];

const RegisterPage = () => {
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const [takenPhone, setTakenPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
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
  const [form, setForm] = useState({
    firstName: '',
    secondName: '',
    thirdName: '',
    lastName: '',
    phone: '',
    parentPhone: '',
    grade: '',
    governorate: '',
    city: '',
    studentType: '',
    password: '',
    confirmPassword: '',
  });
  const [, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.firstName.trim()) e.firstName = 'الاسم الأول مطلوب';
    if (!form.secondName.trim()) e.secondName = 'الاسم الثاني مطلوب';
    if (!form.thirdName.trim()) e.thirdName = 'الاسم الثالث مطلوب';
    if (!form.lastName.trim()) e.lastName = 'الاسم الأخير مطلوب';
    if (!form.phone.match(/^(010|011|012|015)\d{8}$/)) e.phone = 'رقم الهاتف غير صحيح';
 if (!form.parentPhone.trim()) {
      e.parentPhone = 'رقم هاتف ولي الأمر مطلوب';
    } else if (!form.parentPhone.match(/^(010|011|012|015)\d{8}$/)) {
            e.parentPhone = 'رقم هاتف ولي الأمر غير صحيح';
    } else if (form.parentPhone && form.parentPhone.trim() === form.phone.trim()) {
      e.parentPhone = 'رقم هاتف ولي الأمر لازم يكون مختلف عن رقم هاتفك';
    }    if (!form.grade) e.grade = 'يرجى اختيار الصف الدراسي';
    if (!form.governorate) e.governorate = 'يرجى اختيار المحافظة';
    if (!form.studentType) e.studentType = 'يرجى اختيار نوع الطالب';
    if (form.password.length < 8) e.password = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'كلمتا المرور غير متطابقتين';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);

    const phone = form.phone.trim();

   try {
      // التحقق أولاً هل مسموح بمحاولة تسجيل جديدة من نفس الرقم
      const { data: allowed, error: allowedError } = await supabase.rpc(
        "check_register_allowed",
        { p_identifier: phone }
      );

      if (allowedError) {
        console.error("REGISTER RATE LIMIT CHECK ERROR:", allowedError);
      }

      if (allowed === false) {
        showToast("تم إيقاف إنشاء الحسابات مؤقتًا من هذا الرقم بسبب محاولات كثيرة، حاول بعد 30 دقيقة");
        setLoading(false);
        return;
      }

      // نسجل المحاولة قبل ما نكمل (بغض النظر عن النتيجة، عشان نمنع السبام حتى لو فشل كل مرة)
    await supabase.rpc("record_register_attempt", { p_identifier: phone });

      // تحقق مسبق إن رقم الهاتف مش مسجل قبل كده
      const { data: existingStudent } = await supabase
        .from("students")
        .select("id")
        .eq("phone", phone)
        .maybeSingle();

      if (existingStudent) {
        setTakenPhone(phone);
        setLoading(false);
        return;
      }

      const finalEmail = `${phone}@students.yourdomain.com`;

const { data: authData, error: authError } =
  await supabase.auth.signUp({
    email: finalEmail,
    password: form.password,
    options: {
      data: {
        full_name: `${form.firstName} ${form.secondName} ${form.thirdName} ${form.lastName}`,
      },
    },
  });

if (authError) throw authError;

if (!authData.user) {
  throw new Error("لم يتم إنشاء المستخدم");
}

      const { error: insertError } = await supabase.from("students").insert([{
        auth_id: authData.user.id,
        full_name: `${form.firstName} ${form.secondName} ${form.thirdName} ${form.lastName}`,
        phone: form.phone,
        parent_phone: form.parentPhone,
        email: finalEmail,
                grade: form.grade,
        governorate: form.governorate,
        city: form.city || null,
        type: form.studentType,
        status: "نشط",
        is_activated: true,

subscription_status: "غير مشترك",

attendance_percentage: 0,

watched_lessons: 0,
total_lessons: 0,

completed_homework: 0,
total_homework: 0,
      }]);
if (insertError) {
  console.error("INSERT ERROR:", insertError);

  if (insertError.message?.includes("students_phone_key")) {
    setTakenPhone(phone);
  } else {
    showToast("حدث خطأ أثناء إنشاء الحساب، حاول مرة أخرى");
  }

  // امسح جلسة الـ Auth اللي اتعملت عشان منسيبش حساب يتيم من غير صف طالب
  await supabase.auth.signOut({ scope: "local" });
  setLoading(false);
  return;
}await supabase.auth.signOut({ scope: "local" });
      setSuccess(true);
    } catch (err: any) {
  console.error(err);

   if (err.message?.includes("already registered")) {
    setTakenPhone(phone);
  } else {
    showToast(err.message || "حدث خطأ أثناء إنشاء الحساب");
  }
}
    setLoading(false);
  };


 
  /* ══════════════════════════════════════
     SUCCESS SCREEN
  ══════════════════════════════════════ */
  if (success) {
    return <RegisterDone form={form} onLogin={() => navigate('/login', { replace: true, state: { phone: form.phone } })} />;
  }

  /* ══════════════════════════════════════
     MAIN PAGE
  ══════════════════════════════════════ */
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

      <RegisterWizard form={form} setForm={setForm} loading={loading} takenPhone={takenPhone} onSubmit={handleSubmit} grades={GRADES} governorates={GOVERNORATES} />
      {!isPhone && <Footer />}
    </>
  );
};

export default RegisterPage;