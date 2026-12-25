/** كروت أدوات المعمل التلاتة، وفتح الأداة نفسها */
import { lazy, Suspense } from "react";
import { motion } from "framer-motion";
import { kashida } from "@/components/ui/KTitle";
import { EASE, NUM, ToolStyle, type ToolId } from "./kit";

const TOOLS = { balance: lazy(() => import("./Balancer")), mass: lazy(() => import("./MolarMass")), solve: lazy(() => import("./Solubility")) };
export const isTool = (x: string | null): x is ToolId => !!x && x in TOOLS;

export function Tool({ id, onBack }: { id: ToolId; onBack: () => void }) {
  const T = TOOLS[id];
  return <div className="lt @container"><motion.div key={id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="flex flex-col gap-3 md:gap-5"><Suspense fallback={<div className="lt-card h-[60vh] animate-pulse rounded-[36px]" />}><T onBack={onBack} /></Suspense></motion.div><ToolStyle /></div>;
}

const tile = (x: number, y: number, t: string, fill: string, ink = "#17112B") => <g transform={`translate(${x} ${y})`}><rect width="34" height="34" rx="10" fill={fill} /><text x="17" y="23.500" textAnchor="middle" fontSize="16" fontWeight="800" fill={ink} style={NUM}>{t}</text></g>;
const ART: Record<ToolId, React.ReactNode> = {
  balance: <><g className="tc-l"><path d="M56 44L28 104H84Z" stroke="#17112B" strokeWidth="3" fill="none" />{tile(39, 67, "H", "#FFFFFF")}<path d="M20 104H92Q86 122 66 122H46Q26 122 20 104Z" fill="#17112B" /></g><g className="tc-r"><path d="M184 44L156 104H212Z" stroke="#17112B" strokeWidth="3" fill="none" />{tile(167, 67, "O", "#6323E6", "#FFFFFF")}<path d="M148 104H220Q214 122 194 122H174Q154 122 148 104Z" fill="#17112B" /></g><path d="M115 44H125V148H115Z" fill="#17112B" /><path d="M84 160Q88 144 106 144H134Q152 144 156 160Z" fill="#17112B" /><g className="tc-b"><path d="M56 44H184" stroke="#17112B" strokeWidth="9" /></g><circle cx="120" cy="44" r="12" fill="#6323E6" /></>,
  mass: <><path d="M100 18H140M106 18V46L80 84Q75 94 86 94H154Q165 94 160 84L134 46V18" fill="none" className="tc-s" strokeWidth="6" /><g className="tc-w"><path d="M91 70H149L159 85Q163 91 153 91H87Q77 91 81 85Z" fill="#EACD2C" /></g><rect x="48" y="98" width="144" height="10" rx="5" className="tc-i" /><path d="M44 112H196L206 152Q207 160 198 160H42Q33 160 34 152Z" fill="#6323E6" /><rect x="78" y="121" width="84" height="28" rx="8" fill="#17112B" /><text x="120" y="141.500" textAnchor="middle" fontSize="19" fontWeight="800" fill="#EACD2C" style={NUM}>98.0</text></>,
  solve: <><path d="M62 22V128A22 22 0 0 0 106 128V22" className="tc-g" /><path d="M65 70H103V128A19 19 0 0 1 65 128Z" fill="#4FB3F6" /><path d="M134 22V128A22 22 0 0 0 178 128V22" className="tc-g" /><path d="M137 70H175V128A19 19 0 0 1 137 128Z" fill="#CFE8FA" /><path d="M137 118Q144 108 151 112T164 109T175 118V128A19 19 0 0 1 137 128Z" fill="#EACD2C" />{[[147, 84, 0], [163, 78, 0.5], [156, 92, 1]].map(([x, y, d]) => <circle key={x} cx={x} cy={y} r="4.500" fill="#EACD2C" className="tc-f" style={{ animationDelay: `${d}s` }} />)}<path d="M54 22H114M126 22H186" className="tc-s" strokeWidth="7" /><path d="M62 24V128A22 22 0 0 0 106 128V24M134 24V128A22 22 0 0 0 178 128V24" fill="none" className="tc-s" strokeWidth="6" /></>,
};
const CARDS: { id: ToolId; t: [string, string]; d: string; c: string }[] = [
  { id: "balance", t: ["موازن", "المعادلات"], d: "اكتب المعادلة وتتوزن على ميزان", c: "tc-y" },
  { id: "mass", t: ["الكتلة", "المولية"], d: "احسبها لأي مركب وحوّل للمول", c: "tc-n" },
  { id: "solve", t: ["جدول", "الذوبانية"], d: "اخلط أيونين وشوف هيترسب إيه", c: "tc-n" },
];
export const ToolCards = ({ open }: { open: (id: ToolId) => void }) => (
  <div className="lt @container mt-3 md:mt-5"><div className="grid grid-cols-2 gap-3 @min-[580px]:grid-cols-3 md:gap-5">
    {CARDS.map((c, i) => (
      <button key={c.id} type="button" onClick={() => open(c.id)} className={`tc ${c.c} group flex overflow-hidden rounded-[28px] text-right active:scale-[.98] md:rounded-[40px] ${i ? "flex-col px-4 pb-5 pt-4" : "items-center gap-3 px-5 py-4 max-[579px]:col-span-2 @min-[580px]:col-span-1 @min-[580px]:flex-col @min-[580px]:items-stretch @min-[580px]:gap-0 @min-[580px]:px-4 @min-[580px]:pb-5 @min-[580px]:pt-4"} @min-[900px]:px-8 @min-[900px]:pb-8 @min-[900px]:pt-7`}>
        <svg viewBox="0 0 240 172" aria-hidden fill="none" strokeLinecap="round" strokeLinejoin="round" className={`h-auto ${i ? "mx-auto w-full max-w-[270px]" : "order-2 w-[46%] shrink-0 @min-[580px]:order-none @min-[580px]:mx-auto @min-[580px]:w-full @min-[580px]:max-w-[270px]"}`} style={{ direction: "ltr" }}>{ART[c.id]}</svg>
        <span className={`block min-w-0 ${i ? "mt-3" : "flex-1 @min-[580px]:mt-3 @min-[580px]:flex-none"} @min-[900px]:mt-5`}><b className="block text-[clamp(20px,5.2vw,24px)] font-black leading-[1.4] @min-[900px]:text-[31px]">{c.t[0]} {kashida(c.t[1], 1)}</b>
          <span className="tc-d mt-0.5 block text-[clamp(14.500px,3.8vw,16px)] font-bold leading-[1.6] @min-[900px]:text-[18.500px]">{c.d}</span></span>
      </button>
    ))}
  </div><ToolStyle />
    <style>{`
      .tc { transition: transform .2s; } .tc-y { background: #EACD2C; color: #17112B; } .tc-n { background: #F4F4F5; color: #17112B; } html.dark .tc-n { background: #17171B; color: #F5F5F7; }
      .tc-n .tc-d { color: #63636B; } html.dark .tc-n .tc-d { color: #A4A4AE; } .tc-s { stroke: #17112B; } html.dark .tc-s { stroke: #F5F5F7; } .tc-i { fill: #17112B; } html.dark .tc-i { fill: #F5F5F7; } .tc-g { fill: #FFFFFF; } html.dark .tc-g { fill: #26262C; }
      .tc :is(g) { transform-box: view-box; } .tc-b { transform-origin: 120px 44px; } .tc :is(.tc-b, .tc-l, .tc-r) { transition: transform .7s cubic-bezier(.22,.8,.24,1); }
      @media (hover: hover) { .tc-y:hover .tc-b { transform: rotate(7deg); } .tc-y:hover .tc-l { transform: translateY(-8px); } .tc-y:hover .tc-r { transform: translateY(8px); } }
      @media (prefers-reduced-motion: no-preference) { .tc-f { animation: tc-f 2s ease-in infinite; } } @keyframes tc-f { 0% { transform: translateY(-8px); opacity: 0; } 25%, 70% { opacity: 1; } 100% { transform: translateY(30px); opacity: 0; } }
    `}</style></div>
);
