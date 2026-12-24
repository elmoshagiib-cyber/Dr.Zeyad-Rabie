/**
 * "اختار مرحلتك": حلقة بنزين. الست صفوف هما الست ذرات: الثانوي التلاتة اللي فوق، والإعدادي التلاتة اللي تحت،
 * والمستر هو النواة. دوسة على أي ذرة بتفتح كورسات الصف.
 */
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { kashida } from "@/components/ui/KTitle";
import teacher from "@/assets/stage-secondary.webp";

const EASE = [0.22, 0.8, 0.24, 1] as const;
const W = 350, H = 392, D = 96;
/** بالترتيب مع عقارب الساعة، من فوق على اليمين */
const ATOMS = [
  { x: 302, y: 122, w: "أولى", g: "الأول", s: 1 },
  { x: 302, y: 270, w: "أولى", g: "الأول", s: 0 },
  { x: 175, y: 344, w: "تانية", g: "الثاني", s: 0 },
  { x: 48, y: 270, w: "تالتة", g: "الثالث", s: 0 },
  { x: 48, y: 122, w: "تالتة", g: "الثالث", s: 1 },
  { x: 175, y: 48, w: "تانية", g: "الثاني", s: 1 },
];
/** الروابط: واحدة مفردة وواحدة مزدوجة زي البنزين بالظبط */
const BONDS = ATOMS.flatMap((a, i) => {
  const b = ATOMS[(i + 1) % 6];
  if (i % 2) return [{ x1: a.x, y1: a.y, x2: b.x, y2: b.y }];
  const l = Math.hypot(b.x - a.x, b.y - a.y), nx = (-(b.y - a.y) / l) * 6, ny = ((b.x - a.x) / l) * 6;
  return [1, -1].map((k) => ({ x1: a.x + nx * k, y1: a.y + ny * k, x2: b.x + nx * k, y2: b.y + ny * k }));
});
const pct = (n: number, of: number) => `${(n / of) * 100}%`;

export default function StagePicker({ wide = false, onPoint }: { wide?: boolean; /** اسم الصف اللي الماوس عليه */ onPoint?: (grade: string | null) => void }) {
  const navigate = useNavigate();
  return (
    <div className={wide ? "" : "px-5"}>
      <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.35 }} className={`sp-ring relative mx-auto w-full ${wide ? "max-w-[min(580px,74vh)]" : "max-w-[390px]"}`} style={{ aspectRatio: `${W}/${H}` }}>
        <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible">
          {BONDS.map((b, i) => (
            <motion.line key={i} {...b} className="sp-bond" variants={{ off: { pathLength: 0, opacity: 0 }, on: { pathLength: 1, opacity: 1 } }} transition={{ duration: 0.6, delay: 0.25 + i * 0.05, ease: EASE }} />
          ))}
          {/* إلكترونين بيلفوا حوالين المستر بهدوء */}
          <circle cx="175" cy="201" r="86" className="sp-orbit" />
          <g className="sp-spin"><circle cx="261" cy="201" r="5" className="sp-e" /><circle cx="89" cy="201" r="5" className="sp-e" /></g>
        </svg>

        {/* النواة: المستر، وراسه طالعة برا الدايرة */}
        <motion.span aria-hidden variants={{ off: { scale: 0.8, opacity: 0 }, on: { scale: 1, opacity: 1 } }} transition={{ duration: 0.6, ease: EASE }} className="absolute" style={{ left: pct(98, W), top: pct(108, H), width: pct(154, W), height: pct(170, H) }}>
          <span className="sp-core absolute inset-x-0 bottom-0 aspect-square rounded-full" />
          <span className="absolute inset-x-0 bottom-0 top-0 overflow-hidden rounded-b-[999px]">
            <img src={teacher} alt="" width={640} height={559} loading="lazy" draggable={false} className="absolute bottom-0 left-1/2 h-[97%] w-auto max-w-none -translate-x-[51%]" />
          </span>
        </motion.span>

        {ATOMS.map((a, i) => {
          const full = `الصف ${a.g} ${a.s ? "الثانوي" : "الإعدادي"}`;
          return (
            <motion.div key={i} className="absolute" style={{ left: pct(a.x - D / 2, W), top: pct(a.y - D / 2, H), width: pct(D, W) }}
              variants={{ off: { x: (175 - a.x) * 0.55, y: (196 - a.y) * 0.55, scale: 0.4, opacity: 0 }, on: { x: 0, y: 0, scale: 1, opacity: 1 } }} transition={{ duration: 0.7, delay: 0.08 + i * 0.06, ease: EASE }}>
              <button type="button" aria-label={full} onClick={() => navigate(`/grade/${encodeURIComponent(full)}`)} onMouseEnter={() => onPoint?.(full)} onFocus={() => onPoint?.(full)} onMouseLeave={() => onPoint?.(null)} onBlur={() => onPoint?.(null)} className={`sp-atom ${wide ? "sp-atom--w" : ""} flex aspect-square w-full flex-col items-center justify-center rounded-full active:scale-[.93] ${a.s ? "sp-atom--s" : "sp-atom--p"}`}>
                <b className={`${wide ? "text-[clamp(26px,2.6vw,37px)]" : "text-[clamp(20px,6vw,25px)]"} font-black leading-[1.35]`}>{a.w}</b>
                <span className={`${wide ? "text-[clamp(15px,1.35vw,19px)]" : "text-[13.5px]"} font-extrabold leading-[1.4]`}>{kashida(a.s ? "ثانوي" : "إعدادي", 1)}</span>
              </button>
            </motion.div>
          );
        })}
      </motion.div>
      <style>{`
        .sp-bond { stroke: #D6D6DA; stroke-width: 4.5; stroke-linecap: round; } html.dark .sp-bond { stroke: #3A3A40; }
        .sp-e { fill: #6323E6; } html.dark .sp-e { fill: #EACD2C; }
        .sp-core { background: #F2F2F3; } html.dark .sp-core { background: #1B1B1F; }
        .sp-atom--s { background: #6323E6; color: #FFFFFF; } .sp-atom--p { background: #EACD2C; color: #17112B; }
        .sp-ring .sp-atom { box-shadow: 0 0 0 6px #FFFFFF; } html.dark .sp-ring .sp-atom { box-shadow: 0 0 0 6px #000000; }
        .sp-atom--w { cursor: pointer; transition: transform .45s cubic-bezier(.34,1.56,.64,1); } .sp-atom--w:hover, .sp-atom--w:focus-visible { transform: scale(1.13); outline: none; }
        .sp-orbit { fill: none; stroke: #E4E4E7; stroke-width: 1.5; } html.dark .sp-orbit { stroke: #2C2C31; }
        .sp-spin { transform-origin: 175px 201px; animation: sp-spin 11s linear infinite; } @keyframes sp-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .sp-spin { animation: none; } }
      `}</style>
    </div>
  );
}
