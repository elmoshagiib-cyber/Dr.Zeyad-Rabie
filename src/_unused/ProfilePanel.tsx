/** صورة البروفايل في الموقع: بتفتح السيدبار كله في لوح واحد (تحت الصورة على الكمبيوتر والتابلت، وبعرض الشاشة على الموبايل) */
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiChalkboardTeacherFill, PiClockCountdownFill, PiDownloadSimpleBold, PiSignOutBold, PiWhatsappLogoFill } from "react-icons/pi";
import { BarPattern } from "@/components/layout/BarArt";
import { useApp } from "@/context/AppContext";
import { ITEMS } from "@/features/student/layout/SideNav";
import { openNotebook } from "@/features/notebook/open";
import { unseen, useQuestions } from "@/features/notebook/askStore";
import { readCache } from "@/lib/cached";
import { installApp, offerInstall } from "@/lib/install";
import { supabase } from "@/lib/supabase";
import type { WorkItem } from "@/lib/studentWork";

const say = (h: number, e: number) => [h === 1 ? "واجب" : h === 2 ? "واجبين" : h ? `${h} واجبات` : "", e === 1 ? "امتحان" : e === 2 ? "امتحانين" : e ? `${e} امتحانات` : ""].filter(Boolean).join(" و");

export function ProfilePanel({ unread }: { unread: number }) {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const art = useId(), fresh = unseen(useQuestions());
  const student = user?.role === "student";

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  // أول مرة بس: نعرّفه إن كل حاجة ورا الصورة
  useEffect(() => {
    if (!user?.id || !student) return;
    let t = 0;
    supabase.from("students").select("has_seen_user_menu_hint").eq("auth_id", user.id).single().then(({ data }) => { if (data && !data.has_seen_user_menu_hint) t = window.setTimeout(() => setHint(true), 900); });
    return () => clearTimeout(t);
  }, [user?.id, student]);
  if (!user) return null;

  const seen = () => { if (!hint) return; setHint(false); supabase.from("students").update({ has_seen_user_menu_hint: true }).eq("auth_id", user.id).then(() => {}); };
  const go = (to: string) => { setOpen(false); if (to === "#notes") openNotebook(); else navigate(to); };
  const stats = open && student ? readCache<{ homeworks: WorkItem[]; exams: WorkItem[] }>(`stats:${user.studentId}`) : null;
  const hw = stats?.homeworks?.length || 0, ex = stats?.exams?.length || 0;
  const count: Record<string, number> = { "/dashboard/homework": hw, "/dashboard/exams": ex, "/dashboard/questions": fresh, "/dashboard/announcements": unread };
  // حسابي بيتفتح من الصورة والاسم فوق، وطالب السنتر عنده «حضوري» مكان الإشعارات (الجرس جنب الصورة) عشان الصفوف تكمل
  const center = user.studyType === "center";
  const items = ITEMS.filter((i) => i.to !== "/profile" && (center ? i.to !== "/dashboard/announcements" : !i.center));
  const on = items.filter((i) => pathname === i.to || pathname.startsWith(i.to + "/") || (i.to === "/dashboard/mistakes" && pathname.startsWith(i.to)))[0]?.to;
  const names = (user.name || "طالب").trim().split(/\s+/), grade = String(user.gradeLabel || user.grade || "").replace("الصف ", "");
  const face = (cls: string) => <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EACD2C] font-black leading-none text-[#17112B] ${cls}`}>{user.avatar_url ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" /> : names[0][0]}</span>;

  return (
    <div ref={box} className="flex md:relative">
      <button type="button" onClick={() => { setOpen(!open); seen(); }} aria-label="حسابك وكل صفحاتك" aria-expanded={open} className={`pp-b rounded-full ${open ? "pp-b--on" : ""}`}>{face("h-10 w-10 text-[17px]")}</button>
      <AnimatePresence>
        {hint && !open && <motion.button type="button" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onClick={() => { setOpen(true); seen(); }} className="absolute left-2 top-[calc(100%+12px)] whitespace-nowrap rounded-[18px] bg-[#EACD2C] px-5 py-3 text-[15.5px] font-black text-[#17112B] md:left-0">دوس على صورتك تلاقي كل صفحاتك هنا</motion.button>}
        {open && (
          <motion.div key="panel" dir="rtl" role="dialog" aria-label="حسابك" initial={{ opacity: 0, y: -14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }}
            className="pp absolute inset-x-0 top-[calc(100%+10px)] origin-top overflow-hidden rounded-[30px] text-white md:inset-x-auto md:left-0 md:top-[calc(100%+18px)] md:w-[410px] md:origin-top-left">
            <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={art} /></defs><rect width="100%" height="100%" fill={`url(#${art})`} opacity=".4" /></svg>
            <div className="pp-in no-scrollbar relative overflow-y-auto overscroll-contain p-4">
              <button type="button" onClick={() => go(student ? "/profile" : "/instructor")} className="flex w-full items-center gap-3.5 rounded-[22px] px-1 text-right">
                {face("h-[58px] w-[58px] text-[24px]")}
                <span className="min-w-0 flex-1"><b className="block truncate text-[19px] font-black leading-[1.6]">{names.slice(0, 2).join(" ")}</b><span className="block truncate text-[15px] font-bold leading-[1.6]">{student ? `${grade}${user.studyType === "center" ? "، سنتر" : ""}` : "حساب المستر"}</span></span>
                {student && user.code && <bdi dir="ltr" className="pp-soft rounded-full px-3 text-[14px] font-black leading-[2.1]">#{user.code}</bdi>}
              </button>
              {hw + ex > 0 && <button type="button" onClick={() => go(hw ? "/dashboard/homework" : "/dashboard/exams")} className="mt-3.5 flex min-h-[50px] w-full items-center gap-3 rounded-[20px] bg-[#EACD2C] px-4 text-right text-[16.5px] font-black text-[#17112B]"><PiClockCountdownFill size={25} /><span className="flex-1">عليك {say(hw, ex)}</span><PiArrowLeftBold size={17} /></button>}
              {student ? (
                <nav aria-label="صفحاتك" className="mt-3.5 grid grid-cols-4 gap-1">
                  {items.map(({ t, s, to, I }) => (
                    <button key={to} type="button" aria-label={t} aria-current={to === on ? "page" : undefined} onClick={() => go(to)} className={`pp-i relative flex h-[74px] flex-col items-center justify-center gap-1 rounded-[20px] text-[13.5px] font-black ${to === on ? "pp-on" : ""}`}>
                      <I size={27} /><span className="whitespace-nowrap leading-[1.5]">{s || t}</span>
                      {!!count[to] && <bdi className="absolute right-[calc(50%-27px)] top-1.5 flex h-[21px] min-w-[21px] items-center justify-center rounded-full bg-[#EACD2C] px-1 text-[12px] font-black tabular-nums text-[#17112B]">{count[to] > 9 ? "9+" : count[to]}</bdi>}
                    </button>
                  ))}
                </nav>
              ) : <button type="button" onClick={() => go("/instructor")} className="pp-soft mt-3.5 flex h-[54px] w-full items-center gap-3 rounded-[20px] px-4 text-[16.5px] font-black"><PiChalkboardTeacherFill size={25} /> لوحة التحكم</button>}
              <div className="mt-3.5 flex gap-2">
                {offerInstall() && <button type="button" onClick={() => { setOpen(false); installApp(); }} className="flex h-[48px] flex-[1.5] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white text-[15px] font-black text-[#17112B]"><PiDownloadSimpleBold size={19} /> نزّل التطبيق</button>}
                {student && <a href="https://wa.me/201109414585" target="_blank" rel="noopener noreferrer" className="pp-soft flex h-[48px] flex-1 items-center justify-center gap-2 rounded-full text-[15px] font-black"><PiWhatsappLogoFill size={21} /> الدعم</a>}
                <button type="button" onClick={async () => { if (!window.confirm("تسجّل خروج؟")) return; setOpen(false); await logout(); navigate("/"); }} className="pp-soft flex h-[48px] flex-1 items-center justify-center gap-2 rounded-full text-[15px] font-black"><PiSignOutBold size={20} /> خروج</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <style>{`
        .pp { background: #6323E6; box-shadow: 0 26px 60px -24px rgba(20,16,31,.6); } html.dark .pp { background: #17171B; box-shadow: inset 0 0 0 1.5px #2B2B31, 0 26px 60px -20px #000000; }
        .pp-in { max-height: calc(100dvh - 92px - var(--nb-banner, 0px)); } .pp-soft { background: #4814B0; } html.dark .pp-soft { background: #2B2B31; }
        .pp-i { transition: background-color .2s, color .2s; } .pp-i svg { transition: transform .35s cubic-bezier(.34,1.56,.64,1); } .pp-on { background: #FFFFFF; color: #6323E6; } html.dark .pp-on { background: #000000; color: #EACD2C; }
        @media (hover: hover) { .pp-i:not(.pp-on):hover { background: #4814B0; } html.dark .pp-i:not(.pp-on):hover { background: #2B2B31; } .pp-i:hover svg { transform: translateY(-3px); } }
        .pp-b { transition: box-shadow .25s; } .pp-b--on { box-shadow: 0 0 0 2.5px #6323E6; } html.dark .pp-b--on { box-shadow: 0 0 0 2.5px #EACD2C; } .pp button, .pp a, .pp-b { cursor: pointer; -webkit-tap-highlight-color: transparent; } .pp :is(button, a):active { transform: scale(.97); }
      `}</style>
    </div>
  );
}
