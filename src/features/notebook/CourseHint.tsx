/** في تفاصيل الكورس: يعرف إنه يقدر يكتب نوتة أو يسأل المستر من جوه الفيديو، وإزاي */
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PiArrowLeftBold, PiCaretDownBold, PiPencilSimpleFill } from "react-icons/pi";
import { AskScene, NoteScene, SceneStyle } from "./Guide";
import { MAX_SEC, PER_DAY } from "./askStore";

const SEEN = "course-hint";
export function CourseHint({ onTry }: { onTry?: () => void }) {
  // على الشاشات الكبيرة بيفتح أول مرة، وبعدها (وعلى الموبايل) سطر واحد عشان ماياخدش مساحة
  const [open, setOpen] = useState(() => { try { const s = localStorage.getItem(SEEN); if (!s) localStorage.setItem(SEEN, "1"); return !s && window.innerWidth >= 768; } catch { return false; } });
  return (
    <section className="ch mb-5 overflow-hidden rounded-[26px] md:mb-7 md:rounded-[30px]">
      <button type="button" aria-expanded={open} onClick={() => setOpen((x) => !x)} className="flex w-full items-center gap-3.5 p-3.5 text-right md:p-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]"><PiPencilSimpleFill size={23} /></span>
        <span className="min-w-0 flex-1"><b className="block text-[clamp(16.5px,4.5vw,21px)] font-black leading-[1.55]">اكتب نوتة أو اسأل المستر</b><span className="ch-m block text-[14px] font-bold leading-[1.6] md:text-[15.5px]">من جوه الدرس، على نفس الدقيقة</span></span>
        <span className="ch-h flex shrink-0 items-center gap-1.5 text-[14.5px] font-black">{open ? "اقفل" : "إزاي؟"} <PiCaretDownBold size={16} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} /></span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.38, ease: [0.22, 0.8, 0.24, 1] }} className="overflow-hidden">
            <div className="grid gap-5 px-3.5 pb-4 md:grid-cols-2 md:px-5 md:pb-6">
              <div><NoteScene /><b className="mt-3 block text-[17px] font-black leading-[1.6]">نوتة على الدقيقة</b><p className="ch-m text-[15px] font-bold leading-[1.8]">دوس القلم الأصفر، الفيديو يقف وتكتب. ترجعلها من «نوت الحصص».</p></div>
              <div><AskScene /><b className="mt-3 block text-[17px] font-black leading-[1.6]">سؤال للمستر</b><p className="ch-m text-[15px] font-bold leading-[1.8]">من نفس القلم اختار «سؤال»، اكتبه أو سجّله لحد {MAX_SEC} ثانية. ليك {PER_DAY} كل يوم، والرد في «أسئلتي».</p></div>
            </div>
            {onTry && <button type="button" onClick={onTry} className="mx-3.5 mb-4 flex h-[50px] items-center gap-2.5 rounded-full bg-[#6323E6] px-7 text-[16px] font-black text-white md:mx-5 md:mb-6">جرّبها في أول درس <PiArrowLeftBold size={16} /></button>}
          </motion.div>
        )}
      </AnimatePresence>
      <SceneStyle />
      <style>{`.ch { background: #F4F4F5; color: #17112B; } html.dark .ch { background: #17171B; color: #F5F5F7; } .ch-m { color: #65656E; } html.dark .ch-m { color: #A3A3AD; } .ch-h { color: #6323E6; } html.dark .ch-h { color: #EACD2C; } .ch button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .ch button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: -3px; }`}</style>
    </section>
  );
}
