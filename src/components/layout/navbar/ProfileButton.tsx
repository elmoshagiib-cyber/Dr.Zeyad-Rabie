/** صورة البروفايل في الموقع: دوسة واحدة تفتح لوحة الطالب، والتنقل بعدها من السيدبار */
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";

export function ProfileButton() {
  const { user } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [hint, setHint] = useState(false);
  const student = user?.role === "student", inside = pathname.startsWith("/dashboard") || pathname === "/profile";
  // أول مرة بس: نعرّفه إن لوحته ورا الصورة
  useEffect(() => {
    if (!user?.id || !student || inside) return;
    let t = 0;
    supabase.from("students").select("has_seen_user_menu_hint").eq("auth_id", user.id).single().then(({ data }) => { if (data && !data.has_seen_user_menu_hint) t = window.setTimeout(() => setHint(true), 900); });
    return () => clearTimeout(t);
  }, [user?.id, student, inside]);
  if (!user) return null;
  const open = () => {
    if (hint) { setHint(false); supabase.from("students").update({ has_seen_user_menu_hint: true }).eq("auth_id", user.id).then(() => {}); }
    navigate(student ? "/dashboard/today" : "/instructor");
  };
  return (
    <div className="relative flex">
      <button type="button" onClick={open} aria-label={student ? "افتح لوحتك" : "لوحة التحكم"} title={student ? "لوحتك" : "لوحة التحكم"} className={`pb-me flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#EACD2C] text-[17px] font-black leading-none text-[#17112B] transition-transform duration-300 hover:scale-[1.06] active:scale-95 ${inside ? "pb-me--on" : ""}`}>
        {user.avatar_url ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" /> : (user.name || "ط").trim()[0]}
      </button>
      <AnimatePresence>{hint && <motion.button type="button" dir="rtl" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onClick={open} className="absolute left-0 top-[calc(100%+16px)] cursor-pointer whitespace-nowrap rounded-[18px] bg-[#EACD2C] px-5 py-3 text-[15.5px] font-black text-[#17112B]">دوس على صورتك تفتح لوحتك</motion.button>}</AnimatePresence>
      <style>{`.pb-me--on { box-shadow: 0 0 0 2.5px #6323E6; } html.dark .pb-me--on { box-shadow: 0 0 0 2.5px #EACD2C; }`}</style>
    </div>
  );
}
