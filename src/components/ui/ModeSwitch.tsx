/**
 * زرار الوضع: قرص بيتزحلق وبيتحوّل من شمس لقمر. الشعاع بيتلم، وضل القمر بيدخل على القرص، وعلى الناحية التانية علامة الوضع اللي هيروحله.
 */
import { useId } from "react";
import { motion, MotionConfig } from "framer-motion";
import { useTheme } from "@/context/ThemeContext";

/** المقاس العادي للموبايل، والكبير بنفس ارتفاع زراير نافبار الموقع */
const SIZE = { m: { W: 60, H: 34 }, l: { W: 76, H: 44 } }, PAD = 4;
const MOVE = { type: "spring", stiffness: 330, damping: 27 } as const, SOFT = { duration: 0.4, ease: [0.22, 0.8, 0.24, 1] } as const;
const RAYS = Array.from({ length: 8 }, (_, i) => i * 45), MOON = "M20.500 13.800A8.300 8.300 0 0 1 10.200 3.500A8.700 8.700 0 1 0 20.500 13.800Z";

/** ctl: وضع لوحة المستر المنفصل عن وضع الموقع */
export function ModeSwitch({ className = "", size = "m", ctl }: { className?: string; size?: "m" | "l"; ctl?: { isDark: boolean; toggle: () => void } }) {
  const { W, H } = SIZE[size], K = H - PAD * 2, id = useId(), site = useTheme(), isDark = ctl ? ctl.isDark : site.isDark;
  return (
    <MotionConfig reducedMotion="user">
      <motion.button type="button" role="switch" aria-checked={isDark} aria-label="الوضع الداكن" title={isDark ? "الوضع الفاتح" : "الوضع الداكن"} onClick={(e) => (ctl ? ctl.toggle() : site.toggleTheme(e.currentTarget))} whileTap="tap" initial={false} dir="ltr"
        style={{ width: W, height: Math.max(H, 40) }} className={`mode-sw relative block shrink-0 rounded-full outline-none [-webkit-tap-highlight-color:transparent] ${className}`}>
        <span aria-hidden className="mode-track absolute inset-x-0 block rounded-full" style={{ height: H, top: (Math.max(H, 40) - H) / 2 }}>
          {/* الوضع التاني، هادي على الناحية الفاضية */}
          <motion.svg viewBox="0 0 24 24" className="mode-ic absolute" style={{ width: K * 0.6, height: K * 0.6, top: (H - K * 0.6) / 2, right: PAD + K * 0.18 }} fill="currentColor" animate={{ opacity: isDark ? 0 : 1, scale: isDark ? 0.4 : 1, rotate: isDark ? -60 : 0 }} transition={SOFT}><path d={MOON} /></motion.svg>
          <motion.svg viewBox="0 0 24 24" className="mode-ic absolute" style={{ width: K * 0.64, height: K * 0.64, top: (H - K * 0.64) / 2, left: PAD + K * 0.18 }} fill="currentColor" animate={{ opacity: isDark ? 1 : 0, scale: isDark ? 1 : 0.4, rotate: isDark ? 0 : 60 }} transition={SOFT}><circle cx="12" cy="12" r="4.800" />{RAYS.map((a) => <path key={a} d="M12 2.200V4.600" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" transform={`rotate(${a} 12 12)`} />)}</motion.svg>
          <motion.span className="absolute left-0 block" style={{ width: K, height: K, top: PAD }} animate={{ x: isDark ? W - K - PAD : PAD }} transition={MOVE}>
            <motion.svg viewBox="0 0 36 36" className="block h-full w-full" variants={{ tap: { scale: 0.88 } }} transition={MOVE}>
              <defs><clipPath id={id}><circle cx="18" cy="18" r="18" /></clipPath></defs>
              <motion.circle cx="18" cy="18" r="18" initial={false} animate={{ fill: isDark ? "#6323E6" : "#EACD2C" }} transition={SOFT} />
              <g clipPath={`url(#${id})`}>
                <motion.g initial={false} animate={{ rotate: isDark ? 90 : 0, scale: isDark ? 0.3 : 1, opacity: isDark ? 0 : 1 }} transition={SOFT} style={{ transformOrigin: "18px 18px" }}>{RAYS.map((a) => <path key={a} d="M18 5.400V8.200" stroke="#17112B" strokeWidth="2.800" strokeLinecap="round" transform={`rotate(${a} 18 18)`} />)}</motion.g>
                <motion.circle cx="18" cy="18" initial={false} animate={{ r: isDark ? 9.5 : 6, fill: isDark ? "#FFFFFF" : "#17112B" }} transition={SOFT} />
                <motion.circle r="8.400" fill="#6323E6" initial={false} animate={{ cx: isDark ? 22.5 : 40, cy: isDark ? 14 : 2 }} transition={SOFT} />
              </g>
            </motion.svg>
          </motion.span>
        </span>
        <style>{`
          .mode-track { background: #F2F2F3; color: #8E8E98; transition: background-color .35s; } html.dark .mode-track { background: #26262B; color: #A0A0AA; }
          :is(.nav-app, .nb-cap) .mode-track { background: rgba(255,255,255,.2) !important; color: #FFFFFF !important; }
          .mode-sw:focus-visible .mode-track { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
        `}</style>
      </motion.button>
    </MotionConfig>
  );
}
export default ModeSwitch;
