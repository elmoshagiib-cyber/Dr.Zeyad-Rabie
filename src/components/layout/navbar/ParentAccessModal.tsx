import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PiBellRingingFill, PiBookOpenTextFill, PiCheckBold, PiDeviceMobileFill, PiExamFill, PiPhoneFill, PiXBold } from "react-icons/pi";
import { LiveFlask } from "@/features/auth/components/AuthFlask";
import { kashida } from "@/components/ui/KTitle";
import { AuthStyles, cleanPhone, Field, useIsPhone } from "@/features/auth/components/AuthKit";
import { useNavigate } from "react-router-dom";
import { Users, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";

/** الرقمين على الموبايل ده بس، ولو ولي الأمر اختار كده */
const KEEP = "parent_numbers";
const kept = (): { p: string; s: string } | null => {
  try {
    return JSON.parse(localStorage.getItem(KEEP) || "null");
  } catch {
    return null;
  }
};

interface Props {
  open: boolean;
  onClose: () => void;
}

export function ParentAccessModal({ open, onClose }: Props) {
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [studentPhone, setStudentPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isPhone = useIsPhone();
  const childBox = useRef<HTMLInputElement>(null);
  const [keep, setKeep] = useState(() => !!kept());
  useEffect(() => {
    const k = kept();
    if (!open || !isPhone || !k) return;
    setPhone(k.p || "");
    setStudentPhone(k.s || "");
  }, [open, isPhone]);
  useEffect(() => {
    if (!open || !isPhone) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = old; window.removeEventListener("keydown", esc); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isPhone]);

  if (!open && !isPhone) return null;

  const handleSubmit = async () => {
    const cleanPhone = phone.trim();
    const cleanStudentPhone = studentPhone.trim();
    if (!cleanPhone || !cleanStudentPhone) {
      setError("من فضلك أدخل رقمك المسجل كولي أمر ورقم الطالب");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: rpcError } = await supabase.rpc("get_parent_dashboard", {
        p_parent_phone: cleanPhone,
        p_student_phone: cleanStudentPhone,
      });

      if (rpcError?.message?.includes("too many attempts")) {
        setError("محاولات كثيرة خاطئة، حاول بعد 15 دقيقة");
        setLoading(false);
        return;
      }

      if (rpcError || !data || data.length === 0) {
        setError("البيانات غير صحيحة، تأكد من رقمك ورقم الطالب");
        setLoading(false);
        return;
      }

      sessionStorage.setItem("parent_phone", cleanPhone);
      sessionStorage.setItem("parent_students", JSON.stringify(data));

      try {
        if (isPhone && keep) localStorage.setItem(KEEP, JSON.stringify({ p: cleanPhone, s: cleanStudentPhone }));
        else if (isPhone) localStorage.removeItem(KEEP);
      } catch {
        /* التخزين مقفول */
      }

      setLoading(false);
      setPhone("");
      setStudentPhone("");
      onClose();
      navigate("/parent-dashboard");
    } catch (err) {
      setError("حدث خطأ في الاتصال بالسيرفر، حاول مرة أخرى");
      setLoading(false);
    }
  };

  if (isPhone)
    return (
      <AnimatePresence>
        {open && (
          <div className="rw fixed inset-0 z-[120]" dir="rtl" role="dialog" aria-modal="true" aria-label="متابعة ولي الأمر">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} className="absolute inset-0 bg-black/55" />
            <motion.form noValidate onSubmit={(e) => { e.preventDefault(); if (!loading) handleSubmit(); }} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 360, damping: 36 }}
              className="rw-body pa absolute inset-x-0 bottom-0 max-h-[96dvh] overflow-y-auto rounded-t-[30px] p-3 pb-[max(14px,env(safe-area-inset-bottom))]">
              {/* إيه اللي هيشوفه */}
              <div className="relative overflow-hidden rounded-[24px] bg-[#6323E6] p-5 text-white">
                <button type="button" onClick={onClose} aria-label="قفل" className="absolute left-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#4E18BF]"><PiXBold size={16} /></button>
                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-[clamp(27px,8.4vw,33px)] font-black leading-[1.35]">اطمّن على<br />{kashida("ولادك", 2)}</h2>
                    <p className="mt-1.5 text-[14px] font-bold leading-6 text-white/90">من غير حساب ولا كلمة سر</p>
                  </div>
                  {/* بيتملي مع كل رقم */}
                  <span aria-hidden className="ml-7 block h-[112px] w-[104px] shrink-0"><LiveFlask fill={0.1 + ((phone.length + studentPhone.length) / 22) * 0.75} corked={false} done={loading} shake={0} drop={phone.length + studentPhone.length} /></span>
                </div>
                <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {[[PiExamFill, "النتايج"], [PiBookOpenTextFill, "المحاضرات"], [PiBellRingingFill, "التنبيهات"]].map(([I, t]: any) => (
                    <li key={t} className="rounded-[16px] bg-[#4E18BF] px-1 py-2.5"><I size={21} className="mx-auto text-[#EACD2C]" /><b className="mt-1 block text-[13.5px] font-black leading-5">{t}</b></li>
                  ))}
                </ul>
              </div>
              <div className="mt-4 space-y-2.5 px-1">
                <Field icon={<PiPhoneFill />} label="رقمك (ولي الأمر)" value={phone} ok={phone.length === 11}>
                  <input type="tel" inputMode="numeric" dir="ltr" autoComplete="tel-national" placeholder="01x xxxx xxxx" enterKeyHint="next" value={phone} onChange={(e) => { const v = cleanPhone(e.target.value); if (v.length === 11 && phone.length < 11 && !studentPhone) childBox.current?.focus(); setPhone(v); setError(""); }} className="af-num" />
                </Field>
                <Field icon={<PiDeviceMobileFill />} label="رقم الطالب" value={studentPhone} error={error} ok={!error && studentPhone.length === 11}>
                  <input ref={childBox} type="tel" inputMode="numeric" dir="ltr" autoComplete="off" placeholder="01x xxxx xxxx" enterKeyHint="go" value={studentPhone} onChange={(e) => { setStudentPhone(cleanPhone(e.target.value)); setError(""); }} className="af-num" />
                </Field>
                <button type="button" role="checkbox" aria-checked={keep} onClick={() => setKeep(!keep)} className="flex min-h-[44px] w-full items-center gap-2.5 px-1 text-right">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] ${keep ? "pa-on" : "pa-off"}`}>{keep && <PiCheckBold size={14} />}</span>
                  <span className="rw-t text-[14px] font-bold">افتكر الرقمين على الموبايل ده</span>
                </button>
              </div>
              <div className="px-1"><button type="submit" disabled={loading} className="rw-cta mt-1.5 flex h-[58px] w-full items-center justify-center gap-2 rounded-[19px] text-[17px] font-black active:scale-[.985] disabled:opacity-80">
                {loading ? <><span className="h-5 w-5 animate-spin rounded-full border-[2.5px] border-current border-t-transparent" /> بنجيب التقرير</> : "افتح التقرير"}
              </button></div>
              <style>{`
                .pa .fl-glass { fill: rgba(255,255,255,.14) !important; } .pa .fl-line { stroke: #FFFFFF !important; stroke-width: 5; } .pa .fl-back { fill: #B89F17 !important; } .pa :is(.fl-liquid, .fl-done, .fl-drop) { fill: #EACD2C !important; } .pa .fl-bubble { fill: #FFFFFF !important; } .pa .fl-mark { stroke: #FFFFFF !important; }
                .pa-on { background: #6323E6; color: #FFFFFF; } html.dark .pa-on { background: #EACD2C; color: #1F1A05; } .pa-off { box-shadow: inset 0 0 0 2px #C9C9D0; } html.dark .pa-off { box-shadow: inset 0 0 0 2px #45454E; }
              `}</style>
              <AuthStyles />
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    );

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/70 backdrop-blur-md p-6 animate-in fade-in duration-300">
      <div className="w-full max-w-md rounded-[30px] bg-white dark:bg-[#111111] border border-gray-200 dark:border-[#2A2A2A] shadow-[0_25px_70px_rgba(15,23,42,.12)] dark:shadow-[0_30px_70px_rgba(0,0,0,.65)] p-8 animate-in zoom-in-95 duration-300 relative">
        <button
          onClick={onClose}
          className="absolute top-5 left-5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
        >
          <X size={20} />
        </button>

        <div className="text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#F3EEFF] dark:bg-[#1E103D]">
            <Users size={36} className="text-[#7B4BF2]" />
          </div>

          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            لوحة تحكم ولي الأمر
          </h2>

          <p className="mt-3 text-gray-500 dark:text-gray-400 text-[15px] leading-7">
            أدخل رقمك المسجل كولي أمر ورقم الطالب لمتابعة بياناته على المنصة.
          </p>
        </div>

        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="رقم ولي الأمر 01XXXXXXXXX"
          dir="ltr"
          className="mt-7 w-full rounded-2xl border border-gray-200 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#181818] px-5 py-4 text-center text-lg tracking-[3px] font-black text-[#7B4BF2] outline-none transition-all duration-300 focus:border-[#6323E6] focus:ring-4 focus:ring-[#6323E6]/20"
        />

        <input
          type="tel"
          value={studentPhone}
          onChange={(e) => setStudentPhone(e.target.value)}
          placeholder="رقم الطالب 01XXXXXXXXX"
          dir="ltr"
          className="mt-3 w-full rounded-2xl border border-gray-200 dark:border-[#2A2A2A] bg-gray-50 dark:bg-[#181818] px-5 py-4 text-center text-lg tracking-[3px] font-black text-[#7B4BF2] outline-none transition-all duration-300 focus:border-[#6323E6] focus:ring-4 focus:ring-[#6323E6]/20"
        />

        {error && (
          <p className="mt-3 text-center text-sm font-bold text-red-500">{error}</p>
        )}

        <Button
          className="w-full mt-5 bg-[#6323E6] hover:bg-[#8453F5] text-white"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? "جاري البحث..." : "دخول لمتابعة ابني"}
        </Button>

        <Button
          variant="ghost"
          className="w-full mt-3 text-gray-500 dark:text-gray-400 hover:text-[#7B4BF2]"
          onClick={onClose}
        >
          إلغاء
        </Button>
      </div>
    </div>
  );
}