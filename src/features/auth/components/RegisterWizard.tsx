/**
 * إنشاء حساب على كل الشاشات: خطوتين قصيرتين، وبعدهم رسالة يراجع فيها بياناته بدل صفحة طويلة.
 * في الآخر الطالب بيطلعله "عنصر" من الجدول الدوري (الرمز من اسمه، والرقم من صفّه).
 *
 * الخطوة محفوظة في اللينك (?step=) عشان زرار الرجوع بتاع الموبايل يرجّعه خطوة، مش يطلّعه بره.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  PiBuildingsFill, PiCaretDownBold, PiCaretLeftBold, PiCaretRightBold, PiCheckBold, PiDeviceMobileFill, PiGlobeHemisphereEastFill,
  PiGraduationCapFill, PiHouseLineFill, PiLockKeyFill, PiMapPinFill, PiPencilSimpleBold, PiPhoneFill, PiPlayCircleFill, PiQuestionBold,
  PiShieldCheckFill, PiUserFill, PiUsersFill, PiUsersThreeFill,
} from "react-icons/pi";
import { Atom, Benzene, Flask, Molecule } from "@/components/ui/ChemDoodles";
import { AuthStyles, AuthTop, ChemLayer, cleanPhone, EyeButton, Field, Sweep, useIsPhone } from "@/features/auth/components/AuthKit";
import AuthShell from "@/features/auth/components/AuthShell";
import { PickSheet } from "@/features/auth/components/PickSheet";
import { EGYPT_CITIES } from "@/data/egyptCities";
import AuthTour, { type TourStop } from "@/features/auth/components/AuthTour";
import { kashida } from "@/components/ui/KTitle";

export type RegisterForm = {
  firstName: string; secondName: string; thirdName: string; lastName: string;
  phone: string; parentPhone: string;
  grade: string; governorate: string; city: string; studentType: string;
  password: string; confirmPassword: string;
};
type Key = keyof RegisterForm;

const PHONE = /^(010|011|012|015)\d{8}$/;
const STEPS: { title: string; hint: string; fields: Key[] }[] = [
  { title: "أنشئ حسابك الآن", hint: "اكتب بياناتك صح عشان نجهّزلك مكانك على المنصة", fields: ["firstName", "secondName", "thirdName", "lastName", "phone", "parentPhone", "password", "confirmPassword"] },
  { title: "اختار مرحلتك الدراسية", hint: "عشان نعرضلك كورسات صفّك", fields: ["grade", "studentType", "governorate", "city"] },
];

function problem(k: Key, f: RegisterForm): string {
  const v = f[k];
  switch (k) {
    case "firstName": case "secondName": case "thirdName": case "lastName":
      return v.trim() ? "" : "اكتب الاسم";
    case "phone":
      return !v ? "اكتب رقمك" : PHONE.test(v) ? "" : v.length < 11 ? `ناقص ${11 - v.length} من 11 رقم` : "الرقم لازم يبدأ بـ 010 أو 011 أو 012 أو 015";
    case "parentPhone":
      if (!v) return "اكتب رقم ولي أمرك";
      if (!PHONE.test(v)) return v.length < 11 ? `ناقص ${11 - v.length} من 11 رقم` : "الرقم لازم يبدأ بـ 010 أو 011 أو 012 أو 015";
      return v === f.phone ? "لازم يكون رقم غير رقمك" : "";
    case "grade": return v ? "" : "اختار صفّك";
    case "studentType": return v ? "" : "اختار بتذاكر إزاي";
    case "governorate": return v ? "" : "اختار محافظتك";
    case "city": return v ? "" : "اختار مدينتك";
    case "password": return v.length >= 8 ? "" : v ? `فاضل ${8 - v.length} على الأقل` : "اكتب كلمة السر";
    case "confirmPassword": return v && v === f.password ? "" : v ? "مش زي كلمة السر اللي فوق" : "اكتبها تاني";
  }
}
/** شرح كل خطوة (زرار علامة الاستفهام فوق) */
const TOUR: TourStop[][] = [
  [
    { at: "progress", title: "انت فين دلوقتي", text: "خطوتين بس. الشريط بيزيد مع كل خانة تملاها صح، ولما يوصل 100% حسابك يبقى جاهز." },
    { at: "names", title: "اسمك الرباعي", text: "كل اسم في خانة لوحده: اسمك، وبعده اسم الأب، والجد، والاسم الأخير. زي ما هو مكتوب في المدرسة." },
    { at: "phone", title: "رقم موبايلك", text: "11 رقم بيبدأ بـ 01. احفظه كويس، لأنه اللي هتدخل بيه حسابك كل مرة." },
    { at: "parentPhone", title: "رقم ولي أمرك", text: "رقم بابا أو ماما، ولازم يكون مختلف عن رقمك." },
    { at: "password", title: "كلمة السر", text: "8 حروف أو أرقام على الأقل. اخلط بينهم عشان تبقى أقوى، ودوس على العين تشوف اللي كتبته." },
    { at: "confirm", title: "اكتبها تاني", text: "نفس الكلمة بالظبط، عشان نتأكد إنك مكتبتش حرف غلط." },
    { at: "next", title: "خلصت الخطوة", text: "دوس هنا تروح للي بعدها. لو فيه خانة ناقصة هنوديك عليها." },
  ],
  [
    { at: "grade", title: "اختار صفك", text: "حدد ثانوي ولا إعدادي الأول، وبعدها صفك. الكورسات اللي هتظهرلك على أساسه." },
    { at: "type", title: "أونلاين ولا سنتر", text: "أونلاين لو بتتابع من البيت، وسنتر لو بتحضر الحصص في السنتر." },
    { at: "gov", title: "محافظتك", text: "دوس عليها تفتحلك قايمة، واكتب أول حروف من محافظتك تطلعلك على طول." },
    { at: "city", title: "مدينتك أو مركزك", text: "بعد المحافظة هتظهرلك كل المدن اللي تبعها. لو مدينتك مش موجودة، اكتبها في البحث واختارها." },
    { at: "next", title: "آخر حاجة", text: "دوس هنا وهنعرضلك بياناتك تراجعها قبل ما الحساب يتعمل. ولو عايز ترجع عدّل من السابق." },
  ],
];
const ORDINAL = ["الأولى", "التانية"];
const ALL = STEPS.flatMap((x) => x.fields);
const stepOk = (i: number, f: RegisterForm) => STEPS[i].fields.every((k) => !problem(k, f));

const EASE = [0.22, 0.8, 0.24, 1] as const;
const slide = {
  from: (d: number) => ({ opacity: 0, x: d * -36 }),
  center: { opacity: 1, x: 0 },
  to: (d: number) => ({ opacity: 0, x: d * 28 }),
};

/* ───────── مربع العنصر ───────── */
function ElementTile({ form, big = false }: { form: RegisterForm; big?: boolean }) {
  const first = form.firstName.trim();
  const symbol = first.slice(0, 2) || "؟";
  const gradeNo = form.grade.includes("الأول") ? "1" : form.grade.includes("الثاني") ? "2" : form.grade.includes("الثالث") ? "3" : "";
  return (
    <motion.div layout="position" className={`rw-tile relative flex shrink-0 flex-col items-center justify-center ${big ? "h-[min(40vh,340px)] w-[min(35.5vh,302px)] rounded-[38px]" : "h-[176px] w-[156px] rounded-[20px]"}`}>
      <span className={`absolute font-black tabular-nums ${big ? "right-6 top-4 text-[34px]" : "right-2.5 top-1.5 text-[17px]"}`}>{gradeNo}</span>
      <AnimatePresence>
        {form.studentType && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className={`absolute ${big ? "left-6 top-6" : "left-2.5 top-2"}`}>
            {form.studentType === "center" ? <PiBuildingsFill size={big ? 34 : 18} /> : <PiGlobeHemisphereEastFill size={big ? 34 : 18} />}
          </motion.span>
        )}
      </AnimatePresence>
      <motion.span key={symbol} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 22 }}
        className={`font-black ${big ? "text-[min(17vh,144px)] leading-[1.15]" : "text-[64px] leading-none"}`}>
        {symbol}
      </motion.span>
      <span className={`mt-2 w-full truncate px-2 text-center font-black ${big ? "text-[27px] leading-[1.5]" : "text-[16px]"}`}>{first || "عنصر جديد"}</span>
    </motion.div>
  );
}

const Doodles = () => (
  <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden text-white/10">
    <span className="absolute -left-6 top-10 w-24 rotate-12"><Benzene /></span>
    <span className="absolute left-[38%] -top-5 w-16 -rotate-12"><Flask /></span>
    <span className="absolute -bottom-5 left-[26%] w-24 rotate-6"><Molecule /></span>
    <span className="absolute -right-5 top-2 w-20 -rotate-12"><Atom /></span>
  </span>
);

/* ───────── شاشة النجاح ───────── */
export function RegisterDone({ form, onLogin }: { form: RegisterForm; onLogin: () => void }) {
  const phone = useIsPhone();
  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" className="rw fixed inset-0 z-[95] flex flex-col bg-[#6323e6] text-white md:justify-center">
        <Doodles />
        <div className="relative flex flex-1 flex-col items-center justify-center px-6 text-center md:flex-none">
          <motion.div initial={{ scale: 0.6, rotate: -10, opacity: 0 }} animate={{ scale: 1, rotate: -3, opacity: 1 }} transition={{ type: "spring", stiffness: 230, damping: 16 }}>
            <ElementTile form={form} big={!phone} />
          </motion.div>
          <motion.div initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, duration: 0.35, ease: EASE }}>
            <h1 className="mt-9 text-[27px] font-black leading-[1.6] md:text-[52px] md:leading-[1.4]">أهلاً يا {form.firstName.trim()}</h1>
            <p className="mt-1 text-[15px] font-bold leading-7 text-white/80 md:text-[20px] md:leading-9 md:text-white/90">حسابك جاهز، وبقيت عنصر في منصة الكيميائي</p>
          </motion.div>
        </div>
        <div className="relative px-5 pb-[max(20px,env(safe-area-inset-bottom))] md:mx-auto md:w-full md:max-w-[460px] md:pb-0 md:pt-9">
          <button type="button" onClick={onLogin} className="h-[56px] w-full md:h-[66px] md:text-[20px] rounded-[18px] bg-[#EACD2C] text-[16.5px] font-black text-[#1F1A05] active:scale-[.985]">ادخل على حسابي</button>
        </div>
        <AuthStyles />
      </div>
    </MotionConfig>
  );
}

/* ───────── الخطوات ───────── */
export default function RegisterWizard({ form, setForm, loading, takenPhone, onSubmit, grades, governorates }: {
  form: RegisterForm;
  setForm: (u: (p: RegisterForm) => RegisterForm) => void;
  loading: boolean;
  /** رقم اتضح بعد الإرسال إنه متسجّل قبل كده */
  takenPhone: string;
  onSubmit: (e: FormEvent) => void;
  grades: string[];
  governorates: string[];
}) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  // in: وصل للخطوة دي من جوه الخطوات · edit: جاي من زرار "تعديل" في المراجعة
  const from = useLocation().state as { in?: boolean; edit?: boolean } | null;
  const firstBad = STEPS.findIndex((_, i) => !stepOk(i, form));
  const reachable = firstBad === -1 ? STEPS.length - 1 : firstBad;
  const wanted = Math.max(1, Number(params.get("step")) || 1) - 1;
  const step = Math.min(wanted, reachable);

  const editing = !!from?.edit && firstBad === -1;

  const prev = useRef(step);
  const dir = useRef(1);
  if (prev.current !== step) {
    dir.current = step > prev.current ? 1 : -1;
    prev.current = step;
  }

  const [touched, setTouched] = useState<Partial<Record<Key, boolean>>>({});
  const [show, setShow] = useState(false);
  const [sheet, setSheet] = useState<"" | "governorate" | "city">("");
  const [tour, setTour] = useState(false);
  const [review, setReview] = useState(false);
  // نقطة صغيرة على زرار الشرح لحد ما يفتحه أول مرة
  const [fresh, setFresh] = useState(() => { try { return !localStorage.getItem("reg_tour"); } catch { return false; } });
  const openTour = () => { setTour(true); setFresh(false); try { localStorage.setItem("reg_tour", "1"); } catch { /* مش مهم */ } };
  const [stage, setStage] = useState<"ثانوي" | "إعدادي">(form.grade.includes("الإعدادي") ? "إعدادي" : "ثانوي");
  const body = useRef<HTMLDivElement>(null);

  const set = (k: Key, v: string) => setForm((p) => ({ ...p, [k]: v }));
  const err = (k: Key) => (k === "phone" && takenPhone && form.phone === takenPhone ? "الرقم ده عليه حساب بالفعل" : touched[k] ? problem(k, form) : "");
  const blur = (k: Key) => () => form[k] && setTouched((t) => ({ ...t, [k]: true }));

  /** يودّي الطالب للخانة اللي فيها مشكلة، في نص الشاشة عشان الزرار ميغطيهاش */
  const reveal = (k: Key) => {
    const el = body.current?.querySelector<HTMLElement>(`[data-k="${k}"]`);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  // الإرسال خلص من غير نجاح → نقفل المراجعة عشان يشوف المشكلة
  const wasLoading = useRef(false);
  useEffect(() => {
    if (wasLoading.current && !loading) setReview(false);
    wasLoading.current = loading;
  }, [loading]);

  // الرقم متسجّل قبل كده → نرجّعه لخطوة البيانات
  useEffect(() => {
    if (takenPhone && step > 0) {
      setParams({ step: "1" }, { replace: true });
      const t = setTimeout(() => reveal("phone"), 650);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [takenPhone]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const back = () => (from?.in && step === wanted ? navigate(-1) : step > 0 ? setParams({ step: String(step) }, { replace: true }) : navigate("/"));
  const next = (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const fields = STEPS[step].fields;
    const bad = fields.find((k) => problem(k, form) || (k === "phone" && form.phone === takenPhone && !!takenPhone));
    if (bad) {
      setTouched((t) => ({ ...t, ...Object.fromEntries(fields.map((k) => [k, true])) }));
      reveal(bad);
      return;
    }
    if (step < STEPS.length - 1) {
      (document.activeElement as HTMLElement | null)?.blur();
      if (editing) navigate(-1);
      else setParams({ step: String(step + 2) }, { state: { in: true } });
    } else {
      (document.activeElement as HTMLElement | null)?.blur();
      setReview(true);
    }
  };

  const percent = Math.round((ALL.filter((k) => !problem(k, form)).length / ALL.length) * 100);

  const strength = useMemo(() => {
    const p = form.password;
    if (p.length < 8) return 0;
    return 1 + Number(/[0-9٠-٩]/.test(p) && /\D/.test(p)) + Number(/[^A-Za-z0-9\u0600-\u06FF]/.test(p) || p.length >= 12);
  }, [form.password]);

  const text = (k: Key, label: string, auto: string, icon: ReactNode) => (
    <Field icon={icon} label={label} value={form[k]} error={err(k)}>
      <input data-k={k} value={form[k]} onChange={(e) => set(k, e.target.value)} onBlur={blur(k)} autoComplete={auto} enterKeyHint="next" maxLength={30} aria-invalid={!!err(k)} />
    </Field>
  );
  const phone = (k: "phone" | "parentPhone", label: string, icon: ReactNode, note?: string) => (
    <Field icon={icon} label={label} value={form[k]} error={err(k)} ok={!problem(k, form) && !err(k)} note={note} tour={k}>
      <input data-k={k} type="tel" inputMode="numeric" dir="ltr" placeholder="01x xxxx xxxx" value={form[k]} onChange={(e) => set(k, cleanPhone(e.target.value))} onBlur={blur(k)}
        autoComplete={k === "phone" ? "tel-national" : "off"} name={k} enterKeyHint="next" aria-invalid={!!err(k)} className="af-num" />
    </Field>
  );
  const oops = (k: Key) => err(k) && <p role="alert" className="rw-err mt-1.5 pr-1 text-[12.5px] font-bold">{err(k)}</p>;

  return (
    <MotionConfig reducedMotion="user">
      <AuthShell wide panel={
        <div className="relative flex h-full flex-col items-center justify-center px-10 pb-[70px] text-center">
          <motion.div animate={{ y: [0, -9, 0], rotate: [-3, -1, -3] }} transition={{ duration: 6, ease: "easeInOut", repeat: Infinity }}><ElementTile form={form} big /></motion.div>
          <p className="mt-9 text-[clamp(34px,3.2vw,48px)] font-black leading-[1.45]">{form.firstName.trim() ? <>أهلاً يا {form.firstName.trim()}</> : <>كوّن {kashida("عنصرك", 2)}</>}</p>
          <p className="max-w-[400px] text-[18.5px] font-bold leading-[1.8] text-white/90">{percent === 100 ? "عنصرك اكتمل، فاضل تأكيد بس" : "كل خانة بتملاها بتكمّل عنصرك في المنصة"}</p>
          <a href="https://youtu.be/tHmKJQjkcXI" target="_blank" rel="noopener noreferrer" className="absolute inset-x-0 bottom-6 mx-auto flex h-[46px] w-fit items-center gap-2.5 text-[17px] font-extrabold underline decoration-[#EACD2C] decoration-2 underline-offset-[7px]"><PiPlayCircleFill size={26} className="text-[#EACD2C]" /> شوف إزاي تعمل حساب</a>
        </div>
      }>
      <form dir="rtl" onSubmit={next} noValidate className="rw flex min-h-[100dvh] flex-col md:min-h-0">
        {/* فوق: الشريط ومكان الطالب في الخطوات */}
        <header className="rw-top sticky top-0 z-20 px-5 pb-1 pt-[max(8px,env(safe-area-inset-top))] md:static md:p-0">
          <div className="-mx-2 md:hidden"><AuthTop /></div>
          <div className="mt-3 md:mt-0" data-tour="progress" role="progressbar" aria-label={`الخطوة ${ORDINAL[step]}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className="flex items-center justify-between text-[13.5px] font-black md:text-[16px]">
              <span className="rw-ac">الخطوة {ORDINAL[step]}</span>
              <span dir="ltr" className="rw-t tabular-nums">{percent}%</span>
            </div>
            <div className="rw-off mt-2 h-[3px] rounded-full">
              <motion.div className="rw-bar -translate-y-[1px] h-[5px] rounded-full" initial={false} animate={{ width: `${Math.max(percent, 4)}%` }} transition={{ duration: 0.45, ease: EASE }} />
            </div>
          </div>
        </header>

        {/* الحقول */}
        <div ref={body} className="rw-body relative flex-1 overflow-hidden px-5 pb-4 pt-4 md:-mx-2 md:px-2 md:pb-1 md:pt-5">
          <span className="md:hidden"><ChemLayer /></span>
          <AnimatePresence mode="wait" custom={dir.current} initial={false}>
            <motion.div key={step} className="relative" custom={dir.current} variants={slide} initial="from" animate="center" exit="to" transition={{ duration: 0.24, ease: EASE }}>
              <div className="mb-5 md:mb-4">
                <div className="flex items-center justify-between gap-2">
                  <h1 className="rw-h text-[clamp(26px,7.6vw,29px)] font-black leading-[1.5] md:text-[clamp(38px,3.5vw,50px)]">{kashida(STEPS[step].title, 2)}</h1>
                  <button type="button" onClick={openTour} aria-label="اشرحلي الصفحة" className="rw-soft relative flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-black"><PiQuestionBold size={16} /> اشرحلي
                    {fresh && <span className="absolute -top-[2px] left-[5px] h-[10px] w-[10px] rounded-full bg-[#EACD2C] dark:bg-white" />}
                  </button>
                </div>
                <p className="rw-m mt-0.5 text-[14.5px] font-bold leading-6 md:text-[18px] md:leading-8">{STEPS[step].hint}</p>
              </div>

              {step === 0 && (
                <>
                  <div data-tour="names" className="grid grid-cols-2 gap-3">
                    {text("firstName", "الاسم الأول", "given-name", <PiUserFill />)}
                    {text("secondName", "اسم الأب", "off", <PiUsersFill />)}
                    {text("thirdName", "اسم الجد", "off", <PiUsersThreeFill />)}
                    {text("lastName", "الاسم الأخير", "family-name", <PiHouseLineFill />)}
                  </div>
                  <div className="mt-3 space-y-3 md:grid md:grid-cols-2 md:items-start md:gap-3 md:space-y-0">
                    {phone("phone", "رقم موبايلك", <PiDeviceMobileFill />, "ده اللي هتدخل بيه حسابك كل مرة")}
                    {!!takenPhone && form.phone === takenPhone && (
                      <button type="button" onClick={() => navigate("/login", { state: { phone: form.phone } })} className="rw-soft h-12 w-full rounded-[15px] text-[14px] font-black md:order-last md:col-span-2 md:text-[16px]">ادخل على الحساب ده</button>
                    )}
                    {phone("parentPhone", "رقم ولي أمرك", <PiPhoneFill />)}
                    <div data-tour="password">
                      <Field icon={<PiLockKeyFill />} label="كلمة السر" value={form.password} error={err("password")} action={<EyeButton open={show} onToggle={() => setShow((v) => !v)} />}>
                        <input data-k="password" type={show ? "text" : "password"} dir="ltr" value={form.password} onChange={(e) => set("password", e.target.value)} onBlur={blur("password")} autoComplete="new-password" enterKeyHint="next" aria-invalid={!!err("password")} className="af-num" />
                      </Field>
                      <div className="mb-1 mt-2.5 px-1">
                        <div className="flex gap-1.5">
                          {[1, 2, 3].map((n) => (
                            <span key={n} className="rw-off h-[5px] flex-1 overflow-hidden rounded-full">
                              <motion.span className={`block h-full rounded-full ${["", "bg-amber-500", "bg-[#6323e6] dark:bg-[#EACD2C]", "bg-emerald-600"][strength]}`} initial={false} animate={{ width: strength >= n ? "100%" : "0%" }} transition={{ duration: 0.3, delay: strength >= n ? n * 0.06 : 0 }} />
                            </span>
                          ))}
                        </div>
                        <p className="rw-m mt-1.5 text-[12.5px] font-bold" aria-live="polite">
                          {["اخلط حروف وأرقام عشان تبقى أقوى", "مقبولة. زوّد عليها رقم أو حرف", "كويسة. رمز زي # يخليها أقوى", "قوية، تمام كده"][strength]}
                        </p>
                      </div>
                    </div>
                    <Field icon={<PiShieldCheckFill />} label="اكتبها تاني" value={form.confirmPassword} error={err("confirmPassword")} ok={!problem("confirmPassword", form)} tour="confirm">
                      <input data-k="confirmPassword" type={show ? "text" : "password"} dir="ltr" value={form.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value)} onBlur={blur("confirmPassword")} autoComplete="new-password" enterKeyHint="done" aria-invalid={!!err("confirmPassword")} className="af-num" />
                    </Field>
                  </div>
                  <p className="rw-m mt-4 text-center text-[14.5px] font-bold md:hidden">
                    عندك حساب؟ <button type="button" onClick={() => navigate("/login")} className="rw-ac h-11 px-1.5 text-[16px] font-black">{kashida("ادخل", 3)}</button>
                  </p>
                </>
              )}

              {step === 1 && (
                <div className="space-y-5">
                  <div data-tour="grade">
                    <div className="gp rounded-[26px] p-2">
                      <div className="flex px-1">
                        {(["ثانوي", "إعدادي"] as const).map((s) => (
                          <button key={s} type="button" aria-pressed={stage === s} onClick={() => { setStage(s); if (form.grade && !form.grade.includes(s)) set("grade", ""); }} className={`relative h-[46px] flex-1 text-[15.5px] font-black ${stage === s ? "rw-ac" : "rw-m"}`}>
                            {kashida(s, 2)}
                            {stage === s && <motion.span layoutId="rw-stage" className="rw-bar absolute inset-x-0 bottom-[3px] mx-auto h-[4px] w-[44px] rounded-full" transition={{ type: "spring", stiffness: 480, damping: 36 }} />}
                          </button>
                        ))}
                      </div>
                      <div className="mt-1.5 grid grid-cols-3 gap-2">
                        {grades.filter((g) => g.includes(stage)).map((g, i) => {
                          const on = form.grade === g;
                          return (
                            <button key={i} type="button" data-k={i ? undefined : "grade"} aria-pressed={on} aria-label={g} onClick={() => set("grade", g)} className={`gp-cell relative flex h-[104px] flex-col items-center justify-center rounded-[20px] active:scale-[.96] ${on ? "gp-cell--on" : ""}`}>
                              <span className="gp-face absolute inset-0 rounded-[20px]" />
                              {on && <motion.span layoutId="rw-grade" className="gp-pill absolute inset-0 rounded-[20px]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                              <span aria-hidden className="relative flex items-baseline gap-[3px] leading-none">
                                <span className="text-[42px] font-black tabular-nums leading-[42px]">{i + 1}</span>
                                <span className="text-[19px] font-black">{stage === "ثانوي" ? "ث" : "ع"}</span>
                              </span>
                              <span className={`gp-sub relative mt-2 text-[13.5px] ${on ? "font-black" : "font-bold"}`}>{["الأول", "الثاني", "الثالث"][i]}</span>
                              {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 20, delay: 0.12 }} className="gp-ok absolute left-2 top-2 flex h-[20px] w-[20px] items-center justify-center rounded-full"><PiCheckBold size={12} /></motion.span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {oops("grade")}
                  </div>

                  <div data-tour="type">
                    <h2 className="rw-t mb-2.5 text-[16px] font-black">{kashida("بتذاكر معانا إزاي؟", 2)}</h2>
                    <div className="space-y-2.5 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
                      {[
                        { v: "online", l: "أونلاين", s: "بتابع الحصص من البيت", I: PiGlobeHemisphereEastFill },
                        { v: "center", l: "سنتر", s: "بحضر الحصص في السنتر", I: PiBuildingsFill },
                      ].map((o, i) => {
                        const on = form.studentType === o.v;
                        return (
                          <button key={o.v} type="button" data-k={i ? undefined : "studentType"} aria-pressed={on} onClick={() => set("studentType", o.v)} className={`rw-card flex h-[66px] w-full items-center gap-3.5 rounded-[20px] px-3 text-right ${on ? "rw-card--on" : ""}`}>
                            <span className="rw-tileic flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px]"><o.I size={24} /></span>
                            <span className="flex-1">
                              <span className="block text-[15.5px] font-black leading-tight">{o.l}</span>
                              <span className="mt-1 block text-[12.5px] font-bold opacity-75">{o.s}</span>
                            </span>
                            <span className="rw-radio ml-1 flex h-[24px] w-[24px] items-center justify-center rounded-full">
                              {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}><PiCheckBold size={14} /></motion.span>}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {oops("studentType")}
                  </div>

                  <div className="space-y-5 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
                  {([
                    { k: "governorate", tour: "gov", title: "اختار محافظتك", label: "المحافظة", I: PiMapPinFill, off: false },
                    { k: "city", tour: "city", title: "اختار مدينتك", label: form.governorate ? "المدينة أو المركز" : "اختار المحافظة الأول", I: PiBuildingsFill, off: !form.governorate },
                  ] as const).map((f) => (
                    <div key={f.k} data-tour={f.tour}>
                      <h2 className="rw-t mb-2.5 text-[16px] font-black">{kashida(f.title, 2)}</h2>
                      <button type="button" data-k={f.k} onClick={() => setSheet(f.off ? "governorate" : f.k)} aria-haspopup="dialog" className={`af w-full text-right transition-opacity duration-300 ${f.off ? "opacity-60" : ""}`} data-full={form[f.k] ? "" : undefined} data-bad={err(f.k) ? "" : undefined}>
                        <Sweep />
                        <span aria-hidden className="af-i"><f.I /></span>
                        <span className="af-m">
                          <span className="af-l">{f.label}</span>
                          <span className="rw-t pr-[17px] pt-[19px] text-[16.5px] font-black">{form[f.k]}</span>
                        </span>
                        <PiCaretDownBold size={17} className="rw-m ml-[18px]" />
                      </button>
                      {oops(f.k)}
                    </div>
                  ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* السابق والتالي */}
        <footer className="rw-foot sticky bottom-0 z-10 px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 md:static md:px-0 md:pb-0">
          <div className="flex" data-tour="next">
          <AnimatePresence initial={false}>
            {step > 0 && !editing && (
              <motion.div key="prev" initial={{ width: 0, opacity: 0 }} animate={{ width: 118, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.26, ease: EASE }} className="shrink-0 overflow-hidden">
                <button type="button" onClick={back} disabled={loading} className="rw-prev flex h-[56px] md:h-[66px] md:rounded-[22px] w-[108px] items-center justify-center gap-1.5 rounded-[18px] text-[15.5px] font-black active:scale-[.97] disabled:opacity-50">
                  <PiCaretRightBold size={16} /> {kashida("السابق", 1)}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          <button type="submit" disabled={loading} className="rw-cta flex h-[56px] min-w-0 flex-1 items-center justify-center gap-2 rounded-[18px] md:h-[66px] md:rounded-[22px] md:text-[20px] text-[16.5px] font-black active:scale-[.985] disabled:opacity-70">
            {step === STEPS.length - 1 ? kashida("اعمل الحساب", 2) : editing ? kashida("احفظ وارجع", 2) : <>{kashida("التالي", 2)} <PiCaretLeftBold size={16} /></>}
          </button>
          </div>
          {step === 0 && (
            <p className="rw-m mt-2 text-center text-[17px] font-bold max-md:hidden">
              عندك حساب؟ <button type="button" onClick={() => navigate("/login")} className="rw-ac h-11 px-1.5 text-[18px] font-black">{kashida("ادخل", 3)}</button>
            </p>
          )}
        </footer>
        <AuthStyles />
      </form>
      </AuthShell>

      <AuthTour stops={TOUR[step]} open={tour} onClose={() => setTour(false)} />
      <ReviewSheet
        open={review}
        form={form}
        loading={loading}
        onClose={() => setReview(false)}
        onEdit={(n) => { setReview(false); if (n !== step + 1) setParams({ step: String(n) }, { state: { in: true, edit: true } }); }}
        onConfirm={onSubmit}
      />
      <PickSheet
        open={!!sheet}
        title={sheet === "city" ? "مدينتك" : "محافظتك"}
        value={sheet === "city" ? form.city : form.governorate}
        list={sheet === "city" ? EGYPT_CITIES[form.governorate] || [] : governorates}
        allowOther={sheet === "city"}
        onClose={() => setSheet("")}
        onPick={(v) => {
          if (sheet === "city") { set("city", v); setSheet(""); return; }
          const changed = v !== form.governorate;
          setForm((p) => ({ ...p, governorate: v, city: changed ? "" : p.city }));
          setSheet("");
          // المدينة هي الخطوة الطبيعية بعدها، فبتتفتح لوحدها
          if (changed || !form.city) setTimeout(() => setSheet("city"), 320);
        }}
      />
    </MotionConfig>
  );
}

/* ───────── "بياناتك صح؟" قبل ما الحساب يتعمل ───────── */
function ReviewSheet({ open, form, loading, onClose, onEdit, onConfirm }: {
  open: boolean; form: RegisterForm; loading: boolean; onClose: () => void; onEdit: (step: number) => void; onConfirm: (e: FormEvent) => void;
}) {
  const ok = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const busy = useRef(loading);
  busy.current = loading;
  useEffect(() => {
    if (!open) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => ok.current?.focus({ preventScroll: true }), 80);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy.current) onClose();
      if (e.key === "Tab" && box.current) {
        const b = [...box.current.querySelectorAll("button")];
        const n = b.indexOf(document.activeElement as HTMLButtonElement);
        e.preventDefault();
        b[(n + (e.shiftKey ? b.length - 1 : 1)) % b.length]?.focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = old;
      window.removeEventListener("keydown", key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const rows = [
    { s: 1, k: "الاسم", I: PiUserFill, v: [form.firstName, form.secondName, form.thirdName, form.lastName].map((x) => x.trim()).join(" ") },
    { s: 1, k: "رقم موبايلك", I: PiDeviceMobileFill, v: form.phone, ltr: true },
    { s: 1, k: "رقم ولي أمرك", I: PiPhoneFill, v: form.parentPhone, ltr: true },
    { s: 2, k: "الدراسة", I: PiGraduationCapFill, v: `${form.grade.replace("الصف ", "")}، ${form.studentType === "center" ? "سنتر" : "أونلاين"}` },
    { s: 2, k: "المكان", I: PiMapPinFill, v: `${form.city}، ${form.governorate}` },
  ];
  return (
    <AnimatePresence>
      {open && (
        <div className="rw fixed inset-0 z-[100]" dir="rtl" role="dialog" aria-modal="true" aria-label="راجع بياناتك">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => !loading && onClose()} className="absolute inset-0 bg-black/55" />
          <motion.div ref={box} initial={{ y: "100vh" }} animate={{ y: 0 }} exit={{ y: "100vh" }} transition={{ type: "spring", stiffness: 360, damping: 36 }} className="rw-body absolute inset-x-0 bottom-0 max-h-[94dvh] overflow-y-auto rounded-t-[28px] px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-6 md:inset-0 md:m-auto md:h-fit md:max-w-[520px] md:rounded-[34px] md:p-8">
            <h2 className="rw-h text-[25px] font-black leading-[1.5]">{kashida("بياناتك صح؟", 2)}</h2>
            <p className="rw-m mt-0.5 text-[14.5px] font-bold leading-6">راجعها قبل ما نعمل الحساب، والقلم للتعديل.</p>
            <div className="rw-sum mt-4 overflow-hidden rounded-[22px]">
              {rows.map((r, i) => (
                <motion.button key={r.k} type="button" disabled={loading} aria-label={`تعديل ${r.k}`} onClick={() => onEdit(r.s)} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + i * 0.05, duration: 0.28, ease: EASE }} className="rw-sum-r flex min-h-[58px] w-full items-center gap-3 px-4 py-2 text-right">
                  <r.I size={21} className="rw-ac shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="rw-m block text-[12px] font-bold leading-[18px]">{r.k}</span>
                    <span dir={r.ltr ? "ltr" : undefined} className="rw-t block text-right text-[15px] font-black leading-6">{r.v}</span>
                  </span>
                  <PiPencilSimpleBold size={18} className="rw-m shrink-0" />
                </motion.button>
              ))}
            </div>
            <button ref={ok} type="button" disabled={loading} onClick={(e) => onConfirm(e as unknown as FormEvent)} className="rw-cta mt-5 flex h-[56px] w-full items-center justify-center gap-2 rounded-[18px] text-[16.5px] font-black active:scale-[.985] disabled:opacity-80">
              {loading ? <><span className="h-5 w-5 animate-spin rounded-full border-[2.5px] border-current border-t-transparent" /> بنجهّز حسابك</> : <>أيوه، البيانات {kashida("صحيحة", 2)}</>}
            </button>
            <button type="button" disabled={loading} onClick={onClose} className="rw-m mt-1 h-12 w-full text-[14.5px] font-black disabled:opacity-50">لأ، هراجعها</button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
