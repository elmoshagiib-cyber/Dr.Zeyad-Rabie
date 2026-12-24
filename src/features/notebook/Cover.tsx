/** غلاف النوتة: وش برسمة كيميا واسم الطالب، وضهر سادة بيبان وهو بيتقلب لفوق */
import type { ReactNode } from "react";
import { kashida } from "@/components/ui/KTitle";

import { COVERS } from "./covers";

const hex = (x: number, y: number, r: number) => Array.from({ length: 6 }, (_, i) => { const a = ((-90 + i * 60) * Math.PI) / 180; return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
/** جزيء كبير ماشي على الغلاف كله */
const Molecule = ({ c, a }: { c: string; a: string }) => (
  <svg aria-hidden viewBox="0 0 400 560" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" fill="none" stroke={c} strokeWidth="13" strokeLinejoin="round" strokeLinecap="round">
    <polygon points={hex(92, 128, 84)} /><polygon points={hex(92, 128, 56)} strokeDasharray="60 28" />
    <polygon points={hex(237.500, 128, 84)} /><polygon points={hex(310, 254, 84)} /><polygon points={hex(310, 254, 56)} strokeDasharray="60 28" />
    <path d="M237.500 212V296L165 338V422L92 464" /><path d="M165 338L92 296" /><path d="M165 422L237.500 464V560" /><path d="M382.700 296L440 330" />
    <g fill={a} stroke="none"><circle cx="164.700" cy="86" r="17" /><circle cx="310" cy="170" r="17" /></g>
  </svg>
);
/** picks: «ارفع الغلاف» والألوان. الكلام مكتوب على الغلاف نفسه من غير بوكس */
export function CoverFront({ i, name, grade, picks }: { i: number; name: string; grade: string; picks: ReactNode }) {
  const c = COVERS[i] || COVERS[0];
  const words = (
    <div className="min-w-0 md:text-right">
      <b className="block whitespace-nowrap text-[clamp(36px,10.6vw,48px)] font-black leading-[1.4] md:text-[clamp(27px,5vh,44px)]" style={{ color: c.img ? "#6323E6" : c.ink }}>نوتة {kashida("الكيميا", 2)}</b>
      <span className="block truncate text-[17px] font-extrabold leading-[1.7] md:text-[clamp(14px,2vh,17px)]">{name}{grade ? `، ${grade}` : ""}</span>
    </div>
  );
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden" style={{ background: c.bg, color: c.ink }}>
      {c.img ? (
        // الموبايل: الصورة كاملة وأطرافها بتدوب. الأكبر: الغلاف بنفس نسبة الصورة فبتملاه من غير قص
        <div className="flex min-h-0 flex-1 items-end justify-center pt-[34px] md:absolute md:inset-0 md:pt-0"><img src={c.img} alt="" draggable={false} fetchPriority="high" className="nb-photo block h-auto max-h-full w-auto max-w-full md:h-full md:max-h-none md:w-full md:object-cover md:object-bottom" /></div>
      ) : <><Molecule c={c.line} a={c.label} /><div className="flex-1" /></>}
      <div className="relative z-[1] flex shrink-0 flex-col items-center gap-5 px-6 pb-[max(26px,env(safe-area-inset-bottom))] text-center max-md:-mt-9 md:mt-auto md:flex-row md:items-end md:justify-between md:gap-4 md:px-[5%] md:pb-[2.2%]">{words}{picks}</div>
      <style>{`@media (max-width: 767px) { .nb-photo { -webkit-mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 7%, #000 90%, transparent); -webkit-mask-composite: source-in; mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 7%, #000 90%, transparent); mask-composite: intersect; } }`}</style>
    </div>
  );
}
