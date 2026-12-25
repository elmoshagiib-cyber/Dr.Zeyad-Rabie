import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { ChemBackground } from "@/components/ui/ChemDoodles";

/* نفس ألوان صفحة "قريبًا" عشان الهوية تبقى واحدة */
const C = {
  ink: "#09090B",
  card: "#111113",
  field: "#18181B",
  line: "#232326",
  lineHover: "#34343A",
  text: "#F5F3F7",
  muted: "#A1A1AA",
  dim: "#6B6B73",
  purple: "#6323e6",
  purpleHover: "#7337EE",
  violet: "#6323E6",
};

export function LoginPage({ staffMode = false }: { staffMode?: boolean }) {
  const navigate = useNavigate();
  const { login } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sendingReset, setSendingReset] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");

    const cleanEmail = email.trim().toLowerCase();

    // 1. تحقق هل مسموح بمحاولة دخول من الإيميل ده
    const { data: allowed, error: allowedError } = await supabase.rpc("check_login_allowed", {
      p_phone: cleanEmail,
    });

    if (allowedError) {
      console.error("RATE LIMIT CHECK ERROR:", allowedError);
    }

    if (allowed === false) {
      setError("تم إيقاف الدخول مؤقتًا بسبب محاولات كثيرة خاطئة، حاول بعد 15 دقيقة");
      setLoading(false);
      return;
    }

    // 2. تسجيل الدخول
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      await supabase.rpc("record_failed_login", { p_phone: cleanEmail });
      setError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      setLoading(false);
      return;
    }

    // 3. تحقق إنه فعلاً مدرّس
    const { data: instructor, error: instructorError } = await supabase
      .from("instructors")
      .select("*")
      .eq("auth_id", data.user.id)
      .single();

    if (instructorError || !instructor) {
      await supabase.rpc("record_failed_login", { p_phone: cleanEmail });
      setError("البريد الإلكتروني أو كلمة المرور غير صحيحة");
      await supabase.auth.signOut({ scope: "local" });
      setLoading(false);
      return;
    }

    // 4. نجح الدخول: صفّر عداد المحاولات
    await supabase.rpc("reset_login_attempts", { p_phone: cleanEmail });

    login({ id: instructor.id, name: instructor.full_name, role: "instructor", phone: instructor.phone });
    navigate("/instructor");
    setLoading(false);
  };

  /** نسيت كلمة المرور: بيبعت رابط على الإيميل (ولو الإيميل مش موجود بنقول نفس الرسالة عشان محدش يعرف مين متسجل) */
  const handleForgot = async () => {
    setError("");
    setNotice("");
    const cleanEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setError("اكتب بريدك الإلكتروني الأول، وبعدين دوس نسيت كلمة المرور");
      return;
    }
    setSendingReset(true);
    await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: "https://www.zeyadrabie.com/reset-password",
    });
    setSendingReset(false);
    setNotice("لو البريد ده مسجل عندنا، هيوصلك رابط تغيير كلمة المرور خلال دقايق");
  };

  const fieldClass =
    "lp-field w-full h-[52px] rounded-2xl text-[15px] font-bold outline-none transition-colors duration-200";

  return (
    <div
      dir="rtl"
      className="relative flex min-h-[100dvh] flex-col overflow-hidden"
      style={{ background: C.ink, color: C.text }}
    >
      <ChemBackground opacity={0.06} />

      {/* شريط علوي بسيط */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="lp-ghost flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-bold transition-colors"
          style={{ border: `1px solid ${C.line}`, color: C.muted, background: C.card }}
        >
          <ArrowRight size={15} />
          الرئيسية
        </button>
        <span className="flex items-center gap-1.5 text-[12.5px] font-bold" style={{ color: C.dim }}>
          <ShieldCheck size={15} />
          اتصال آمن
        </span>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[420px]"
        >
          <div
            className="rounded-[28px] px-5 pb-6 pt-8 sm:px-9 sm:pb-8 sm:pt-10"
            style={{ background: C.card, border: `1px solid ${C.line}` }}
          >
            {/* الهوية */}
            <div className="mb-8 flex flex-col items-center text-center">
              <img src="/images/logo.png" alt="Zeyad Rabie" className="mb-5 h-14 w-14 object-contain" />
              <h1 className="text-[clamp(24px,6.5vw,30px)] font-black leading-[1.35]">
                {staffMode ? "لوحـــة التحكـــم" : "مرحباً بعودتك"}
              </h1>
              <p className="mt-1.5 text-[14px] font-bold" style={{ color: C.muted }}>
                {staffMode ? "سجّل دخولك عشان تدير المنصة" : "سجّل دخولك للوصول إلى كورساتك"}
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5" noValidate={false}>
              {/* البريد */}
              <div>
                <label htmlFor="lp-email" className="mb-2 block text-[13px] font-bold" style={{ color: C.muted }}>
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="lp-icon pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
                  />
                  <input
                    id="lp-email"
                    type="email"
                    dir="ltr"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className={`${fieldClass} pl-4 pr-12 text-left`}
                  />
                </div>
              </div>

              {/* كلمة المرور */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="lp-pass" className="text-[13px] font-bold" style={{ color: C.muted }}>
                    كلمة المرور
                  </label>
                  <button
                    type="button"
                    onClick={handleForgot}
                    disabled={sendingReset}
                    className="lp-link text-[12.5px] font-bold transition-colors disabled:opacity-50"
                  >
                    {sendingReset ? "بنبعت الرابط..." : "نسيت كلمة المرور؟"}
                  </button>
                </div>
                <div className="relative">
                  <Lock
                    size={17}
                    className="lp-icon pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
                  />
                  <input
                    id="lp-pass"
                    type={showPass ? "text" : "password"}
                    dir="ltr"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className={`${fieldClass} pl-12 pr-12 text-left`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    aria-label={showPass ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="lp-eye absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl transition-colors"
                  >
                    {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {/* رسايل */}
              <AnimatePresence mode="wait">
                {error && (
                  <motion.p
                    key="err"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="rounded-2xl px-4 py-3 text-[13.5px] font-bold leading-6"
                    style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.22)", color: "#FCA5A5" }}
                  >
                    {error}
                  </motion.p>
                )}
                {notice && (
                  <motion.p
                    key="ok"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="status"
                    className="flex items-start gap-2 rounded-2xl px-4 py-3 text-[13.5px] font-bold leading-6"
                    style={{ background: "rgba(123,75,242,0.08)", border: "1px solid rgba(123,75,242,0.25)", color: "#D7C6FD" }}
                  >
                    <CheckCircle2 size={17} className="mt-[3px] shrink-0" />
                    {notice}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* دخول */}
              <button
                type="submit"
                disabled={loading}
                className="lp-submit flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl text-[15.5px] font-black text-white transition-colors duration-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    جاري تسجيل الدخول...
                  </>
                ) : (
                  <>
                    تسجيل الدخول
                    <ArrowLeft size={17} className="lp-arrow transition-transform duration-200" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="mt-5 text-center text-[12.5px] font-bold leading-6" style={{ color: C.dim }}>
            {staffMode ? "الدخول ده للمدرس والمساعدين بس" : "مش معاك حساب؟ كلّم الدعم على صفحة المستر"}
          </p>
        </motion.div>
      </main>

      <style>{`
        .lp-field { background: ${C.field}; border: 1px solid ${C.line}; color: ${C.text}; }
        .lp-field::placeholder { color: ${C.dim}; font-weight: 700; }
        .lp-field:hover { border-color: ${C.lineHover}; }
        .lp-field:focus { border-color: ${C.violet}; }
        .lp-field:-webkit-autofill,
        .lp-field:-webkit-autofill:hover,
        .lp-field:-webkit-autofill:focus {
          -webkit-text-fill-color: ${C.text};
          -webkit-box-shadow: 0 0 0 1000px ${C.field} inset;
          caret-color: ${C.text};
          transition: background-color 9999s;
        }
        .lp-icon { color: ${C.dim}; transition: color .2s; }
        .relative:focus-within > .lp-icon { color: ${C.violet}; }
        .lp-eye { color: ${C.dim}; }
        .lp-eye:hover { color: ${C.text}; background: rgba(255,255,255,0.05); }
        .lp-link { color: ${C.violet}; }
        .lp-link:hover { color: #BB9FFB; }
        .lp-ghost:hover { color: ${C.text} !important; border-color: ${C.lineHover} !important; }
        .lp-submit { background: ${C.purple}; }
        .lp-submit:hover:not(:disabled) { background: ${C.purpleHover}; }
        .lp-submit:hover:not(:disabled) .lp-arrow { transform: translateX(-3px); }
        .lp-submit:focus-visible, .lp-ghost:focus-visible, .lp-link:focus-visible, .lp-eye:focus-visible {
          outline: 2px solid ${C.violet}; outline-offset: 2px;
        }
      `}</style>
    </div>
  );
}
