/**
 * "اختار مرحلتك": لوح واحد نصّين، بنفسجي للثانوي وأصفر للإعدادي، والخط اللي بينهم سايل بيتموّج.
 * حلقة البنزين قاعدة على الخط: التلات ذرات اللي على اليمين ثانوي واللي على الشمال إعدادي، والمستر هو النواة.
 * نفس اللوح على الفون والتابلت والكمبيوتر، وعلى الكمبيوتر اسم المرحلة بيبقى كبير على الجنبين.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { kashida } from "@/components/ui/KTitle";
import { supabase } from "@/lib/supabase";
import teacher from "@/assets/stage-secondary.webp";

const EASE = [0.22, 0.8, 0.24, 1] as const;
const W = 350, H = 318, D = 94, CX = 175, CY = 159;
/** s: 1 ثانوي (يمين)، 0 إعدادي (شمال) — بالترتيب حوالين الحلقة */
const ATOMS = [
  { x: 239.5, y: 47.300, w: "أولى", g: "الأول", s: 1 },
  { x: 303, y: CY, w: "تانية", g: "الثاني", s: 1 },
  { x: 239.5, y: 270.700, w: "تالتة", g: "الثالث", s: 1 },
  { x: 110.5, y: 270.700, w: "تالتة", g: "الثالث", s: 0 },
  { x: 47, y: CY, w: "تانية", g: "الثاني", s: 0 },
  { x: 110.5, y: 47.300, w: "أولى", g: "الأول", s: 0 },
];
/** الروابط: واحدة مفردة وواحدة مزدوجة زي البنزين بالظبط */
const BONDS = ATOMS.flatMap((a, i) => {
  const b = ATOMS[(i + 1) % 6];
  if (i % 2) return [{ x1: a.x, y1: a.y, x2: b.x, y2: b.y }];
  const l = Math.hypot(b.x - a.x, b.y - a.y), nx = (-(b.y - a.y) / l) * 6, ny = ((b.x - a.x) / l) * 6;
  return [1, -1].map((k) => ({ x1: a.x + nx * k, y1: a.y + ny * k, x2: b.x + nx * k, y2: b.y + ny * k }));
});
const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const full = (a: { g: string; s: number }) => `الصف ${a.g} ${a.s ? "الثانوي" : "الإعدادي"}`;
const many = (n: number) => (n === 0 ? "قريب" : n === 1 ? "كورس" : n === 2 ? "كورسين" : n <= 10 ? `${n} كورسات` : `${n} كورس`);
const SEAM = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 150' preserveAspectRatio='none'><path fill='#6323E6' d='M18 0H9C0 19 0 56 9 75S18 131 9 150H18Z'/></svg>")}")`;

/** كام كورس في كل صف */
function useGradeCounts() {
  const [n, setN] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    let on = true;
    supabase.from("courses").select("grade").eq("is_published", true).eq("is_hidden", false).then(({ data, error }: { data: { grade: string | null }[] | null; error: unknown }) => {
      if (!on || error) return;
      const m: Record<string, number> = {};
      (data || []).forEach((c) => { if (c.grade) m[c.grade] = (m[c.grade] || 0) + 1; });
      setN(m);
    });
    return () => { on = false; };
  }, []);
  return n;
}

export default function StagePicker() {
  const navigate = useNavigate();
  const counts = useGradeCounts();
  /** النص اللي الماوس عليه بيوسع سنة صغيرة، والتاني اسمه بيهدى */
  const [side, setSide] = useState<number | null>(null);
  return (
    <div className="px-4 lg:px-0">
      <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.3 }} onMouseLeave={() => setSide(null)}
        onMouseMove={(e) => { if (window.innerWidth < 1024) return; const r = e.currentTarget.getBoundingClientRect(); setSide(e.clientX > r.left + r.width / 2 ? 1 : 0); }}
        className="sp relative mx-auto w-full max-w-[700px] overflow-hidden rounded-[36px] bg-[#EACD2C] px-2.5 pb-6 pt-5 md:rounded-[48px] md:px-8 md:pb-10 md:pt-8 lg:flex lg:min-h-[min(600px,66vh)] lg:max-w-none lg:items-center lg:justify-center lg:py-8">
        {/* النص البنفسجي وحافته السايلة */}
        <span aria-hidden className="sp-half absolute inset-y-0 right-0 bg-[#6323E6]" style={{ width: side === null ? "50%" : side ? "51%" : "49%" }}>
          <i className="sp-seam absolute -left-[17px] -top-[150px] block w-[18px]" style={{ backgroundImage: SEAM }} />
        </span>

        {[{ s: 1, t: "ثانوي" }, { s: 0, t: "إعدادي" }].map(({ s, t }) => (
          <motion.b key={s} aria-hidden variants={{ off: { x: s ? 60 : -60, opacity: 0 }, on: { x: 0, opacity: 1 } }} transition={{ duration: 0.8, ease: EASE }}
            className={`pointer-events-none relative inline-block w-1/2 text-center text-[clamp(31px,9.4vw,60px)] font-black leading-[1.5] lg:absolute lg:top-1/2 lg:w-auto lg:text-[clamp(52px,5.3vw,80px)] lg:leading-[1.4] ${s ? "text-white lg:right-[4%]" : "text-[#17112B] lg:left-[4%]"}`}>
            <span className={`sp-word block ${side === null || side === s ? "" : "lg:opacity-60"}`}>{kashida(t, 2)}</span>
          </motion.b>
        ))}

        <div className="relative mx-auto mt-3 w-full max-w-[520px] lg:mx-0 lg:mt-0 lg:w-[min(580px,47%,calc(72vh-50px))] lg:max-w-none" style={{ aspectRatio: `${W}/${H}` }}>
          <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible">
            {BONDS.map((b, i) => (
              <motion.line key={i} {...b} stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" variants={{ off: { pathLength: 0, opacity: 0 }, on: { pathLength: 1, opacity: 1 } }} transition={{ duration: 0.6, delay: 0.3 + i * 0.05, ease: EASE }} />
            ))}
          </svg>

          {/* النواة: المستر، وراسه طالعة برا الدايرة */}
          <motion.span aria-hidden variants={{ off: { scale: 0.7, opacity: 0 }, on: { scale: 1, opacity: 1 } }} transition={{ duration: 0.7, ease: EASE }} className="absolute" style={{ left: pct(CX - 73, W), top: pct(CY - 96, H), width: pct(146, W), height: pct(176, H) }}>
            <span className="sp-core absolute inset-x-0 bottom-0 aspect-square rounded-full" />
            <span className="absolute inset-x-0 bottom-0 top-0 overflow-hidden rounded-b-[999px]">
              <img src={teacher} alt="" width={640} height={559} loading="lazy" draggable={false} className="absolute bottom-0 left-1/2 h-[98%] w-auto max-w-none -translate-x-[51%]" />
            </span>
          </motion.span>

          {ATOMS.map((a, i) => {
            const g = full(a), n = counts?.[g] ?? 0;
            return (
              <motion.div key={g} className="absolute" style={{ left: pct(a.x - D / 2, W), top: pct(a.y - D / 2, H), width: pct(D, W) }}
                variants={{ off: { x: (CX - a.x) * 0.6, y: (CY - a.y) * 0.6, scale: 0.3, opacity: 0 }, on: { x: 0, y: 0, scale: 1, opacity: 1 } }} transition={{ duration: 0.75, delay: 0.12 + i * 0.06, ease: EASE }}>
                <button type="button" aria-label={`${g}${counts ? `، ${n ? many(n) : "الكورسات هتنزل قريب"}` : ""}`} onClick={() => navigate(`/grade/${encodeURIComponent(g)}`)}
                  className={`sp-atom flex aspect-square w-full cursor-pointer flex-col items-center justify-center rounded-full ${a.s ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#6323E6] text-white"}`}>
                  <b className="text-[clamp(21px,6.2vw,34px)] font-black leading-[1.4] lg:text-[clamp(26px,2.5vw,36px)]">{a.w}</b>
                  <span className="text-[clamp(12.5px,3.4vw,17px)] font-extrabold leading-[1.4] lg:text-[clamp(14px,1.2vw,17px)]">{counts ? many(n) : "\u00A0"}</span>
                </button>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
      <style>{`
        .sp-half { transition: width .8s cubic-bezier(.22,.8,.24,1); } .sp-word { transition: opacity .4s; } @media (min-width: 1024px) { .sp-word { translate: 0 -50%; } }
        .sp-seam { height: calc(100% + 150px); background-size: 18px 150px; } @media (prefers-reduced-motion: no-preference) { .sp-seam { animation: sp-seam 7s linear infinite; } } @keyframes sp-seam { to { transform: translateY(150px); } }
        .sp-core { background: #FFFFFF; }
        .sp .sp-atom { transition: transform .45s cubic-bezier(.34,1.56,.64,1); -webkit-tap-highlight-color: transparent; } .sp .sp-atom:active { transform: scale(.92); } .sp .sp-atom:focus-visible { outline: 3px solid #FFFFFF; outline-offset: 3px; }
        @media (hover: hover) { .sp .sp-atom:hover { transform: scale(1.14); } }
      `}</style>
    </div>
  );
}
