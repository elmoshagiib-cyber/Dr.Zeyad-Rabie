/** رسومات بوكس «سؤال في دقيقة»: ساعة إيقاف وعلامة استفهام وقلم وورقة ونجمة، بنفس ضل التيبوجرافي */
import type { ReactNode } from "react";
const INK = "#17112B", Y = "#EACD2C";
/** كل رسمة ليها ضل صلب ناحية تحت يمين زي الحروف */
const Bit = ({ x, y, r = 0, s = 1, d, children, shade }: { x: number; y: number; r?: number; s?: number; d: number; children: ReactNode; shade: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}><g className="qa" style={{ animationDelay: `-${d}s` }}><g transform={`rotate(${r}) scale(${s})`}><g transform={`rotate(${-r}) translate(6 7) rotate(${r})`} fill={INK} stroke={INK}>{shade}</g>{children}</g></g></g>
);
const Q = "M-21 -20C-21 -46 25 -48 25 -20C25 -1 1 0 1 20", STAR = "M0 -25L7.500 -9L25 -7.500L11.500 4.500L15.500 22L0 12.500L-15.500 22L-11.500 4.500L-25 -7.500L-7.500 -9Z", BOLT = "M7 -31L-19 6H-2L-8 31L19 -8H2Z";
export const QuizArt = () => (
  <svg aria-hidden viewBox="0 0 430 150" className="qa-w block h-auto w-full max-w-[290px] @min-[620px]:max-w-[430px]" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <Bit x={352} y={80} r={9} d={0} shade={<><circle r="50" strokeWidth="6" /><rect x="-9" y="-68" width="18" height="18" /><rect x="-17" y="-74" width="34" height="13" rx="5" /></>}>
      <rect x="-8" y="-66" width="16" height="18" fill="#FFFFFF" stroke={INK} strokeWidth="5" /><rect x="-17" y="-74" width="34" height="13" rx="5" fill={Y} stroke={INK} strokeWidth="5" /><circle r="49" fill={Y} stroke={INK} strokeWidth="6" /><circle r="35" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
      <path d="M0 0V-35A35 35 0 0 1 30.300 17.500Z" fill="#6323E6" opacity=".22" />{[0, 90, 180, 270].map((a) => <path key={a} d="M0 -29V-25" stroke={INK} strokeWidth="5" transform={`rotate(${a})`} />)}<g className="qa-hand"><path d="M0 0V-22" stroke={INK} strokeWidth="6" /></g><circle r="5.500" fill={INK} />
    </Bit>
    <Bit x={250} y={74} r={-8} d={1.4} shade={<><path d={Q} fill="none" strokeWidth="29" /><circle cx="1" cy="49" r="13" /></>}><path d={Q} stroke={INK} strokeWidth="29" /><circle cx="1" cy="49" r="14" fill={INK} /><path d={Q} stroke="#FFFFFF" strokeWidth="18" /><circle cx="1" cy="49" r="9" fill="#FFFFFF" /></Bit>
    <Bit x={150} y={82} r={-10} d={2.3} shade={<rect x="-37" y="-46" width="74" height="92" rx="10" strokeWidth="6" />}>
      <rect x="-37" y="-46" width="74" height="92" rx="10" fill="#FFFFFF" stroke={INK} strokeWidth="6" /><path d="M-19 -24H19M-19 -8H7" stroke="#CFCBDD" strokeWidth="7" /><circle cx="4" cy="21" r="16" fill={Y} stroke={INK} strokeWidth="5" /><path d="M-3 21L2.500 26.500L12 15.500" stroke={INK} strokeWidth="5" />
    </Bit>
    <Bit x={72} y={78} r={38} d={0.8} shade={<path d="M-13 -58H13V32L0 57L-13 32Z" strokeWidth="6" />}>
      <path d="M-13 32H13L0 57Z" fill="#F7E3B5" stroke={INK} strokeWidth="6" /><path d="M-4.500 48H4.500L0 57Z" fill={INK} stroke={INK} strokeWidth="3" /><rect x="-13" y="-42" width="26" height="74" fill={Y} stroke={INK} strokeWidth="6" /><path d="M0 -38V28" stroke="#CDAE12" strokeWidth="6" /><path d="M-13 -42V-52A6 6 0 0 1 -7 -58H7A6 6 0 0 1 13 -52V-42Z" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
    </Bit>
    <Bit x={203} y={24} r={14} s={0.62} d={1.9} shade={<path d={STAR} strokeWidth="8" />}><path d={STAR} fill={Y} stroke={INK} strokeWidth="8" /></Bit>
    <Bit x={300} y={20} r={12} s={0.6} d={3} shade={<path d={BOLT} strokeWidth="9" />}><path d={BOLT} fill="#FFFFFF" stroke={INK} strokeWidth="9" /></Bit>
    <Bit x={22} y={30} r={-14} s={0.52} d={2.7} shade={<path d={STAR} strokeWidth="9" />}><path d={STAR} fill="#FFFFFF" stroke={INK} strokeWidth="9" /></Bit>
    <style>{`@media (prefers-reduced-motion: no-preference) { .qa { animation: qa 4.6s ease-in-out infinite; } .qa-hand { animation: qa-h 12s steps(12) infinite; } } @keyframes qa { 50% { transform: translateY(-5px); } } @keyframes qa-h { to { transform: rotate(360deg); } }`}</style>
  </svg>
);
