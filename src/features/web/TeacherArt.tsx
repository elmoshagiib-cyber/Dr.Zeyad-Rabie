/** صورة المستر بالحلقات وعناصر الجدول الدوري حواليها: في أول الرئيسية وجنب فورم الدخول والتسجيل */
import { motion, useTransform, type MotionValue } from "framer-motion";
import heroDark from "@/assets/hero-dark.webp";
import heroLight from "@/assets/hero-light.webp";
import { EASE } from "@/features/web/CourseTile";

/** عناصر حقيقية من الجدول الدوري: [الرمز، العدد الذري، من الشمال%، من فوق%، العمق، الميل، أصفر؟، المقاس] */
const TILES: [string, number, number, number, number, number, boolean, number][] = [["Zr", 40, 3, 24, 34, -9, true, 112], ["C", 6, 83, 15, 22, 10, false, 82], ["O", 8, 87, 61, 42, -7, true, 74], ["H", 1, 1, 66, 18, 8, false, 66]];
function Tile({ t: [s, n, x, y, depth, tilt, yellow, size], mx, my, i }: { t: (typeof TILES)[number]; mx: MotionValue<number>; my: MotionValue<number>; i: number }) {
  const tx = useTransform(mx, (v) => v * depth), ty = useTransform(my, (v) => v * depth);
  return (
    <motion.span aria-hidden className="absolute z-10 max-lg:origin-center max-lg:[scale:.62]" style={{ left: `${x}%`, top: `${y}%`, x: tx, y: ty }}>
      <motion.span initial={{ scale: 0, rotate: tilt * 5 }} animate={{ scale: 1, rotate: tilt }} transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.5 + i * 0.12 }} className={`wh-float relative block rounded-[24%] ${yellow ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#6323E6] text-white"}`} style={{ width: size, height: size, animationDelay: `-${i * 1.3}s` }}>
        <span dir="ltr" className="absolute left-[13%] top-[9%] font-extrabold leading-none" style={{ fontSize: size * 0.17, fontFamily: "'Geist Variable', Arial, sans-serif" }}>{n}</span>
        <span dir="ltr" className="absolute inset-0 flex items-center justify-center pt-[12%] font-extrabold leading-none" style={{ fontSize: size * 0.46, fontFamily: "'Geist Variable', Arial, sans-serif" }}>{s}</span>
      </motion.span>
    </motion.span>
  );
}

export default function TeacherArt({ mx, my, spin }: { /** مكان الماوس من -1 لـ 1 */ mx: MotionValue<number>; my: MotionValue<number>; spin?: MotionValue<number> }) {
  const px = useTransform(mx, (v) => v * -10), py = useTransform(my, (v) => v * -6);
  return (
    <>
      <motion.svg aria-hidden viewBox="0 0 600 600" className="wh-rings absolute left-1/2 top-[45%] w-[118%] -translate-x-1/2 -translate-y-1/2" style={{ rotate: spin }} fill="none">
        <circle cx="300" cy="300" r="292" strokeWidth="2" strokeDasharray="2 16" strokeLinecap="round" />
        <path d="M300 40L525 170V430L300 560L75 430V170Z" strokeWidth="2.5" />
        <circle cx="525" cy="170" r="9" className="wh-dot" /><circle cx="75" cy="430" r="9" className="wh-dot" />
      </motion.svg>
      <motion.div initial={{ opacity: 0, y: 60, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, ease: EASE }}>
        <motion.div style={{ x: px, y: py }}>
          <img src={heroLight} alt="مستر زياد ربيع، مدرس مادة الكيمياء" width={900} height={1051} fetchPriority="high" className="relative block h-auto w-full mix-blend-multiply dark:hidden" draggable={false} />
          <img src={heroDark} alt="مستر زياد ربيع، مدرس مادة الكيمياء" width={900} height={1051} fetchPriority="high" className="relative hidden h-auto w-full dark:block" draggable={false} />
        </motion.div>
      </motion.div>
      {TILES.map((t, i) => <Tile key={t[0]} t={t} mx={mx} my={my} i={i} />)}
      <style>{`
        .wh-rings { stroke: #E3E3E7; } html.dark .wh-rings { stroke: #2B2B31; } .wh-dot { fill: #EACD2C; stroke: none; }
        @media (prefers-reduced-motion: no-preference) { .wh-float { animation: wh-float 6s ease-in-out infinite; } } @keyframes wh-float { 50% { translate: 0 -12px; } }
      `}</style>
    </>
  );
}
