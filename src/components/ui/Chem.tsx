/** خلفية رسومات الكيميا بتاعت المنصة: بنزين وذرة ودورق وجزيء وأنبوبة. بتملى الكارت اللي هي فيه */
import { useId } from "react";
import { BarPattern } from "@/components/layout/BarArt";

export const Chem = ({ color = "#FFFFFF", o = 0.2, k = 1, className = "inset-0" }: { color?: string; o?: number; k?: number; className?: string }) => {
  const id = useId();
  return <span aria-hidden className={`pointer-events-none absolute overflow-hidden ${className}`}><svg className="block h-full w-full"><defs><BarPattern id={id} color={color} o={o} k={k} /></defs><rect width="100%" height="100%" fill={`url(#${id})`} /></svg></span>;
};
