/** رصيد المحفظة في النافبار */
import { useEffect, useRef } from "react";
import { animate } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { PiWalletFill } from "react-icons/pi";
import { money, useWallet } from "./store";

/** الرقم بيعد لحد الرصيد الجديد لما يتشحن أو يتصرف */
export function Count({ v, className = "" }: { v: number; className?: string }) {
  const el = useRef<HTMLElement>(null), old = useRef(v);
  useEffect(() => {
    if (old.current === v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { old.current = v; if (el.current) el.current.textContent = money(v); return; }
    const c = animate(old.current, v, { duration: 0.9, ease: [0.22, 0.8, 0.24, 1], onUpdate: (x) => { if (el.current) el.current.textContent = money(Math.round(x)); }, onComplete: () => { if (el.current) el.current.textContent = money(v); } });
    old.current = v;
    return () => c.stop();
  }, [v]);
  return <bdi ref={el} className={`tabular-nums ${className}`}>{money(v)}</bdi>;
}
export function WalletPill() {
  const w = useWallet(), navigate = useNavigate();
  if (!w) return null;
  return (
    <button type="button" onClick={() => navigate("/dashboard/wallet")} aria-label={`المحفظة، رصيدك ${money(w.balance)} جنيه`} className="wp flex h-9 cursor-pointer items-center gap-1 rounded-full py-1 pl-2.5 pr-1 text-[15px] font-black transition-transform duration-300 hover:scale-[1.04] active:scale-95 md:h-10 md:gap-2 md:pl-4 md:text-[16px]">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#6323E6] text-white md:h-8 md:w-8"><PiWalletFill size={18} /></span>
      <Count v={w.balance} /><span className="-mr-0.5 text-[14px] max-[430px]:hidden">جنيه</span>
      <style>{`.wp { background: #F2F2F3; color: #14101F; } html.dark .wp { background: #26262B; color: #F5F5F7; }`}</style>
    </button>
  );
}
