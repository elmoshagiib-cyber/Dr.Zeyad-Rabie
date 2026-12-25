/** الفولدر الزجاج: ضهر عليه رسومات الكيميا، ورق على قد الملفات اللي جواه، ووش مضبّب باين منه الورق */
import { useId, type CSSProperties } from "react";
import { PiCaretLeftBold, PiLockSimpleFill } from "react-icons/pi";
import { Chem } from "@/components/ui/Chem";
import { count, type Tone } from "./store";

const FRONT = "M22 118H126C146 118 150 111 160 101C169 92 177 86 194 86H298A20 20 0 0 1 318 108L307 239A23 23 0 0 1 284 260H36A23 23 0 0 1 13 239L2 140A20 20 0 0 1 22 118Z";
/** الورقة: ترويسة وسطور */
const Paper = ({ c }: { c: string }) => (
  <svg aria-hidden viewBox="0 0 170 200" className="block h-full w-full"><rect x=".75" y=".75" width="168.500" height="198.500" rx="15" className="fd-pp" /><g fill="none" strokeLinecap="round"><path d="M136 24H72" stroke={c} strokeWidth="10" /><path d="M148 48H100M88 48H22M148 66H22M148 84H54M148 102H22M148 120H22M148 138H80" className="fd-ln" strokeWidth="6" /></g></svg>
);
const SPOT: CSSProperties[] = [
  { right: "9%", top: "5%", width: "53%", ["--r" as string]: "9deg", ["--y" as string]: "-7%" },
  { left: "9%", top: "12%", width: "49%", ["--r" as string]: "-11deg", ["--y" as string]: "-5%" },
  { left: "27%", top: "3%", width: "50%", ["--r" as string]: "-2deg", ["--y" as string]: "-10%" },
];

/** papers: عدد الورق اللي بيبان. open: مفتوح على طول. من غير اسم = رسمة بس */
export function Folder({ name, tone, files, fresh = false, lock = false, open = false }: { name: string; tone: Tone; files: number; fresh?: boolean; lock?: boolean; open?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className={`fd fd-${tone} @container relative block w-full text-right ${open ? "fd-open" : ""}`}>
      <span className="relative block aspect-[320/262]" style={{ perspective: 900 }}>
        <span className="fd-back absolute inset-x-[3.750%] bottom-[1.500%] top-[7%] block overflow-hidden rounded-[8cqw]"><Chem color={tone === "yellow" || tone === "white" ? "#17112B" : "#FFFFFF"} o={0.2} k={0.95} /></span>
        {SPOT.slice(0, Math.min(3, files)).map((s, i) => <span key={i} className="fd-p absolute block aspect-[170/200]" style={{ ...s, transitionDelay: `${i * 35}ms` }}><Paper c={i === 1 ? "#EACD2C" : "#6323E6"} /></span>)}
        <span className="fd-front absolute inset-0 block" style={{ clipPath: `url(#${id})`, WebkitClipPath: `url(#${id})` }}>
          <svg aria-hidden viewBox="0 0 320 262" className="absolute inset-0 h-full w-full"><defs><clipPath id={id} clipPathUnits="objectBoundingBox"><path d={FRONT} transform="scale(.003125 .0038168)" /></clipPath></defs><path d={FRONT} fill="none" className="fd-edge" strokeWidth="3" /></svg>
          {name && <span className="absolute inset-x-[7.500%] bottom-[7%] flex items-end justify-between gap-2">
            <span className="min-w-0"><b className="line-clamp-2 block text-[clamp(17px,7.800cqw,29px)] font-black leading-[1.35]">{name}</b><span className="block text-[clamp(14.500px,5cqw,18px)] font-extrabold leading-[1.55]">{count(files)}</span></span>
            <span aria-hidden className="fd-go mb-[1%] flex h-[clamp(32px,14cqw,48px)] w-[clamp(32px,14cqw,48px)] shrink-0 items-center justify-center rounded-[34%]">{lock ? <PiLockSimpleFill className="h-1/2 w-1/2" /> : <PiCaretLeftBold className="h-[42%] w-[42%]" />}</span>
          </span>}
        </span>
        {fresh && <span className="absolute left-[2%] top-[1%] rounded-full bg-[#EACD2C] px-3 text-[14px] font-black leading-[1.950] text-[#17112B] ring-[3px] ring-white dark:ring-black">جديد</span>}
      </span>
    </span>
  );
}
export const FolderStyle = () => <style>{`
  .fd-purple { --b: #4814B0; --g: rgba(99,35,230,.7); --k: #FFFFFF; --x: rgba(99,35,230,1); } .fd-yellow { --b: #CFB114; --g: rgba(234,205,44,.68); --k: #17112B; --x: rgba(234,205,44,1); } .fd-ink { --b: #17112B; --g: rgba(42,35,66,.72); --k: #FFFFFF; --x: #2A2342; } .fd-white { --b: #C6C6CE; --g: rgba(244,244,247,.66); --k: #17112B; --x: #F0F0F3; }
  html.dark .fd-purple { --b: #35108A; } html.dark .fd-ink { --b: #211B36; --g: rgba(68,59,100,.62); --x: #3B3353; }
  .fd { color: var(--k); -webkit-tap-highlight-color: transparent; } .fd-back { background: var(--b); } .fd-front { background: var(--x); transform-origin: 50% 100%; transition: transform .5s cubic-bezier(.22,.8,.24,1); } @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { .fd-front { background: var(--g); -webkit-backdrop-filter: blur(9px); backdrop-filter: blur(9px); } }
  .fd-edge { stroke: rgba(255,255,255,.5); } .fd-yellow .fd-edge, .fd-white .fd-edge { stroke: rgba(255,255,255,.85); } .fd-pp { fill: #FFFFFF; stroke: #D6D6DD; stroke-width: 1.5; } .fd-ln { stroke: #D3D3DB; }
  .fd-go { background: rgba(255,255,255,.2); } .fd-yellow .fd-go, .fd-white .fd-go { background: #17112B; color: #FFFFFF; }
  .fd-p { transform: rotate(var(--r)); transition: transform .5s cubic-bezier(.34,1.4,.64,1); } .fd-open .fd-p { transform: translateY(var(--y)) rotate(var(--r)); } @media (min-width: 768px) { .fd-open .fd-front { transform: rotateX(-13deg); } }
  @media (hover: hover) { :is(button, a):hover > .fd .fd-p { transform: translateY(var(--y)) rotate(var(--r)); } :is(button, a):hover > .fd .fd-front { transform: rotateX(-13deg); } } :is(button, a):active > .fd .fd-front { transform: rotateX(-18deg); } @media (prefers-reduced-motion: reduce) { .fd-p, .fd-front { transition: none; } }
`}</style>;
