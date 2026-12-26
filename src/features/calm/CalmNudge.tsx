/**
 * تذكيرين صغيرين في ركن الشاشة: وقت الصلاة أول ما يدخل، و«خد نفسك» بعد ساعة شغل ورا بعض.
 * مش بيظهروا في الامتحان ولا الواجب ولا البث، ومش بيقفلوا الصفحة على الطالب.
 */
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiXBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { hour } from "@/features/prayer/times";
import { useFocus } from "@/features/focus/store";
import { PrayArt, RestArt } from "./Art";
import { usePrayer } from "./usePrayer";

const BUSY = /^\/(dashboard\/(exams\/|homework\/|live\/|mistakes-review)|checkout|attendance\/scan|instructor|login|register|staff|parent)/, WORK = 60;
export default function CalmNudge() {
  const { user } = useApp(), { pathname } = useLocation(), { run, win } = useFocus(), free = user?.role === "student" && !BUSY.test(pathname) && !run && !win, { p, seen, off } = usePrayer(free), [rest, setRest] = useState(false), mins = useRef(0), idle = useRef(Date.now());
  // ساعة شغل من غير ما يبعد 5 دقايق
  useEffect(() => {
    if (user?.role !== "student") return;
    const hit = () => { if (Date.now() - idle.current > 3e5) mins.current = 0; idle.current = Date.now(); };
    const t = setInterval(() => { const video = [...document.querySelectorAll("video")].some((v) => !v.paused) || document.activeElement?.tagName === "IFRAME"; if (document.hidden || (!video && Date.now() - idle.current > 3e5)) return; if (video) idle.current = Date.now(); if (++mins.current >= WORK) { mins.current = 0; setRest(true); } }, 60_000);
    const ev = ["pointerdown", "keydown", "scroll"] as const; ev.forEach((e) => window.addEventListener(e, hit, { passive: true, capture: true })); return () => { clearInterval(t); ev.forEach((e) => window.removeEventListener(e, hit, { capture: true })); };
  }, [user?.role]);
  const show = free && (p ? "pray" : rest ? "rest" : null), close = () => (show === "pray" ? seen() : setRest(false));
  return (
    <MotionConfig reducedMotion="user"><AnimatePresence>{show && (
      <motion.aside key={show} dir="rtl" role="status" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} transition={{ duration: 0.45, ease: [0.22, 0.8, 0.24, 1] }} className="cn fixed z-[90] flex items-center gap-4 rounded-[32px] p-4">
        {show === "pray" ? <PrayArt className="w-[132px] shrink-0 md:w-[158px]" /> : <RestArt className="w-[132px] shrink-0 md:w-[158px]" />}
        <div className="min-w-0 flex-1 pl-7">
          <b className="block text-[20px] font-black leading-[1.5]">{show === "pray" ? (p!.k === "dhuhr" && p!.name === "الجمعة" ? "وقت صلاة الجمعة" : `وقت صلاة ${p!.name}`) : "بقالك ساعة شغال"}</b>
          <span className="cn-m block text-[16px] font-bold leading-[1.7]">{show === "pray" ? hour(p!.at) : "5 دقايق راحة وارجع"}</span>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1"><button type="button" onClick={close} className="h-11 rounded-full bg-[#6323E6] px-6 text-[16.500px] font-black text-white">تمام</button>{show === "pray" && <button type="button" onClick={off} className="cn-m h-10 text-[14.500px] font-bold underline underline-offset-4">وقّف التذكير</button>}</div>
        </div>
        <button type="button" onClick={close} aria-label="اقفل" className="cn-x absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full"><PiXBold size={14} /></button>
        <style>{`.cn { inset-inline: 12px; bottom: calc(96px + env(safe-area-inset-bottom)); background: #FFFFFF; color: #17112B; box-shadow: 0 0 0 1.5px #E6E6E9, 0 18px 50px rgba(20,12,45,.2); } html.dark .cn { background: #1A1A1E; color: #F5F5F7; box-shadow: 0 0 0 1.5px #303036, 0 18px 50px rgba(0,0,0,.6); } .cn-m { color: #5F5F67; } html.dark .cn-m { color: #A9A9B2; } .cn-x { background: #F2F2F3; } html.dark .cn-x { background: #2A2A30; } .cn button { cursor: pointer; } .cn button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; } @media (min-width: 768px) { .cn { inset-inline: auto; left: 28px; bottom: 28px; width: 440px; padding: 18px; } }`}</style>
      </motion.aside>)}</AnimatePresence></MotionConfig>
  );
}
