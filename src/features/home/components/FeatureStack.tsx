/**
 * "ليه تختار مستر زياد" على كل الشاشات: كروت بحروف مايلة راكبة في بعض، كل كارت صورة بتدوب في لونه.
 * الموبايل والتابلت عمود واحد، والكمبيوتر عمودين والخط المايل مكمّل بينهم.
 */
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useSlab } from "@/components/ui/Slab";

type Feature = { title: string; description: string };
const TONE = ["d", "l", "y"];
const EASE = [0.22, 0.8, 0.24, 1] as const;

function useCols() {
  const q = "(min-width: 1024px)", [two, setTwo] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q), f = () => setTwo(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return two ? 2 : 1;
}

function Card({ f, i, n, cols }: { f: Feature; i: number; n: number; cols: number }) {
  const still = useReducedMotion(), row = Math.floor(i / cols), rows = Math.ceil(n / cols), left = i % 2 === 0;
  /** ميل الخط اللي فوق الصف وتحته: مرة يمين ومرة شمال، وأول وآخر حرف مستقيمين */
  const up = (row + (i % cols)) % 2 === 0, first = row === 0, last = row === rows - 1;
  const ref = useSlab<HTMLDivElement>(first ? 0 : up ? 0 : 1, first ? 0 : up ? 1 : 0, last ? 0 : up ? 0 : 1, last ? 0 : up ? 1 : 0);
  return (
    <motion.li initial={still ? false : { opacity: 0, y: 44 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.75, delay: cols === 2 ? (i % 2) * 0.1 : 0, ease: EASE }} className={first ? "" : "wy-lap"}>
      <div ref={ref} className={`wy-card wy-t${TONE[i % 3]} ${left ? "wy-l" : "wy-r"} ${first ? "wy-first" : ""} ${last ? "wy-last" : ""} relative flex h-full items-center overflow-hidden`}>
        <img src={`/images/why/${i + 1}.webp?v=3`} alt="" width={960} height={860} loading="lazy" decoding="async" draggable={false} className="wy-img" />
        <div className="wy-say relative z-10">
          <h3 className="wy-t font-black">{f.title.split("*").map((x, k) => (k % 2 ? <b key={k} className="wy-hot block font-black">{x}</b> : x))}</h3>
          <p className="wy-d font-bold [text-wrap:pretty]">{f.description}</p>
        </div>
      </div>
    </motion.li>
  );
}

export default function FeatureStack({ features, web = false }: { features: Feature[]; web?: boolean }) {
  const cols = useCols(), list = features.slice(0, 6);
  return (
    <>
      <ul className={`wy grid grid-cols-1 lg:grid-cols-2 ${web ? "" : "px-4"}`}>{list.map((f, i) => <Card key={f.title} f={f} i={i} n={list.length} cols={cols} />)}</ul>
      <style>{`
        .wy { --c: 18px; --r: 30px; --g: 9px; column-gap: var(--g); row-gap: var(--g); } .wy-lap { margin-top: calc(var(--c) * -1); }
        .wy-card { min-height: 204px; padding: calc(var(--c) + 12px) 20px; border-radius: var(--r); } .wy-first { padding-top: 22px; min-height: 194px; } .wy-last { padding-bottom: 22px; min-height: 194px; }
        .wy-say { width: 55%; } .wy-r .wy-say { margin-right: auto; } .wy-t { font-size: clamp(27px, 8vw, 34px); line-height: 1.32; } .wy-d { margin-top: 7px; font-size: clamp(14.5px, 4vw, 16px); line-height: 1.7; }
        .wy-img { position: absolute; top: 0; height: 100%; width: 55%; max-width: none; object-fit: cover; transition: transform 1s cubic-bezier(.22,.8,.24,1); }
        .wy-l .wy-img { left: 0; object-position: 0 50%; transform-origin: 0 50%; -webkit-mask-image: linear-gradient(to right, #000 58%, transparent 98%); mask-image: linear-gradient(to right, #000 58%, transparent 98%); }
        .wy-r .wy-img { right: 0; object-position: 100% 50%; transform-origin: 100% 50%; -webkit-mask-image: linear-gradient(to left, #000 58%, transparent 98%); mask-image: linear-gradient(to left, #000 58%, transparent 98%); }
        @media (hover: hover) { .wy-card:hover .wy-img { transform: scale(1.05); } }
        .wy-td { background: #2F00A2; color: #FFFFFF; } .wy-td .wy-hot { color: #EACD2C; } .wy-tl { background: #F2F0F8; color: #17112B; } .wy-tl .wy-hot { color: #6323E6; } .wy-ty { background: #EACD2C; color: #17112B; } .wy-ty .wy-hot { color: #5A17DE; }
        @media (max-width: 379px) { .wy-img { width: 50%; } }
        @media (min-width: 640px) { .wy { --c: 34px; --r: 48px; --g: 12px; } .wy-card { min-height: 290px; padding: calc(var(--c) + 14px) 48px; } .wy-first, .wy-last { min-height: 268px; } .wy-say { width: 45%; } .wy-t { font-size: 52px; line-height: 1.3; } .wy-d { font-size: 19px; line-height: 1.8; margin-top: 8px; } .wy-img { width: 56%; } }
        @media (min-width: 1024px) { .wy { --c: 32px; --r: 46px; } .wy-card { min-height: 300px; padding-inline: 34px; } .wy-first, .wy-last { min-height: 282px; } .wy-say { width: 47%; } .wy-t { font-size: clamp(38px, 3.400vw, 50px); } .wy-d { font-size: clamp(16.500px, 1.300vw, 19px); } .wy-img { width: 62%; } }
      `}</style>
    </>
  );
}
