/** رسمتين المنصة: «يالا نصلي» و«خد نفسك وهنكمل»، بألوان الهوية وبحركة هادية */
import { motion } from "framer-motion";

const POP = { initial: { scale: 0.6, opacity: 0, rotate: -5 }, animate: { scale: 1, opacity: 1, rotate: 0 }, transition: { type: "spring", stiffness: 150, damping: 13 } } as const;
const Spark = ({ x, y, s, d }: { x: number; y: number; s: number; d: number }) => <svg aria-hidden viewBox="0 0 20 20" className="ca-tw absolute" style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, animationDelay: `-${d}s` }}><path d="M10 0C11 6.500 13.500 9 20 10C13.500 11 11 13.500 10 20C9 13.500 6.500 11 0 10C6.500 9 9 6.500 10 0Z" fill="#EACD2C" /></svg>;

export const PrayArt = ({ className = "" }: { className?: string }) => (
  <motion.div {...POP} className={`relative ${className}`}>
    <img src="/images/stickers/pray.svg" alt="يالا نصلي" width={942} height={840} draggable={false} className="ca-sway block h-auto w-full" />
    <Spark x={10} y={16} s={6} d={0} /><Spark x={84} y={30} s={4.500} d={1.1} /><Spark x={14} y={44} s={4} d={2} /><Spark x={91} y={8} s={3.500} d={0.6} />
    <ArtStyle />
  </motion.div>
);

/** p: البطارية مشحونة قد إيه (0 لـ 1). من غيرها بتتملي وتفضى لوحدها */
export const RestArt = ({ className = "", p }: { className?: string; p?: number }) => (
  <motion.div {...POP} className={`ca-rest relative ${className}`}>
    {/* البطارية والسلك بلون الصفحة عشان يبانوا في الفاتح والغامق */}
    <svg viewBox="0 0 300 132" className="relative z-10 -mb-[15.500%] block w-full" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <motion.path initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, delay: 0.25, ease: "easeInOut" }} d="M107 128C109 96 92 90 58 88C28 87 13 74 14 53C15 32 30 25 42 34C48 39 52 41 58 41" strokeWidth="4.500" />
      <rect x="58" y="34" width="26" height="14" rx="2.500" fill="currentColor" stroke="none" /><path d="M84 37H92M84 45H92" strokeWidth="2.500" />
      <rect x="92" y="14" width="112" height="54" rx="9" strokeWidth="4.500" /><path d="M210 33V49" strokeWidth="8" />
      <clipPath id="ca-b"><rect x="97" y="19" width="102" height="44" rx="5.500" /></clipPath>
      <g clipPath="url(#ca-b)">{p === undefined ? <rect x="97" y="19" width="102" height="44" fill="#EACD2C" stroke="none" className="ca-fill" /> : <motion.rect x="97" y="19" height="44" fill="#EACD2C" stroke="none" initial={false} animate={{ width: 102 * Math.max(0.08, Math.min(1, p)) }} transition={{ duration: 0.8 }} />}</g>
      <path className="ca-bolt" d="M151 24L138 44H147L144 58L158 37H149Z" fill="#6323E6" stroke="none" />
    </svg>
    <img src="/images/stickers/rest.svg" alt="خد نفسك وهنكمل" width={936} height={684} draggable={false} className="ca-breath block h-auto w-full" />
    <ArtStyle />
  </motion.div>
);
const ArtStyle = () => <style>{`
  @media (prefers-reduced-motion: no-preference) {
    .ca-sway { animation: ca-sway 6s ease-in-out infinite; } .ca-tw { animation: ca-tw 3.2s ease-in-out infinite; } .ca-bolt { animation: ca-bolt 2s ease-in-out infinite; } .ca-fill { transform-origin: 97px 0; animation: ca-fill 6s cubic-bezier(.4,0,.3,1) infinite; }
    /* شهيق 4 ثواني وزفير 4 ثواني */
    .ca-breath { animation: ca-breath 8s ease-in-out infinite; transform-origin: 50% 40%; }
  }
  @keyframes ca-sway { 50% { transform: translateY(-2.2%); } } @keyframes ca-tw { 0%, 100% { opacity: .15; transform: scale(.6); } 50% { opacity: 1; transform: scale(1) rotate(20deg); } } @keyframes ca-bolt { 50% { opacity: .45; } } @keyframes ca-fill { 0% { transform: scaleX(.1); } 85%, 100% { transform: scaleX(1); } } @keyframes ca-breath { 50% { transform: scale(1.045); } }
`}</style>;
