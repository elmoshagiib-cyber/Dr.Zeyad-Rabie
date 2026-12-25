/** قطع مشتركة بين أدوات المعمل: كتابة الصيغ، والحقل بتاعها ولوحة المفاتيح، والألوان */
import { useRef, type ReactNode } from "react";
import { PiArrowRightBold, PiBackspaceFill, PiXBold } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { guess } from "./chem";

export const EASE = [0.22, 0.8, 0.24, 1] as const;
export const NUM = { fontFamily: "'Geist Variable', Arial, sans-serif" };
export type ToolId = "balance" | "mass" | "solve";

/** الصيغة بأرقامها الصغيرة تحت وشحنتها فوق */
export function F({ t, className = "" }: { t: string; className?: string }) {
  const [body, ch] = t.split("^"), out: { x: string; sub: boolean }[] = [];
  for (const c of body) {
    const last = out[out.length - 1], num = /\d/.test(c), sub = num && !!last && (last.sub || /[A-Za-z)]$/.test(last.x));
    if (last && last.sub === sub) last.x += c; else out.push({ x: c, sub });
  }
  return <bdi dir="ltr" className={`inline-block whitespace-nowrap ${className}`} style={NUM}>{out.map((p, i) => (p.sub ? <sub key={i} className="text-[.64em] leading-none">{p.x}</sub> : p.x.replace(".", " · ")))}{ch && <sup className="text-[.64em] leading-none">{ch.replace("-", "−")}</sup>}</bdi>;
}

export const Head = ({ title, onBack, children }: { title: string; onBack: () => void; children?: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
    <button type="button" onClick={onBack} aria-label="ارجع للمعمل" className="lt-b flex h-12 w-12 shrink-0 items-center justify-center rounded-full"><PiArrowRightBold size={20} /></button>
    <h1 className="lt-h min-w-0 flex-1 text-[clamp(25px,3.6vw,42px)] font-black leading-[1.4]">{title.split(" ").map((w, i, a) => (i === a.length - 1 ? kashida(w, 1) : `${w} `))}</h1>
    {children}
  </div>
);

export function Seg<T extends string>({ items, value, onChange, id, className = "" }: { items: [T, ReactNode][]; value: T; onChange: (v: T) => void; id: string; className?: string }) {
  return <div role="group" className={`lt-seg grid rounded-full p-1.5 ${className}`} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>{items.map(([k, t]) => <button key={k} type="button" data-seg={id} aria-pressed={value === k} onClick={() => onChange(k)} className={`h-11 whitespace-nowrap rounded-full px-4 text-[15px] font-black transition-colors duration-200 md:h-12 md:px-6 md:text-[17px] ${value === k ? "lt-on" : "lt-t"}`}>{t}</button>)}</div>;
}

const EL = "H C N O Na Mg Al P S Cl K Ca Cr Mn Fe Cu Zn Br Ag I Ba Pb".split(" ");
/** حقل الصيغة: بيتكتب فيه من الكيبورد أو من الأزرار اللي تحته */
export function Field({ value, onChange, placeholder, label, eq = false, error }: { value: string; onChange: (v: string) => void; placeholder: string; label: string; eq?: boolean; error?: string | null }) {
  const ref = useRef<HTMLInputElement>(null);
  const put = (x: string) => {
    const el = ref.current, a = el?.selectionStart ?? value.length, b = el?.selectionEnd ?? value.length;
    const t = x === "⌫" ? (a === b ? value.slice(0, Math.max(0, a - 1)) + value.slice(b) : value.slice(0, a) + value.slice(b)) : value.slice(0, a) + x + value.slice(b);
    const at = x === "⌫" ? (a === b ? Math.max(0, a - 1) : a) : a + x.length;
    onChange(t); requestAnimationFrame(() => el?.setSelectionRange(at, at));
  };
  const key = "lt-key flex h-11 shrink-0 items-center justify-center rounded-[13px] text-[17px] font-extrabold active:scale-95 md:h-12 md:rounded-[15px]";
  const Key = ({ k, w = "min-w-[46px] px-2.5", t, al }: { k: string; w?: string; t?: ReactNode; al?: string }) => <button type="button" aria-label={al} onPointerDown={(e) => e.preventDefault()} onClick={() => put(k)} className={`${key} ${w}`} style={NUM}>{t ?? k}</button>;
  const tips = error && value && !eq ? guess(value) : [];
  return (
    <div className="lt-card rounded-[30px] p-3.5 md:rounded-[36px] md:p-5">
      <label className="lt-in flex h-[66px] items-center gap-2 rounded-[22px] pl-2.5 pr-5 md:h-[78px] md:rounded-[26px]" dir="ltr">
        <span className="sr-only">{label}</span>
        <input ref={ref} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} dir="ltr" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="done" onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className="h-full min-w-0 flex-1 bg-transparent pl-3 text-left font-extrabold outline-none" style={{ ...NUM, fontSize: value.length > 26 ? "clamp(16px, 4.300vw, 20px)" : value.length > 17 ? "clamp(18px, 4.800vw, 24px)" : "clamp(22px, 5.800vw, 30px)" }} />
        {value && <button type="button" onClick={() => { onChange(""); ref.current?.focus(); }} aria-label="امسح" className="lt-b flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><PiXBold size={16} /></button>}
      </label>
      <div dir="ltr" className="no-scrollbar -mx-3.5 mt-2.5 flex gap-1.5 overflow-x-auto px-3.5 md:mx-0 md:flex-wrap md:px-0">{EL.map((x) => <Key key={x} k={x} />)}</div>
      <div dir="ltr" className="mt-1.5 grid grid-cols-8 gap-1.5 md:flex md:flex-wrap">{[..."1234567890()"].map((x) => <Key key={x} k={x} w="md:w-[46px]" />)}{eq ? <><Key k=" + " t="+" w="md:w-[46px]" /><Key k=" → " t="→" w="md:w-[64px]" /></> : <Key k="." t="·" al="نقطة ماء التبلور" w="md:w-[46px]" />}<Key k="⌫" t={<PiBackspaceFill size={22} />} al="امسح حرف" w={`${eq ? "col-span-2" : "col-span-3"} md:w-[64px]`} /></div>
      {error && value && <p role="status" className="lt-err mt-3 flex flex-wrap items-center gap-2 px-1 text-[16px] font-extrabold leading-[1.7]">{error}{tips.map((t) => <button key={t} type="button" onClick={() => onChange(t)} className="lt-key h-10 rounded-full px-4 text-[16px] font-extrabold"><F t={t} /></button>)}</p>}
    </div>
  );
}

export const Try = ({ items, onPick, value }: { items: [string, string][]; onPick: (v: string) => void; value: string }) => (
  <div className="no-scrollbar -mx-2.5 flex gap-2 overflow-x-auto px-2.5 md:mx-0 md:flex-wrap md:px-0">
    {items.map(([v, t]) => <button key={v} type="button" onClick={() => onPick(v)} className={`h-11 shrink-0 rounded-full px-5 text-[15.500px] font-extrabold md:h-12 md:text-[16.500px] ${value === v ? "lt-on" : "lt-b"}`}>{t}</button>)}
  </div>
);

export const ToolStyle = () => (
  <style>{`
    .lt { --ink: #17112B; --mut: #63636B; } html.dark .lt { --ink: #F5F5F7; --mut: #A4A4AE; }
    .lt-t { color: var(--ink); } .lt-m { color: var(--mut); } .lt-h, .lt-ac { color: #6323E6; } html.dark .lt-h { color: #FFFFFF; } html.dark .lt-ac { color: #EACD2C; }
    .lt-card { background: #F4F4F5; } html.dark .lt-card { background: #17171B; } .lt-in { background: #FFFFFF; color: var(--ink); } html.dark .lt-in { background: #0B0B0D; } .lt-in input::placeholder { color: #A5A5AE; } html.dark .lt-in input::placeholder { color: #6A6A74; }
    .lt-in:focus-within { outline: 3px solid #6323E6; } html.dark .lt-in:focus-within { outline-color: #EACD2C; }
    .lt-key { background: #FFFFFF; color: #17112B; transition: transform .12s; } html.dark .lt-key { background: #26262C; color: #F5F5F7; }
    .lt-b { background: #F2F2F3; color: #17112B; transition: background-color .2s, transform .15s; } html.dark .lt-b { background: #1F1F24; color: #F5F5F7; } @media (hover: hover) { .lt-b:hover { background: #E7E7EA; } html.dark .lt-b:hover { background: #2A2A31; } }
    .lt-card .lt-b { background: #FFFFFF; } html.dark .lt-card .lt-b { background: #26262C; }
    .lt-seg { background: #F2F2F3; } html.dark .lt-seg { background: #1F1F24; } .lt-card .lt-seg { background: #FFFFFF; } html.dark .lt-card .lt-seg { background: #0B0B0D; } .lt-on { background: #6323E6; color: #FFFFFF; } html.dark .lt-on { background: #EACD2C; color: #17112B; }
    .lt-err { color: #C2261C; } html.dark .lt-err { color: #FF8A80; } .lt-stage { background: #6323E6; color: #FFFFFF; } html.dark .lt-stage { background: #4814B0; }
    .lt-line + .lt-line { border-top: 1px solid #E3E3E7; } html.dark .lt-line + .lt-line { border-top-color: #2A2A30; } @container (min-width: 900px) { .lt-line + .lt-line { border-top: 0 !important; } } .lt-tr { background: #E3E3E7; } html.dark @container (min-width: 900px) { .lt-line + .lt-line { border-top: 0 !important; } } .lt-tr { background: #2F2F37; }
    .lt button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .lt :is(button, a):focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; }
    .lt input[type=number]::-webkit-inner-spin-button { display: none; } .lt input[type=number] { -moz-appearance: textfield; }
  `}</style>
);
