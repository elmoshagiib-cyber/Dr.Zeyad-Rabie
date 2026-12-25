import { useEffect, useRef } from "react";
import { animate } from "framer-motion";
import { money } from "./store";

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
