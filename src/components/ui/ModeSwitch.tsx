/**
 * سويتش الوضع على الموبايل: كبسولة بلون المنصة، الشمس في ناحية والقمر في ناحية،
 * والقرص بيتمدد وهو ماشي وبيغطي على الوضع الشغال.
 */
import { motion, MotionConfig } from "framer-motion";
import { PiMoonFill, PiSunFill } from "react-icons/pi";
import { useTheme } from "@/context/ThemeContext";

const W = 66;
const KNOB = 28;
const PAD = 3;
const FAR = W - KNOB - PAD;
const EASE = [0.32, 0.72, 0, 1] as const;

export function ModeSwitch({ className = "" }: { className?: string }) {
  const { isDark, toggleTheme } = useTheme();
  const icon = (on: boolean) => ({ animate: { scale: on ? 1 : 0.86, rotate: on ? 0 : -35 }, transition: { duration: 0.42, ease: EASE } });
  return (
    <MotionConfig reducedMotion="user">
      <motion.button type="button" role="switch" aria-checked={isDark} aria-label="الوضع الداكن" onClick={(e) => toggleTheme(e.currentTarget)} whileTap={{ scale: 0.95 }} dir="ltr"
        style={{ width: W }} className={`mode-sw relative block h-11 shrink-0 rounded-full outline-none [-webkit-tap-highlight-color:transparent] ${className}`}>
        <span aria-hidden className="mode-track absolute inset-x-0 top-[5px] block h-[34px] rounded-full">
          <motion.span className="mode-disc absolute top-[3px] block h-[28px] rounded-full" initial={false}
            animate={{ left: isDark ? [PAD, PAD + 8, FAR] : [FAR, FAR - 18, PAD], width: [KNOB, KNOB + 10, KNOB] }} transition={{ duration: 0.42, ease: EASE, times: [0, 0.45, 1] }} />
          <motion.span className={`absolute left-[3px] top-[3px] flex h-[28px] w-[28px] items-center justify-center ${isDark ? "mode-off" : "mode-on"}`} initial={false} {...icon(!isDark)}><PiSunFill size={18} /></motion.span>
          <motion.span className={`absolute right-[3px] top-[3px] flex h-[28px] w-[28px] items-center justify-center ${isDark ? "mode-on" : "mode-off"}`} initial={false} {...icon(isDark)}><PiMoonFill size={17} /></motion.span>
        </span>
        <style>{`
          .mode-track { background: #6323E6; transition: background-color .35s; } html.dark .mode-track { background: #2A2A30; box-shadow: inset 0 0 0 1px #37373F; }
          .mode-disc { background: #FFFFFF; box-shadow: 0 1px 2px rgba(20,16,31,.22), 0 3px 8px rgba(20,16,31,.18); } html.dark .mode-disc { background: #EACD2C; }
          .mode-on, .mode-off { transition: color .3s; }
          .mode-on { color: #6323E6; } html.dark .mode-on { color: #1F1A05; }
          .mode-off { color: rgba(255,255,255,.72); } html.dark .mode-off { color: #8E8E98; }
          .mode-sw:focus-visible .mode-track { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
        `}</style>
      </motion.button>
    </MotionConfig>
  );
}
export default ModeSwitch;
