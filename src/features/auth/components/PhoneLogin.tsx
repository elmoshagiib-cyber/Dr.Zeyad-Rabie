/** تسجيل الدخول على كل الشاشات — نفس شكل إنشاء الحساب */
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiCheckBold, PiDeviceMobileFill, PiLockKeyFill, PiWhatsappLogoFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { AuthStyles, AuthTop, ChemLayer, cleanPhone, EyeButton, Field } from "@/features/auth/components/AuthKit";
import AuthShell from "@/features/auth/components/AuthShell";
import { LiveFlask } from "@/features/auth/components/AuthFlask";

type Form = { phone: string; password: string };

export default function PhoneLogin({ form, errors, loading, success, onChange, onSubmit, helpUrl }: {
  form: Form;
  errors: Partial<Form>;
  loading: boolean;
  success: boolean;
  onChange: (k: keyof Form, v: string) => void;
  onSubmit: (e: FormEvent) => void;
  /** واتساب الدعم لاستعادة كلمة السر */
  helpUrl: string;
}) {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [secret, setSecret] = useState(false);
  const [shake, setShake] = useState(0);
  const bad = errors.phone || errors.password;
  useEffect(() => {
    if (bad) setShake((n) => n + 1);
  }, [bad]);
  // الرقم بيملا نص الدورق، وكلمة السر بتكمّله
  const fill = 0.16 + (form.phone.length / 11) * 0.42 + (Math.min(form.password.length, 8) / 8) * 0.36;

  const flask = <LiveFlask fill={fill} corked={secret} done={success} shake={shake} drop={form.phone.length} />;

  return (
    <MotionConfig reducedMotion="user">
      <AuthShell panel={
        <div className="relative flex h-full flex-col items-center justify-center px-10 pb-[70px] text-center">
          <div className="h-[min(44vh,390px)] w-[min(41vh,363px)]">{flask}</div>
          <p className="mt-7 text-[clamp(38px,3.6vw,54px)] font-black leading-[1.4]">أهلاً {kashida("تاني!", 2)}</p>
          <p className="text-[19px] font-bold leading-[1.8] text-white/90">جاهز تكمّل من مكان ما وقفت؟</p>
        </div>
      }>
      <form dir="rtl" noValidate onSubmit={onSubmit} className="rw rw-body relative flex min-h-[100dvh] flex-col px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))] md:min-h-0 md:p-0">
        <span className="md:hidden"><ChemLayer /></span>
        <div className="relative z-30 -mx-2 md:hidden"><AuthTop /></div>

        <div className="relative flex flex-1 flex-col justify-center py-2">
          <div className="mx-auto h-[clamp(104px,30dvh_-_66px,186px)] w-[clamp(97px,28dvh_-_62px,173px)] lg:hidden">
            {flask}
          </div>
          <h1 className="rw-h mt-3 text-center text-[27px] font-black leading-[1.5] lg:text-right lg:text-[clamp(44px,3.9vw,58px)]"><span className="lg:hidden">أهلاً {kashida("تاني!", 2)} جاهز {kashida("تذاكر؟", 2)}</span><span className="max-lg:hidden">تسجيل {kashida("الدخول", 2)}</span></h1>
          <p className="rw-m mt-0.5 text-center text-[14.5px] font-bold leading-6 md:text-[18px] md:leading-8 lg:text-right">ادخل برقم موبايلك وكلمة السر اللي سجلت بيهم</p>

          <div className="mt-5 space-y-3 md:mt-8">
            <Field icon={<PiDeviceMobileFill />} label="رقم موبايلك" value={form.phone} error={errors.phone}>
              <input type="tel" inputMode="numeric" dir="ltr" name="username" autoComplete="username" placeholder="01x xxxx xxxx" enterKeyHint="next" value={form.phone} onChange={(e) => onChange("phone", cleanPhone(e.target.value))} aria-invalid={!!errors.phone} className="af-num" />
            </Field>
            <Field icon={<PiLockKeyFill />} label="كلمة السر" value={form.password} error={errors.password} action={<EyeButton open={show} onToggle={() => setShow((v) => !v)} />}>
              <input type={show ? "text" : "password"} dir="ltr" name="password" autoComplete="current-password" enterKeyHint="go" value={form.password} onFocus={() => setSecret(true)} onBlur={() => setSecret(false)} onChange={(e) => onChange("password", e.target.value)} aria-invalid={!!errors.password} className="af-num" />
            </Field>
          </div>
          <button type="button" onClick={() => setForgot(true)} className="rw-ac h-11 self-start text-[13.5px] font-black md:text-[16px]">نسيت كلمة السر؟</button>

          <button type="submit" disabled={loading || success} className="rw-cta mt-2 flex h-[56px] w-full items-center justify-center gap-2 rounded-[18px] text-[16.5px] font-black active:scale-[.985] disabled:opacity-80 md:h-[66px] md:rounded-[22px] md:text-[20px]">
            {success ? <><PiCheckBold size={20} /> أهلاً بيك</> : loading ? <><span className="h-5 w-5 animate-spin rounded-full border-[2.5px] border-current border-t-transparent" /> بندخّلك</> : kashida("ادخل", 3)}
          </button>
        </div>

        <p className="rw-m relative text-center text-[14px] font-bold md:mt-4 md:text-[17px]">
          مالكش حساب؟ <button type="button" onClick={() => navigate("/register")} className="rw-ac h-11 px-1.5 font-black">{kashida("اعمل حساب", 2)}</button>
        </p>
        <AuthStyles />
      </form>
      </AuthShell>

      <AnimatePresence>
        {forgot && (
          <div className="rw fixed inset-0 z-[100]" dir="rtl" role="dialog" aria-modal="true" aria-label="نسيت كلمة السر" onKeyDown={(e) => e.key === "Escape" && setForgot(false)}>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setForgot(false)} className="absolute inset-0 bg-black/50" />
            <motion.div initial={{ y: "100vh" }} animate={{ y: 0 }} exit={{ y: "100vh" }} transition={{ type: "spring", stiffness: 380, damping: 38 }} className="rw-body absolute inset-x-0 bottom-0 rounded-t-[26px] px-5 pb-[max(18px,env(safe-area-inset-bottom))] pt-7 md:inset-0 md:m-auto md:h-fit md:max-w-[480px] md:rounded-[34px] md:p-8">
              <h2 className="rw-t text-[21px] font-black">نسيت كلمة السر؟</h2>
              <p className="rw-m mt-1.5 text-[14.5px] font-bold leading-7">ابعت لفريق الدعم على واتساب من الرقم المسجّل عندنا، وهيساعدك ترجع لحسابك.</p>
              <a autoFocus href={helpUrl} target="_blank" rel="noopener noreferrer" className="rw-cta mt-6 flex h-[56px] items-center justify-center gap-2 rounded-[18px] text-[16px] font-black"><PiWhatsappLogoFill size={23} /> كلّم الدعم على واتساب</a>
              <button type="button" onClick={() => setForgot(false)} className="rw-m mt-1.5 h-12 w-full text-[14.5px] font-black">رجوع</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
