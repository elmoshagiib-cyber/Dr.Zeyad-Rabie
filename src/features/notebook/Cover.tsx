/** غلاف النوتة: وش برسمة كيميا واسم الطالب، وضهر سادة بيبان وهو بيتقلب لفوق */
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
export function CoverFront({ i, name, grade }: { i: number; name: string; grade: string }) {
  const c = COVERS[i] || COVERS[0];
  if (c.img) return (
    <div className="absolute inset-0 flex flex-col overflow-hidden px-0 pb-[152px] pt-[34px]" style={{ background: c.bg, color: c.ink }}>
      {/* الصورة كاملة من غير قص، وأطرافها بتدوب في لون الغلاف */}
      <div className="flex min-h-0 flex-1 items-end justify-center"><img src={c.img} alt="" draggable={false} fetchPriority="high" className="nb-photo block h-auto max-h-full w-auto max-w-full" /></div>
      <div className="relative z-[1] mx-auto -mt-[46px] w-[86%] max-w-[520px] rounded-[26px] px-6 py-4" style={{ background: c.label, color: c.on }}>
        <b className="block text-[clamp(28px,8.4vw,40px)] font-black leading-[1.45]">نوتة {kashida("الكيميا", 2)}</b>
        <span className="flex flex-wrap items-baseline gap-x-3 text-[16.5px] font-extrabold leading-[1.75]"><span className="max-w-full truncate">{name}</span>{grade && <span className="text-[14.5px] font-bold">{grade}</span>}</span>
      </div>
      <style>{`.nb-photo { -webkit-mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 7%, #000 90%, transparent); -webkit-mask-composite: source-in; mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 7%, #000 90%, transparent); mask-composite: intersect; }`}</style>
    </div>
  );
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: c.bg, color: c.ink }}>
      <Molecule c={c.line} a={c.label} />
      <div className="absolute inset-x-0 bottom-[24%] px-[9%]">
        <div className="nb-label rounded-[26px] px-6 py-5" style={{ background: c.label, color: c.on }}>
          <b className="block text-[clamp(30px,9vw,46px)] font-black leading-[1.45]">نوتة {kashida("الكيميا", 2)}</b>
          <span className="mt-1 block truncate text-[17px] font-extrabold leading-[1.7]">{name}</span>
          {grade && <span className="block truncate text-[14.5px] font-bold leading-[1.7]">{grade}</span>}
        </div>
      </div>
    </div>
  );
}
