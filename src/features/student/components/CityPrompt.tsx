/**
 * الطالب القديم اللي مدينته مش مكتوبة: رسالة صغيرة من تحت، يحطها أو يأجلها (بترجع بعد أسبوع).
 * الملف الشخصي بيفتح نفس القايمة بـ askForCity().
 */
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiMapPinFill, PiXBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { EGYPT_CITIES } from "@/data/egyptCities";
import { AuthStyles } from "@/features/auth/components/AuthKit";
import { PickSheet } from "@/features/auth/components/PickSheet";

/** الحفظ بيتم بدالة set_my_city على Supabase */
export const CITY_READY: boolean = true;

const ASK = "ask-city";
/** بيتبعت بعد الحفظ عشان الصفحات المفتوحة تتحدّث */
export const CITY_SAVED = "city-saved";
export const askForCity = () => window.dispatchEvent(new Event(ASK));

const SNOOZE = "city_snooze";
const snoozed = () => { try { return Number(localStorage.getItem(SNOOZE) || 0) > Date.now(); } catch { return false; } };

export default function CityPrompt() {
  const { user } = useApp();
  const { pathname } = useLocation();
  const [gov, setGov] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [card, setCard] = useState(false);
  const [sheet, setSheet] = useState<"" | "governorate" | "city">("");
  const saving = useRef(false);
  const student = user?.role === "student" ? user.id : null;

  useEffect(() => {
    setGov(null);
    setCard(false);
    if (!student) return;
    let alive = true;
    supabase.from("students").select("governorate, city").eq("auth_id", student).maybeSingle().then(({ data, error }) => {
      if (!alive || error || !data) return;
      setGov(data.governorate || "");
      setCity(data.city || "");
    });
    return () => { alive = false; };
  }, [student]);

  // الرسالة في الرئيسية بس، وبعد ما الصفحة تهدى
  const wanted = CITY_READY && gov !== null && !city && pathname === "/";
  useEffect(() => {
    if (!wanted || snoozed()) return setCard(false);
    const t = setTimeout(() => setCard(true), 1600);
    return () => clearTimeout(t);
  }, [wanted]);

  const open = () => setSheet(gov && EGYPT_CITIES[gov] ? "city" : "governorate");
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const h = () => openRef.current();
    window.addEventListener(ASK, h);
    return () => window.removeEventListener(ASK, h);
  }, []);

  if (!student || !CITY_READY) return null;

  const later = () => {
    setCard(false);
    try { localStorage.setItem(SNOOZE, String(Date.now() + 7 * 864e5)); } catch { /* مش مهم */ }
  };
  const save = async (v: string) => {
    if (saving.current) return;
    saving.current = true;
    setSheet("");
    const { data, error } = await supabase.rpc("set_my_city", { p_city: v, p_governorate: gov || null });
    saving.current = false;
    if (error || data === false) {
      toast.error("المدينة متحفظتش، جرّب تاني");
      return;
    }
    setCity(v);
    setCard(false);
    window.dispatchEvent(new CustomEvent(CITY_SAVED, { detail: { city: v, governorate: gov } }));
    toast.success(`تمام، مدينتك ${v}`);
  };

  return (
    <>
      <AnimatePresence>
        {card && !sheet && (
          <motion.div dir="rtl" role="status" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 26 }} transition={{ duration: 0.34, ease: [0.22, 0.8, 0.24, 1] }}
            className="cp-card fixed inset-x-3 bottom-[calc(102px+env(safe-area-inset-bottom))] z-[88] mx-auto flex max-w-[436px] items-center gap-3 rounded-[22px] p-3 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:w-[400px]">
            <span className="cp-ic flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px]"><PiMapPinFill size={24} /></span>
            <span className="min-w-0 flex-1">
              <span className="cp-t block text-[15px] font-black leading-6">ناقص مدينتك</span>
              <span className="cp-m block text-[12.5px] font-bold leading-5">ضيفها عشان بياناتك تكمل</span>
            </span>
            <button type="button" onClick={open} className="cp-go h-11 shrink-0 rounded-[13px] px-4 text-[14px] font-black active:scale-95">ضيفها</button>
            <button type="button" onClick={later} aria-label="بعدين" className="cp-m flex h-11 w-7 shrink-0 items-center justify-center"><PiXBold size={15} /></button>
          </motion.div>
        )}
      </AnimatePresence>
      <PickSheet
        open={!!sheet}
        title={sheet === "governorate" ? "محافظتك" : "مدينتك"}
        value={sheet === "governorate" ? gov || "" : city}
        list={sheet === "governorate" ? Object.keys(EGYPT_CITIES) : EGYPT_CITIES[gov || ""] || []}
        allowOther={sheet === "city"}
        onClose={() => setSheet("")}
        onPick={(v) => {
          if (sheet === "city") return void save(v);
          setGov(v);
          setSheet("");
          setTimeout(() => setSheet("city"), 320);
        }}
      />
      {(sheet || card) && <AuthStyles />}
      <style>{`
        .cp-card { background: #FFFFFF; box-shadow: 0 0 0 1px #E6E6EA, 0 14px 34px -18px rgba(0,0,0,.4); } html.dark .cp-card { background: #1A1A1E; box-shadow: 0 0 0 1px #2E2E35; }
        .cp-ic { background: #EACD2C; color: #1F1A05; }
        .cp-t { color: #14101F; } html.dark .cp-t { color: #F5F5F7; } .cp-m { color: #6B6B73; } html.dark .cp-m { color: #9A9AA4; }
        .cp-go { background: #6323e6; color: #FFFFFF; } html.dark .cp-go { background: #EACD2C; color: #1F1A05; }
      `}</style>
    </>
  );
}
