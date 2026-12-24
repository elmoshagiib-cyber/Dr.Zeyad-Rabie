/**
 * "اختار مرحلتك": ستة صفوف بأرقام كبيرة وألوان الهوية، من غير صور.
 * على الكمبيوتر والتابلت: أعمدة واقفة جنب بعض، واللي عليه الماوس بيوسع ويفتح باسم الصف ورسمته.
 * على الفون: شرايح راكبة فوق بعض زي الملفات، وكل واحدة بدوسة واحدة.
 */
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiArrowLeftBold } from "react-icons/pi";
import { Atom, Beaker, Benzene, Flask, Molecule, TestTube } from "@/components/ui/ChemDoodles";
import { kashida } from "@/components/ui/KTitle";
import { useIsPhone } from "@/features/auth/components/AuthKit";
import { supabase } from "@/lib/supabase";

const EASE = [0.22, 0.8, 0.24, 1] as const;
const GRADES: { n: number; w: string; stage: string; bg: string; art: ReactNode }[] = [
  { n: 1, w: "الأول", stage: "الثانوي", bg: "#6323E6", art: <Flask /> },
  { n: 2, w: "الثاني", stage: "الثانوي", bg: "#5219C8", art: <Atom /> },
  { n: 3, w: "الثالث", stage: "الثانوي", bg: "#4814B0", art: <Benzene /> },
  { n: 1, w: "الأول", stage: "الإعدادي", bg: "#EACD2C", art: <Beaker /> },
  { n: 2, w: "الثاني", stage: "الإعدادي", bg: "#DDBF1F", art: <Molecule /> },
  { n: 3, w: "الثالث", stage: "الإعدادي", bg: "#CFB114", art: <TestTube /> },
];
const full = (g: { w: string; stage: string }) => `الصف ${g.w} ${g.stage}`;
const many = (n: number) => (n === 0 ? "الكورسات هتنزل قريب" : n === 1 ? "كورس واحد" : n === 2 ? "كورسين" : n <= 10 ? `${n} كورسات` : `${n} كورس`);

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
  const phone = useIsPhone();
  const counts = useGradeCounts();
  /** العمود المفتوح: تالتة ثانوي لحد ما الماوس يختار غيره */
  const [open, setOpen] = useState(2);
  const go = (g: string) => navigate(`/grade/${encodeURIComponent(g)}`);
  const label = (g: string) => `${g}${counts ? `، ${many(counts[g] ?? 0)}` : ""}`;

  return (
    <>
      {phone ? (
        <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.15 }} className="px-4">
          {GRADES.map((g, i) => {
            const name = full(g);
            return (
              <motion.button key={name} type="button" aria-label={label(name)} onClick={() => go(name)} variants={{ off: { y: 46, opacity: 0 }, on: { y: 0, opacity: 1 } }} transition={{ duration: 0.55, delay: i * 0.06, ease: EASE }}
                className={`sg relative flex w-full items-center overflow-hidden rounded-t-[30px] pl-5 pr-6 text-right ${i ? "-mt-[30px]" : ""} ${i === 5 ? "h-[92px] rounded-b-[30px]" : "h-[122px] pb-[30px]"} ${i < 3 ? "text-white" : "text-[#17112B]"}`} style={{ background: g.bg }}>
                <span aria-hidden className="w-[52px] shrink-0 text-[62px] font-black leading-[1] tabular-nums">{g.n}</span>
                <span className="mr-2 min-w-0 flex-1">
                  <b className="block text-[21px] font-black leading-[1.45]">{g.w} {kashida(g.stage, 1)}</b>
                  <span className="block text-[14.5px] font-bold leading-[1.5]">{counts ? many(counts[name] ?? 0) : "\u00A0"}</span>
                </span>
                <span aria-hidden className={`flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full ${i < 3 ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#17112B] text-white"}`}><PiArrowLeftBold size={19} /></span>
              </motion.button>
            );
          })}
        </motion.div>
      ) : (
        <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.2 }} className="flex h-[clamp(440px,62vh,580px)] gap-2 lg:gap-3">
          {GRADES.map((g, i) => {
            const name = full(g), on = open === i;
            return (
              <motion.div key={name} className="sg-col min-w-0" style={{ flexGrow: on ? 3.5 : 1 }} variants={{ off: { y: 90, opacity: 0 }, on: { y: 0, opacity: 1 } }} transition={{ duration: 0.7, delay: i * 0.07, ease: EASE }}>
                <button type="button" aria-label={label(name)} onClick={() => go(name)} onMouseEnter={() => setOpen(i)} onFocus={() => setOpen(i)} data-on={on ? "" : undefined}
                  className={`sg relative block h-full w-full cursor-pointer overflow-hidden rounded-[30px] text-right lg:rounded-[44px] ${i < 3 ? "text-white" : "text-[#17112B]"}`} style={{ background: g.bg }}>
                  <span aria-hidden className={`sg-shut absolute inset-x-0 top-7 text-center text-[clamp(16px,1.55vw,22px)] font-black leading-[1.5] lg:top-9`}>{g.stage.slice(2)}</span>
                  <span aria-hidden className="sg-open absolute right-6 top-6 whitespace-nowrap lg:right-10 lg:top-8">
                    <b className="block text-[clamp(27px,3.3vw,48px)] font-black leading-[1.4]">الصف {g.w}<br />{kashida(g.stage, 2)}</b>
                    <span className="mt-1 block text-[clamp(16px,1.45vw,20px)] font-bold leading-[1.7]">{counts ? many(counts[name] ?? 0) : "\u00A0"}</span>
                  </span>
                  <span aria-hidden className={`sg-open absolute left-5 top-6 flex h-[52px] w-[52px] items-center justify-center rounded-full lg:left-8 lg:top-9 lg:h-[66px] lg:w-[66px] ${i < 3 ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#17112B] text-white"}`}><PiArrowLeftBold size={25} /></span>
                  <span aria-hidden className="sg-open sg-art absolute bottom-7 left-6 flex h-[36%] w-[46%] items-end justify-start lg:bottom-9 lg:left-9 [&>svg]:h-full [&>svg]:w-auto [&>svg]:max-w-full">{g.art}</span>
                  <span aria-hidden className="sg-n absolute bottom-3 right-0 block w-[var(--c)] text-center font-black leading-[1.15] tabular-nums">{g.n}</span>
                </button>
              </motion.div>
            );
          })}
        </motion.div>
      )}
      <style>{`
        .sg { -webkit-tap-highlight-color: transparent; transition: filter .2s; } .sg:focus-visible { outline: 4px solid #17112B; outline-offset: -8px; } html.dark .sg:focus-visible { outline-color: #FFFFFF; }
        .sg-col { flex-basis: 0; transition: flex-grow .7s cubic-bezier(.22,.8,.24,1); }
        .sg { --c: clamp(80px, 9.6vw, 138px); } .sg-n { font-size: clamp(84px, 9.6vw, 142px); transform-origin: 70% 100%; transition: transform .7s cubic-bezier(.22,.8,.24,1); } .sg[data-on] .sg-n { transform: translateX(-14%) scale(1.75); }
        .sg-open { opacity: 0; transform: translateY(16px); transition: opacity .18s, transform .18s; } .sg[data-on] .sg-open { opacity: 1; transform: none; transition: opacity .45s .22s, transform .6s .22s cubic-bezier(.22,.8,.24,1); }
        .sg-shut { transition: opacity .3s .25s; } .sg[data-on] .sg-shut { opacity: 0; transition: opacity .12s; }
        @media (prefers-reduced-motion: reduce) { .sg-col, .sg-n, .sg .sg-open { transition: none !important; } }
      `}</style>
    </>
  );
}
