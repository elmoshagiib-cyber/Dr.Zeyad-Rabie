/** قطع صفحات الطالب على التابلت والكمبيوتر */
import { useId, type ReactNode } from "react";
import { motion } from "framer-motion";
import { kashida } from "@/components/ui/KTitle";
import { BarPattern } from "@/components/layout/BarArt";

export const EASE = [0.22, 0.8, 0.24, 1] as const;
export const Desk = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`dk app:max-md:hidden ${className}`}>{children}</div>;
export const DeskHead = ({ title, n = 1, children }: { title: string; n?: number; children?: ReactNode }) => (
  <header className="dk-head mb-6 flex min-h-[56px] flex-wrap items-center justify-between gap-x-6 gap-y-3 app:hidden max-md:hidden">
    <h1 className="dk-h text-[clamp(32px,3.3vw,46px)] font-black leading-[1.5]">{kashida(title, n)}</h1>{children}
  </header>
);
export const H2 = ({ children, side }: { children: string; side?: ReactNode }) => <div className="mb-4 flex items-baseline justify-between gap-4"><h2 className="dk-t text-[25px] font-black leading-[1.5]">{kashida(children, 1)}</h2>{side}</div>;

/** لوح بنفسجي برسومات الكيميا */
export function Panel({ children, className = "", yellow = false }: { children: ReactNode; className?: string; yellow?: boolean }) {
  const id = useId();
  return (
    <section className={`relative overflow-hidden rounded-[30px] md:rounded-[36px] ${yellow ? "bg-[#EACD2C] text-[#17112B]" : "dk-panel text-white"} ${className}`}>
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={id} color={yellow ? "#17112B" : "#FFFFFF"} /></defs><rect width="100%" height="100%" fill={`url(#${id})`} opacity={yellow ? 0.3 : 0.55} /></svg>
      <div className="relative">{children}</div>
    </section>
  );
}
export function Chips<T extends string>({ items, value, onChange }: { items: [T, string, number?][]; value: T; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div role="tablist" className="no-scrollbar flex gap-2 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 md:flex-wrap">
      {items.map(([k, t, n]) => { const on = value === k; return (
        <button key={k} role="tab" aria-selected={on} type="button" onClick={() => onChange(k)} className={`relative h-12 shrink-0 whitespace-nowrap rounded-full px-5 text-[16px] font-black ${on ? "dk-on" : "dk-chip"}`}>
          {on && <motion.i layoutId={id} className="dk-pill absolute inset-0 block rounded-full" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
          <span className="relative">{t}{n !== undefined && <bdi className="mr-2 tabular-nums opacity-75">{n}</bdi>}</span>
        </button>); })}
    </div>
  );
}
/** دايرة النسبة */
export function Ring({ v, size = 76, w = 9, children }: { v: number; size?: number; w?: number; children?: ReactNode }) {
  const r = (size - w) / 2, c = 2 * Math.PI * r, tone = v >= 85 ? "dk-good" : v >= 50 ? "dk-mid" : "dk-low";
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${tone}`} style={{ width: size, height: size }}>
      <svg aria-hidden viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" className="dk-track-s" strokeWidth={w} /><motion.circle initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(100, v) / 100) }} transition={{ duration: 0.9, ease: EASE }} cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeDasharray={c} /></svg>
      <b className="dk-t relative font-black tabular-nums" style={{ fontSize: size * 0.25 }}>{children ?? `${v}%`}</b>
    </span>
  );
}
/** دورق بيتملي على قد النسبة */
export function Fill({ v, className = "" }: { v: number; className?: string }) {
  const id = useId(), y = 214 - (Math.max(4, Math.min(100, v)) / 100) * 150, B = "M82 14V82L22 188A24 24 0 0 0 43 224H177A24 24 0 0 0 198 188L138 82V14Z";
  return (
    <svg aria-hidden viewBox="0 0 220 240" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs><clipPath id={id}><path d={B} /></clipPath></defs><path d={B} fill="#FFFFFF" fillOpacity=".12" />
      <g clipPath={`url(#${id})`}><motion.g initial={{ y: 160 }} animate={{ y: 0 }} transition={{ duration: 1.3, ease: EASE }}><path className="dk-wv" d={`M-80 ${y}q20 -9 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V240H-80Z`} fill="#EACD2C" />{[[88, 0], [128, 1.1], [108, 2]].map(([x, d]) => <circle key={x} className="dk-bb" cx={x} cy="214" r="6" fill="#FFFFFF" fillOpacity=".75" style={{ animationDelay: `${d}s` }} />)}</motion.g></g>
      <path d={B} stroke="#FFFFFF" strokeWidth="8" /><path d="M68 14H152" stroke="#FFFFFF" strokeWidth="11" /><path d="M58 174L84 128" stroke="#FFFFFF" strokeWidth="7" opacity=".7" />
    </svg>
  );
}
export const Bones = ({ n = 3, h = 110 }: { n?: number; h?: number }) => <div className="space-y-4">{Array.from({ length: n }, (_, i) => <div key={i} className="dk-card animate-pulse rounded-[28px]" style={{ height: h }} />)}</div>;
export const Nothing = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => (
  <Panel className="px-6 py-10 text-center md:px-8 md:py-12"><Fill v={18} className="mx-auto h-[170px]" /><b className="mt-5 block text-[27px] font-black leading-[1.5] md:text-[32px]">{title}</b>{text && <p className="mx-auto max-w-[460px] text-[18px] font-bold leading-[1.8]">{text}</p>}{children && <div className="mt-6">{children}</div>}</Panel>
);
export const day = (s?: string | null) => (s ? new Date(s).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }) : "");

export const DeskStyle = () => (
  <style>{`
    .dk-h { color: #6323E6; } html.dark .dk-h { color: #FFFFFF; } .dk-t { color: #14101F; } html.dark .dk-t { color: #F5F5F7; } .dk-m { color: #63636B; } html.dark .dk-m { color: #A0A0AA; } .dk-p { color: #6323E6; } html.dark .dk-p { color: #EACD2C; }
    .dk-panel { background: #6323E6; } html.dark .dk-panel { background: #4E18BF; }
    .dk-card { background: #F5F5F6; } html.dark .dk-card { background: #151518; } .dk-in2 { background: #FFFFFF; } html.dark .dk-in2 { background: #232328; }
    .dk-chip { background: #F2F2F3; color: #14101F; } html.dark .dk-chip { background: #1C1C20; color: #F5F5F7; } .dk-on { color: #FFFFFF; } html.dark .dk-on { color: #17112B; } .dk-pill { background: #6323E6; } html.dark .dk-pill { background: #EACD2C; }
    .dk-btn { background: #6323E6; color: #FFFFFF; } html.dark .dk-btn { background: #EACD2C; color: #17112B; }
    .dk-track { background: #E2E2E6; } html.dark .dk-track { background: #2B2B31; } .dk-track-s { stroke: #E2E2E6; } html.dark .dk-track-s { stroke: #2B2B31; } .dk-bar { background: #6323E6; } html.dark .dk-bar { background: #EACD2C; } .dk-bar2 { background: #CDCDD4; } html.dark .dk-bar2 { background: #45454E; }
    .dk-good { color: #15803D; } html.dark .dk-good { color: #4ADE80; } .dk-mid { color: #6323E6; } html.dark .dk-mid { color: #EACD2C; } .dk-low { color: #D03A2E; } html.dark .dk-low { color: #F87171; }
    .dk-row { transition: background-color .25s, transform .35s cubic-bezier(.22,.8,.24,1); } @media (hover: hover) { button.dk-row:hover, a.dk-row:hover { background: #EDEDEF; transform: translateX(-6px); } html.dark :is(button, a).dk-row:hover { background: #1E1E23; } }
    .dk button, .dk a { cursor: pointer; -webkit-tap-highlight-color: transparent; } .dk :is(button, a):focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; }
    .dk-press { transition: transform .3s cubic-bezier(.34,1.56,.64,1); } .dk-press:hover { transform: translateY(-2px) scale(1.02); } .dk-press:active { transform: scale(.96); }
    @media (prefers-reduced-motion: no-preference) { .dk-wv { animation: dk-wv 3.6s linear infinite; } .dk-bb { animation: dk-bb 3.2s ease-in infinite; } }
    @keyframes dk-wv { to { transform: translateX(80px); } } @keyframes dk-bb { 0% { transform: none; opacity: 0; } 15% { opacity: 1; } 100% { transform: translateY(-90px); opacity: 0; } }
  `}</style>
);
