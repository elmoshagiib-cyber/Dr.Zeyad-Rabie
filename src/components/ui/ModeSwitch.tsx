/**
 * سويتش الوضع على الموبايل: منظر صغير جوه الكبسولة بألوان المنصة.
 * نهار: سما صفرا وشمس وجبال. ليل: الشمس بتغطس ورا الجبال والقمر والنجوم بيطلعوا، والقرص بيتزحلق قدامهم.
 */
import { motion, MotionConfig, type TargetAndTransition } from "framer-motion";
import { useTheme } from "@/context/ThemeContext";

/** المقاس العادي للموبايل، والكبير بنفس ارتفاع زراير نافبار الموقع (40) */
const SIZE = { m: { W: 56, H: 30, KNOB: 24, PAD: 3 }, l: { W: 66, H: 40, KNOB: 32, PAD: 4 } };
const MOVE = { duration: 0.65, ease: [0.45, 0, 0.15, 1] } as const;

/** ctl: وضع لوحة المستر المنفصل عن وضع الموقع */
export function ModeSwitch({ className = "", size = "m", ctl }: { className?: string; size?: "m" | "l"; ctl?: { isDark: boolean; toggle: () => void } }) {
  const { W, H, KNOB, PAD } = SIZE[size], FAR = W - KNOB - PAD;
  const site = useTheme(), isDark = ctl ? ctl.isDark : site.isDark;
  const go = (light: TargetAndTransition, dark: TargetAndTransition) => ({ initial: false as const, animate: isDark ? dark : light, transition: MOVE });
  return (
    <MotionConfig reducedMotion="user">
      <motion.button type="button" role="switch" aria-checked={isDark} aria-label="الوضع الداكن" onClick={(e) => (ctl ? ctl.toggle() : site.toggleTheme(e.currentTarget))} whileTap={{ scale: 0.95 }} dir="ltr"
        style={{ width: W, height: Math.max(H, 40) }} className={`mode-sw relative block shrink-0 rounded-full outline-none [-webkit-tap-highlight-color:transparent] ${className}`}>
        <span aria-hidden className="mode-track absolute inset-x-0 block overflow-hidden rounded-full" style={{ height: H, top: (Math.max(H, 40) - H) / 2 }}>
          <svg viewBox="0 0 66 34" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 block h-full w-full" fill="none">
            <motion.rect width="66" height="34" {...go({ fill: "#EACD2C" }, { fill: "#2A1170" })} />
            {/* الشمس */}
            <motion.g {...go({ y: 0 }, { y: 26 })}><circle cx="47" cy="12.500" r="8.500" fill="#FFFFFF" opacity=".38" /><circle cx="47" cy="12.500" r="5.200" fill="#FFFFFF" /></motion.g>
            {/* القمر والنجوم */}
            <motion.path d="M22.600 14.800A6 6 0 1 1 16.200 6.200A5 5 0 0 0 22.600 14.800Z" fill="#EACD2C" {...go({ y: 26 }, { y: 0 })} />
            <motion.g fill="#FFFFFF" {...go({ opacity: 0 }, { opacity: 1 })}><circle cx="8.500" cy="10" r=".9" /><circle cx="28" cy="7" r="1.100" /><circle cx="31.500" cy="14.500" r=".8" /><path d="M27 12.500L33 9" stroke="#FFFFFF" strokeWidth=".9" strokeLinecap="round" opacity=".7" /></motion.g>
            {/* سحابة */}
            <motion.path d="M31 12.500h8.500a2.300 2.300 0 0 0 0-4.600 3.600 3.600 0 0 0-6.700-.7A2.700 2.700 0 0 0 31 12.500Z" fill="#FFFFFF" {...go({ x: 0, opacity: 1 }, { x: 12, opacity: 0 })} />
            {/* الجبال: القريب بيتحرك أكتر من البعيد */}
            <motion.path d="M-12 36V27L2 20L10 24L22 15L31 22L42 15.500L52 23L62 17L80 26V36Z" {...go({ x: 0, fill: "#6323E6" }, { x: -4, fill: "#4E18BF" })} />
            <motion.path d="M-16 36V28Q-4 23 8 27T32 27.500T56 25.500T84 28V36Z" {...go({ x: 0, fill: "#4814B0" }, { x: -9, fill: "#170A3D" })} />
          </svg>
          <motion.span className="mode-disc absolute left-0 block rounded-full" style={{ top: PAD, height: KNOB }} initial={false}
            animate={{ x: isDark ? FAR : PAD, width: [KNOB, KNOB * 1.3, KNOB], marginLeft: isDark ? [0, -KNOB * 0.3, 0] : 0 }}
            transition={{ x: MOVE, width: { duration: MOVE.duration, ease: "easeInOut" }, marginLeft: { duration: MOVE.duration, ease: "easeInOut" } }} />
          <span className="mode-rim absolute inset-0 rounded-full" />
        </span>
        <style>{`
          .mode-disc { background: #FFFFFF; box-shadow: 0 1px 2px rgba(20,10,50,.3), 0 3px 8px rgba(20,10,50,.28); }
          .mode-rim { box-shadow: inset 0 0 0 1.5px rgba(20,10,50,.12), inset 0 2px 4px rgba(20,10,50,.18); } html.dark .mode-rim { box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.14), inset 0 2px 4px rgba(0,0,0,.3); }
          .mode-sw:focus-visible .mode-track { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
        `}</style>
      </motion.button>
    </MotionConfig>
  );
}
export default ModeSwitch;
