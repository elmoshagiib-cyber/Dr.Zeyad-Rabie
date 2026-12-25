/** قطع البطولة والأبطال: الميدالية، والشارة، والوش، والألوان */
import { useId } from "react";
import { motion } from "framer-motion";
import { PiLockSimpleFill } from "react-icons/pi";
import { levelOf, type BadgeDef, type Level } from "./store";

export const NUM = { fontFamily: "'Geist Variable', Arial, sans-serif" };
export const EASE = [0.22, 0.8, 0.24, 1] as const;
const P = Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return [Math.cos(a), Math.sin(a)]; });
const hex = (r: number) => P.map(([x, y]) => `${(50 + x * r).toFixed(2)} ${(50 + y * r).toFixed(2)}`).join("L");

/** ميدالية المستوى: حلقة بنزين مقصوصة زي الماسة، وعليها رمز العنصر */
export function Medal({ level, size = 64, shine = false }: { level: Level; size?: number; shine?: boolean }) {
  const id = useId(), [hi, mid, lo] = level.c, tone = [hi, mid, lo, lo, mid, hi];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`مستوى ${level.name}`} className="shrink-0" style={{ direction: "ltr" }}>
      <defs><clipPath id={id}><path d={`M${hex(48)}Z`} /></clipPath></defs>
      <path d={`M${hex(47)}Z`} fill={mid} stroke={mid} strokeWidth="6" strokeLinejoin="round" />
      {P.map(([x, y], i) => { const [a, b] = P[(i + 1) % 6]; return <path key={i} d={`M${50 + x * 47} ${50 + y * 47}L${50 + a * 47} ${50 + b * 47}L${50 + a * 33} ${50 + b * 33}L${50 + x * 33} ${50 + y * 33}Z`} fill={tone[i]} />; })}
      <path d={`M${hex(33)}Z`} fill={hi} fillOpacity=".92" />
      <text x="50" y="59" textAnchor="middle" fontSize="28" fontWeight="800" fill={level.ink} style={NUM}>{level.sym}</text>
      {shine && <g clipPath={`url(#${id})`}><path d="M-46 110L-18 -10H-4L-32 110Z" fill="#FFFFFF" fillOpacity=".55" className="cb-shine" /></g>}
    </svg>
  );
}
export const LifeMedal = ({ life, size }: { life: number; size?: number }) => <Medal level={levelOf(life)} size={size} />;

/** شارة إنجاز: مقفولة بيبان عليها وصل لحد فين */
export function Badge({ b, v, i }: { b: BadgeDef; v: number; i: number }) {
  const on = v >= b.goal, p = Math.min(1, v / b.goal), c = 2 * Math.PI * 43, I = b.I, yellow = i % 3 === 1;
  return (
    <motion.li initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: (i % 6) * 0.04, ease: EASE }} className="flex flex-col items-center text-center">
      <span className="relative block h-[88px] w-[88px] md:h-[104px] md:w-[104px]">
        <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">{on
          ? <><path d={`M${hex(44)}Z`} fill={yellow ? "#EACD2C" : "#6323E6"} stroke={yellow ? "#EACD2C" : "#6323E6"} strokeWidth="8" strokeLinejoin="round" /><path d={`M${hex(38)}Z`} fill="none" stroke={yellow ? "#17112B" : "#FFFFFF"} strokeOpacity=".34" strokeWidth="1.800" strokeDasharray="4 3.500" strokeLinejoin="round" /></>
          : <><circle cx="50" cy="50" r="43" className="cb-off" /><circle cx="50" cy="50" r="43" fill="none" className="cb-arc" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 50 50)" style={{ opacity: p ? 1 : 0 }} /></>}</svg>
        <span className={`absolute inset-0 flex items-center justify-center text-[38px] md:text-[44px] ${on ? (yellow ? "text-[#17112B]" : "text-white") : "cb-lock"}`}><I /></span>
        {!on && !p && <span className="cb-pad absolute bottom-0 left-1 flex h-7 w-7 items-center justify-center rounded-full"><PiLockSimpleFill size={14} /></span>}
      </span>
      <b className={`mt-2 text-[16px] font-black leading-[1.5] md:text-[17.500px] ${on ? "cb-t" : "cb-m"}`}>{b.t}</b>
      <span className="cb-m text-[14px] font-bold leading-[1.5] md:text-[15px]">{on ? b.d : p ? <bdi className="tabular-nums">{v} / {b.goal}</bdi> : b.d}</span>
    </motion.li>
  );
}
export const Face = ({ name, pic, size, className = "cb-face text-white" }: { name?: string; pic?: string | null; size: number; className?: string }) => <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-black ${className}`} style={{ width: size, height: size, fontSize: size * 0.4 }}>{pic ? <img src={pic} alt="" className="h-full w-full object-cover" /> : (name || "؟").trim()[0]}</span>;

export const ChampStyle = () => (
  <style>{`
    .cb-t { color: #17112B; } html.dark .cb-t { color: #F5F5F7; } .cb-m { color: #63636B; } html.dark .cb-m { color: #A4A4AE; } .cb-h { color: #6323E6; } html.dark .cb-h { color: #FFFFFF; } .cb-ac { color: #6323E6; } html.dark .cb-ac { color: #EACD2C; }
    .cb-card { background: #F4F4F5; } html.dark .cb-card { background: #17171B; } .cb-in { background: #FFFFFF; } html.dark .cb-in { background: #26262C; } .cb-p { background: #6323E6; color: #FFFFFF; } html.dark .cb-p { background: #4814B0; }
    .cb-face { background: #17112B; } html.dark .cb-face { background: #4814B0; }
    .cb-tr { background: #E2E2E6; } html.dark .cb-tr { background: #2F2F37; } .cb-bar { background: #6323E6; } html.dark .cb-bar { background: #EACD2C; } .cb-line + .cb-line { border-top: 1px solid #E4E4E8; } html.dark .cb-line + .cb-line { border-top-color: #2A2A30; }
    .cb-off { fill: #ECECEF; } html.dark .cb-off { fill: #232329; } .cb-arc { stroke: #6323E6; } html.dark .cb-arc { stroke: #EACD2C; } .cb-lock { color: #A3A3AD; } html.dark .cb-lock { color: #62626C; } .cb-pad { background: #FFFFFF; color: #63636B; } html.dark .cb-pad { background: #34343C; color: #C9C9D1; }
    .cb button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .cb :is(button, a):focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; }
    @media (prefers-reduced-motion: no-preference) { .cb-shine { animation: cb-shine 4.5s ease-in-out infinite; } } @keyframes cb-shine { 0%, 55% { transform: translateX(0); } 85%, 100% { transform: translateX(180px); } }
  `}</style>
);
