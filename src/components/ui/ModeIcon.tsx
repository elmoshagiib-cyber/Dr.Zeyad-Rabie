/** زرار المود الصغير جنب القايمة (فون): شمس في الداكن وقمر في الفاتح، وبيلف وهو بيتبدل */
import { AnimatePresence, motion } from "framer-motion";
import { PiMoonStarsFill, PiSunFill } from "react-icons/pi";
import { useTheme } from "@/context/ThemeContext";

export function ModeIcon() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button type="button" role="switch" aria-checked={isDark} aria-label="الوضع الداكن" onClick={(e) => toggleTheme(e.currentTarget)} className="nb-round overflow-hidden !text-[#EACD2C]">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={isDark ? "sun" : "moon"} initial={{ rotate: -90, scale: 0.4, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: 90, scale: 0.4, opacity: 0 }} transition={{ duration: 0.18 }} className="flex">
          {isDark ? <PiSunFill size={24} /> : <PiMoonStarsFill size={23} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
