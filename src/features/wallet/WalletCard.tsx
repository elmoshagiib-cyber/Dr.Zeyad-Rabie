/**
 * المحفظة نفسها: جلد بنفسجي بخياطة، وطالع منها بطاقتين زجاج، والرصيد على الجيب اللي قدام.
 * نفس الشكل في النافبار وصفحة المحفظة وصفحة الدفع. كل المقاسات بنسبة عرض المحفظة (cqw).
 */
import { useId, useState } from "react";
import { motion } from "framer-motion";
import { PiCheckBold, PiCopyBold, PiEyeBold, PiEyeSlashBold, PiPlusBold } from "react-icons/pi";
import { pretty, type Wallet } from "./store";
import { Count } from "./Count";

const HIDE = "wallet-hide", EASE = [0.22, 0.8, 0.24, 1] as const;
/** جسم المحفظة، وحافة الجيب نازلة في النص. g بتصغّر الشكل لجوه عشان الخياطة */
const shell = (H: number, g: number) => { const l = g, r = 400 - g, t = 50 + g, b = H - g, c = 34 - g * 0.8; return `M${l} ${t + c * 0.7}Q${l} ${t} ${l + c * 0.7} ${t}H${r - c * 0.7}Q${r} ${t} ${r} ${t + c * 0.7}V${b - c}Q${r} ${b} ${r - c} ${b}H${l + c}Q${l} ${b} ${l} ${b - c}Z`; };
const LIP = 88, DIP = 40;
const pocket = (H: number) => `M3 ${LIP}Q200 ${LIP + DIP} 397 ${LIP}V${H - 37}Q397 ${H - 3} 363 ${H - 3}H37Q3 ${H - 3} 3 ${H - 37}Z`;

type Props = { w: Wallet; name: string; className?: string; /** زراير جوه المحفظة: نسخ وإخفاء، ومعاهم الشحن لو اتبعت */ tools?: boolean; onCharge?: () => void };
export function WalletCard({ w, name, className = "", tools = false, onCharge }: Props) {
  const [off, setOff] = useState(() => { try { return tools && localStorage.getItem(HIDE) === "1"; } catch { return false; } }), [ok, setOk] = useState(false);
  const flip = () => setOff((v) => { try { localStorage.setItem(HIDE, v ? "0" : "1"); } catch { /* مش مهم */ } return !v; });
  const copy = async () => { try { await navigator.clipboard.writeText(w.number); setOk(true); setTimeout(() => setOk(false), 1800); } catch { window.prompt("انسخ رقم المحفظة", w.number); } };
  const id = useId().replace(/:/g, ""), H = tools ? 292 : 247, u = (n: string) => `url(#${id}${n})`;
  const round = "wc-b flex h-[max(44px,11.500cqw)] w-[max(44px,11.500cqw)] shrink-0 cursor-pointer items-center justify-center rounded-full text-[max(19px,4.800cqw)] transition-transform active:scale-95";
  const rise = (d: number, y: number) => ({ initial: { y: `${y}%` }, animate: { y: "0%" }, transition: { duration: 0.7, delay: d, ease: EASE } });
  const pill = "wc-b flex h-[max(44px,11.500cqw)] cursor-pointer items-center gap-[2.200cqw] rounded-full px-[max(18px,5.500cqw)] text-[max(16px,4.500cqw)] font-black transition-transform active:scale-[.97]";
  return (
    <div dir="rtl" className={`wc w-full ${className}`} style={{ containerType: "inline-size" }}>
      <div className="group relative w-full text-white" style={{ aspectRatio: `400 / ${H}` }}>
        {/* ضهر المحفظة */}
        <svg aria-hidden viewBox={`0 0 400 ${H}`} className="absolute inset-0 h-full w-full overflow-visible"><defs><linearGradient id={`${id}k`} x1="1" y1="0" x2="0" y2=".6"><stop stopColor="#7B4BE0" /><stop offset=".5" stopColor="#5A2AC4" /><stop offset="1" stopColor="#3A1696" /></linearGradient></defs><path d={shell(H, 0)} fill={u("k")} /><path d={shell(H, 6)} fill="none" stroke="#D9C8FF" strokeOpacity=".55" strokeWidth="1.500" strokeDasharray="4.500 3.500" /></svg>
        {/* البطاقات */}
        <motion.i aria-hidden {...rise(0.06, 42)} className="wc-back absolute inset-x-[12%] top-0 block h-[38cqw] rounded-[4cqw]" />
        <motion.div {...rise(0.14, 46)} className="absolute inset-x-[6.700%] top-[3.400cqw] h-[36cqw]">
          <div className="wc-card relative flex h-full items-start justify-between gap-3 overflow-hidden rounded-[5cqw] px-[4.800cqw] pt-[3.600cqw] transition-transform duration-300">
            <span className="relative min-w-0"><b className="block truncate text-[max(14.500px,4.300cqw)] font-black leading-[1.5]">{name}</b><bdi dir="ltr" aria-label={`رقم المحفظة ${w.number}`} className="block text-right text-[max(16px,4.700cqw)] font-black leading-[1.3] tracking-[.1em] tabular-nums">{pretty(w.number)}</bdi></span>
            <img src="/images/brand/alkemiaei-solo-white.svg" alt="" draggable={false} className="relative mt-[1cqw] block h-[8.500cqw] w-auto shrink-0" />
          </div>
        </motion.div>
        {/* الجيب: جلد عليه نور من ناحية الكلام، وخياطة على الحافة */}
        <svg aria-hidden viewBox={`0 0 400 ${H}`} className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <linearGradient id={`${id}p`} x1="1" y1=".35" x2="0" y2=".2"><stop stopColor="#5B2BC6" /><stop offset=".22" stopColor="#7A48E2" /><stop offset=".48" stopColor="#6530D2" /><stop offset=".8" stopColor="#401799" /><stop offset=".93" stopColor="#42209F" /><stop offset="1" stopColor="#2C0E74" /></linearGradient>
            <radialGradient id={`${id}g`} cx=".72" cy=".62" r=".5"><stop stopColor="#B08CFF" stopOpacity=".55" /><stop offset="1" stopColor="#B08CFF" stopOpacity="0" /></radialGradient>
            <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#1C0752" stopOpacity=".34" /><stop offset=".16" stopColor="#1C0752" stopOpacity="0" /><stop offset=".78" stopColor="#1C0752" stopOpacity="0" /><stop offset="1" stopColor="#1C0752" stopOpacity=".6" /></linearGradient>
            <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#1C0752" stopOpacity="0" /><stop offset="1" stopColor="#1C0752" stopOpacity=".42" /></linearGradient>
          </defs>
          <path d={`M27 ${LIP - 16}Q200 ${LIP + DIP - 16} 373 ${LIP - 16}V${LIP + 4}Q200 ${LIP + DIP + 4} 27 ${LIP + 4}Z`} fill={u("s")} />
          <path d={pocket(H)} fill={u("p")} /><path d={pocket(H)} fill={u("g")} /><path d={pocket(H)} fill={u("d")} />
          <path d={`M3 ${LIP}Q200 ${LIP + DIP} 397 ${LIP}`} fill="none" stroke="#C9B2FF" strokeOpacity=".5" strokeWidth="1.300" />
          <path d={`M10 ${LIP + 7}Q200 ${LIP + DIP + 7} 390 ${LIP + 7}V${H - 39}Q390 ${H - 10} 361 ${H - 10}H39Q10 ${H - 10} 10 ${H - 39}Z`} fill="none" stroke="#E4D8FF" strokeOpacity=".62" strokeWidth="1.600" strokeDasharray="4.500 3.500" />
        </svg>

        <div className="absolute inset-x-[8%] flex flex-col" style={{ top: `${(tools ? 126 : 124) / 4}cqw`, bottom: `${(tools ? 27 : 24) / 4}cqw` }}>
          <span className="text-[max(14.500px,4.200cqw)] font-extrabold leading-[1.35]">رصيدك</span>
          <p className={`whitespace-nowrap font-black leading-[1.15] ${tools ? "text-[max(36px,11.500cqw)]" : "text-[max(40px,13cqw)]"}`}>{off ? <span role="img" aria-label="الرصيد مخفي" className="inline-flex h-[1em] translate-y-[.16em] items-center gap-[.16em]">{[0, 1, 2, 3].map((i) => <i key={i} className="block h-[.27em] w-[.27em] rounded-full bg-current" />)}</span> : <Count v={w.balance} />}<small className="mr-2 text-[max(15px,4.500cqw)] font-black">جنيه</small></p>
          {tools && <div className="mt-auto flex items-center gap-2">
            {onCharge ? <button type="button" onClick={onCharge} className={pill}><PiPlusBold /> اشحن رصيد</button> : <button type="button" onClick={copy} className={pill}>{ok ? <><PiCheckBold /> اتنسخ</> : <><PiCopyBold /> انسخ الرقم</>}</button>}
            <span className="mr-auto flex gap-2">
              {onCharge && <button type="button" onClick={copy} aria-label={ok ? "اتنسخ" : "انسخ رقم المحفظة"} title="انسخ رقم المحفظة" className={round}>{ok ? <PiCheckBold /> : <PiCopyBold />}</button>}
              <button type="button" onClick={flip} aria-pressed={off} aria-label={off ? "اظهر الرصيد" : "اخفي الرصيد"} title={off ? "اظهر الرصيد" : "اخفي الرصيد"} className={round}>{off ? <PiEyeSlashBold /> : <PiEyeBold />}</button>
            </span>
          </div>}
        </div>
      </div>
      <style>{`
        .wc-back { background: linear-gradient(90deg, #6A45C4, #B294F6 45%, #C5AEFB 60%, #7C54D8); box-shadow: inset 0 1px 0 rgba(255,255,255,.35); }
        .wc-card { background: radial-gradient(60% 110% at 58% -10%, #D8C6FF 0%, rgba(216,198,255,0) 62%), linear-gradient(255deg, #8456E8 0%, #8E63EE 34%, #A884F5 58%, #8F66EA 100%); box-shadow: inset 0 1.200px 0 rgba(255,255,255,.6), inset 0 0 0 1px rgba(255,255,255,.16); }
        .wc-card::before { content: ""; position: absolute; inset: 0; background: linear-gradient(118deg, rgba(255,255,255,0) 38%, rgba(255,255,255,.3) 47%, rgba(255,255,255,0) 56%); }
        .wc-b { background: rgba(255,255,255,.15); box-shadow: inset 0 0 0 1.200px rgba(255,255,255,.26); color: #FFFFFF; } @media (hover: hover) { .wc-b:hover { background: rgba(255,255,255,.24); } .group:hover > div > .wc-card { transform: translateY(-1.800cqw); } }
        .wc button { -webkit-tap-highlight-color: transparent; } .wc button:focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; }
      `}</style>
    </div>
  );
}
