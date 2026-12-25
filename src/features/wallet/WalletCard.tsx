/** بطاقة المحفظة: نفس الشكل في النافبار وصفحة الدفع وصفحة المحفظة */
import { Chem } from "@/components/ui/Chem";
import { pretty, type Wallet } from "./store";
import { Count } from "./Count";

/** الشريحة: حلقة بنزين بدل شريحة البنك */
const Chip = () => <svg aria-hidden viewBox="0 0 56 44" className="h-[clamp(30px,8.500vw,40px)] w-auto shrink-0"><rect width="56" height="44" rx="10" fill="#EACD2C" /><g fill="none" stroke="#17112B" strokeWidth="1.700" strokeLinejoin="round"><path d="M28 8L40 15V29L28 36L16 29V15Z" /><circle cx="28" cy="22" r="6" /><path d="M40 15H56M40 29H56M16 15H0M16 29H0M28 8V0M28 36V44" /></g></svg>;

export function WalletCard({ w, name, className = "" }: { w: Wallet; name: string; className?: string }) {
  return (
    <div dir="rtl" className={`wc relative flex aspect-[1.62] w-full flex-col justify-between overflow-hidden rounded-[26px] p-[clamp(16px,4.800vw,24px)] text-white ${className}`}>
      {/* لونين سادة على شكل حلقة بنزين كبيرة، وفوقهم رسومات الكيميا */}
      <svg aria-hidden viewBox="0 0 324 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full"><path d="M0 0H128L190 104L134 200H0Z" className="wc-2" /></svg>
      <Chem o={0.26} k={1.15} />
      <div className="relative flex items-center justify-between"><b className="text-[clamp(17px,4.700vw,21px)] font-black leading-[1.4]">المحفظة</b><img src="/images/brand/alkemiaei-solo-white.svg" alt="" draggable={false} className="h-[clamp(26px,7vw,34px)] w-auto" /></div>
      <div className="relative flex items-center justify-between gap-3"><p className="whitespace-nowrap text-[clamp(38px,11vw,56px)] font-black leading-[1.1]"><Count v={w.balance} /><small className="mr-2 text-[clamp(15px,4vw,19px)] font-black">جنيه</small></p><Chip /></div>
      <div className="relative flex items-end justify-between gap-3"><span className="min-w-0 truncate text-[clamp(14.500px,3.800vw,17px)] font-extrabold leading-[1.5]">{name}</span><bdi dir="ltr" aria-label={`رقم المحفظة ${w.number}`} className="shrink-0 text-[clamp(20px,5.600vw,26px)] font-black leading-[1.25] tracking-[.07em] tabular-nums">{pretty(w.number)}</bdi></div>
      <style>{`.wc { background: #6323E6; } html.dark .wc { background: #5219C8; } .wc-2 { fill: #4814B0; } html.dark .wc-2 { fill: #35108A; }`}</style>
    </div>
  );
}
