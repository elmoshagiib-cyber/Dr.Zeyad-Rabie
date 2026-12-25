/** قايمة الزائر وزرارها: مشتركة بين نافبار المنصة ونافبار الدخول والتسجيل */
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { PiUsersThreeFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";

/** خطين وعلى طرف كل خط ذرة، وبيتقفلوا X لما القايمة تفتح */
export function MenuGlyph({ open }: { open: boolean }) {
  const t = { duration: 0.35, ease: [0.45, 0, 0.15, 1] as const };
  return (
    <svg className="nb-glyph" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
      <motion.path initial={false} animate={{ d: open ? "M7 7L21 21" : "M11.500 9.500L25 9.500" }} transition={t} />
      <motion.path initial={false} animate={{ d: open ? "M7 21L21 7" : "M3 18.500L16.500 18.500" }} transition={t} />
      <motion.circle cx="5" cy="9.500" r="2.500" className="nb-atom" stroke="none" initial={false} animate={{ scale: open ? 0 : 1 }} transition={t} />
      <motion.circle cx="22.500" cy="18.500" r="2.500" className="nb-atom" stroke="none" initial={false} animate={{ scale: open ? 0 : 1 }} transition={t} />
    </svg>
  );
}

export function GuestMenu({ open, onClose, onParent, className = "" }: { open: boolean; onClose: () => void; onParent: () => void; className?: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // الصفحة اللي هو فيها مبتظهرش في القايمة
  const links = [
    { to: "/register", t: kashida("حساب جديد", 2) },
    { to: "/login", t: kashida("تسجيل الدخول", 2) },
    { to: "/", t: kashida("الرئيسية", 2) },
  ].filter((l) => l.to !== pathname);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          dir="rtl"
          initial={{ clipPath: "inset(0 0 100% 0 round 0 0 28px 28px)", opacity: 0.6 }}
          animate={{ clipPath: "inset(0 0 0% 0 round 0 0 28px 28px)", opacity: 1 }}
          exit={{ clipPath: "inset(0 0 100% 0 round 0 0 28px 28px)", opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 0.8, 0.24, 1] }}
          className={`nb-guest absolute z-0 space-y-2.5 rounded-b-[28px] px-4 pb-5 pt-[42px] web:md:hidden ${className}`}
        >
          {links.map((l, i) => (
            <button key={l.to} type="button" onClick={() => { onClose(); navigate(l.to); }} className={`${i ? "nb-g2" : "nb-g1"} h-[52px] w-full rounded-[18px] text-[16px] font-black`}>{l.t}</button>
          ))}
          <button type="button" onClick={() => { onClose(); onParent(); }} className="nb-g2 flex h-[52px] w-full items-center justify-center gap-2 rounded-[18px] text-[16px] font-black"><PiUsersThreeFill size={21} /> ولي الأمر</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
