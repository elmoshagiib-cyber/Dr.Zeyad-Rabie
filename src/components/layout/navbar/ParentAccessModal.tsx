import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PiDeviceMobileFill, PiPhoneFill, PiXBold } from "react-icons/pi";
import { AuthStyles, cleanPhone, Field, useIsPhone } from "@/features/auth/components/AuthKit";
import { useNavigate } from "react-router-dom";
import { Users, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { supabase } from "@/lib/supabase";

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
              className="rw-body absolute inset-x-0 bottom-0 max-h-[94dvh] overflow-y-auto rounded-t-[28px] px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="rw-h text-[24px] font-black leading-[1.5]">تابع مستوى ابنك</h2>
                  <p className="rw-m mt-0.5 text-[14.5px] font-bold leading-6">اكتب رقمك المسجّل عندنا ورقم الطالب</p>
                </div>
                <button type="button" onClick={onClose} aria-label="قفل" className="rw-ic shrink-0"><PiXBold size={16} /></button>
              </div>
              <div className="mt-5 space-y-3">
                <Field icon={<PiPhoneFill />} label="رقم ولي الأمر" value={phone}>
                  <input type="tel" inputMode="numeric" dir="ltr" autoComplete="tel-national" placeholder="01x xxxx xxxx" enterKeyHint="next" value={phone} onChange={(e) => { setPhone(cleanPhone(e.target.value)); setError(""); }} className="af-num" />
                </Field>
                <Field icon={<PiDeviceMobileFill />} label="رقم الطالب" value={studentPhone} error={error}>
                  <input type="tel" inputMode="numeric" dir="ltr" autoComplete="off" placeholder="01x xxxx xxxx" enterKeyHint="go" value={studentPhone} onChange={(e) => { setStudentPhone(cleanPhone(e.target.value)); setError(""); }} className="af-num" />
                </Field>
              </div>
              <button type="submit" disabled={loading} className="rw-cta mt-5 flex h-[56px] w-full items-center justify-center gap-2 rounded-[18px] text-[16.5px] font-black active:scale-[.985] disabled:opacity-80">
                {loading ? <><span className="h-5 w-5 animate-spin rounded-full border-[2.5px] border-current border-t-transparent" /> بندوّر</> : "افتح المتابعة"}
              </button>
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