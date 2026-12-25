/** قايمة الزائر في الموقع: الدخول، أقسام الرئيسية، ولي الأمر، الدعم */
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiUsersThreeFill, PiWhatsappLogoFill } from "react-icons/pi";
import { BarPattern } from "@/components/layout/BarArt";
import { MenuGlyph } from "@/components/layout/navbar/GuestMenu";

export function GuestPanel({ onParent }: { onParent: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), art = useId();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  const go = (id: string) => { setOpen(false); if (pathname === "/") document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); else navigate(`/#${id}`); };
  return (
    <div ref={box} className="flex md:relative">
      <button type="button" onClick={() => setOpen(!open)} aria-label={open ? "اقفل القايمة" : "افتح القايمة"} aria-expanded={open} className="wn-b flex h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-full lg:px-4"><span className="block scale-[.86]"><MenuGlyph open={open} /></span><span className="text-[16px] font-black max-lg:hidden">القايمة</span></button>
      <AnimatePresence>
        {open && (
          <motion.div dir="rtl" initial={{ opacity: 0, y: -14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }}
            className="gp absolute inset-x-2.5 top-[calc(100%+8px)] origin-top overflow-hidden rounded-[30px] text-white md:inset-x-auto md:left-0 md:top-[calc(100%+18px)] md:w-[400px] md:origin-top-left">
            <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={art} /></defs><rect width="100%" height="100%" fill={`url(#${art})`} opacity=".4" /></svg>
            <div className="relative p-4">
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => navigate("/register")} className="h-[56px] rounded-[20px] bg-[#EACD2C] text-[17px] font-black text-[#17112B]">حساب جديد</button>
                <button type="button" onClick={() => navigate("/login")} className="h-[56px] rounded-[20px] bg-white text-[17px] font-black text-[#17112B]">تسجيل الدخول</button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">{([["المراحل", "courses"], ["ليه مستر زياد", "why"], ["التطبيق", "app"], ["الأسئلة", "faq"]] as const).map(([t, id]) => <button key={id} type="button" onClick={() => go(id)} className="gp-s h-[52px] rounded-[18px] text-[16px] font-black">{t}</button>)}</div>
              <button type="button" onClick={() => { setOpen(false); onParent(); }} className="gp-s mt-2 flex h-[58px] w-full items-center gap-3 rounded-[20px] px-4 text-[16.5px] font-black"><PiUsersThreeFill size={26} /><span className="flex-1 text-right">ولي أمر؟ تابع مستوى ابنك</span><PiArrowLeftBold size={17} /></button>
              <a href="https://wa.me/201109414585" target="_blank" rel="noopener noreferrer" className="gp-s mt-2 flex h-[56px] w-full items-center gap-3 rounded-[20px] px-4 text-[16.5px] font-black"><PiWhatsappLogoFill size={26} /><span className="flex-1">كلّم الدعم على واتساب</span><PiArrowLeftBold size={17} /></a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <style>{`.gp { background: #6323E6; box-shadow: 0 26px 60px -24px rgba(20,16,31,.6); } html.dark .gp { background: #17171B; box-shadow: inset 0 0 0 1.5px #2B2B31, 0 26px 60px -20px #000000; } .gp-s { background: #4814B0; } html.dark .gp-s { background: #2B2B31; } @media (hover: hover) { .gp :is(button, a) { cursor: pointer; transition: background-color .2s; } .gp-s:hover { background: #3A0F92; } html.dark .gp-s:hover { background: #3A3A42; } } .gp :is(button, a):active { transform: scale(.97); }`}</style>
    </div>
  );
}
