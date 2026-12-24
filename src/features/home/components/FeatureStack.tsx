/**
 * "ليه تختار مستر زياد" على كل الشاشات: كروت كبيرة بتتكوّم فوق بعض مع الاسكرول.
 * كل كارت بيثبت فوق، واللي بعده بيطلع يغطيه، واللي وراه بيصغر سنة ويفضل طرفه باين.
 */
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { FEATURE_SCENES, FeatureSceneStyles } from "@/features/home/components/FeatureScenes";
import { kashida } from "@/components/ui/KTitle";

type Feature = { title: string; description: string };
/** web: كارت بعرض الصفحة، الكلام يمين والمشهد شمال */
const SIZE = { phone: { TOP: 82, PEEK: 9, GAP: 18 }, web: { TOP: 92, PEEK: 13, GAP: 34 } };

function Card({ f, i, n, passed, live, web }: { f: Feature; i: number; n: number; passed: MotionValue<number>; live: boolean; web: boolean }) {
  const { TOP, PEEK, GAP } = SIZE[web ? "web" : "phone"];
  const still = useReducedMotion();
  const Art = FEATURE_SCENES[i];
  // كل كارت بييجي فوقه بيصغّره سنة
  const scale = useTransform(passed, (v) => (still ? 1 : 1 - (web ? 0.022 : 0.035) * Math.max(0, Math.min(v - i, 3))));
  return (
    <motion.li style={{ top: `calc(${TOP + i * PEEK}px + var(--nb-banner, 0px))`, scale, marginBottom: i === n - 1 ? 0 : GAP }}
      className={`fs-card sticky flex origin-top overflow-hidden ${web ? "fs-web items-center rounded-[48px] lg:rounded-[60px]" : "flex-col rounded-[30px]"} ${i % 2 ? "fs-y" : "fs-p"} ${live ? "fa-live" : ""}`}>
      <div className={web ? "relative z-10 w-[43%] shrink-0 pr-[clamp(32px,5.2vw,76px)]" : "relative z-10 px-6 pt-6"}>
        <h3 className={web ? "text-[clamp(32px,4.1vw,60px)] font-black leading-[1.4] [text-wrap:balance]" : "text-[clamp(24px,7.2vw,29px)] font-black leading-[1.4]"}>{web ? kashida(f.title, 2) : f.title}</h3>
        <p className={web ? "fs-d mt-3 max-w-[400px] text-[clamp(17.5px,1.55vw,22px)] font-bold leading-[1.85] [text-wrap:balance]" : "fs-d mt-1.5 max-w-[290px] text-[15px] font-bold leading-[26px] [text-wrap:balance]"}>{f.description}</p>
      </div>
      <div className={web ? "relative mx-[4%] h-[82%] min-w-0 flex-1" : "relative mx-4 mb-4 mt-3 min-h-0 flex-1"}>{Art && <Art />}</div>
    </motion.li>
  );
}

export default function FeatureStack({ features, web = false }: { features: Feature[]; web?: boolean }) {
  const { TOP, PEEK, GAP } = SIZE[web ? "web" : "phone"];
  const box = useRef<HTMLUListElement>(null);
  /** كام كارت وصل مكانه لحد دلوقتي */
  const passed = useMotionValue(-1);
  const [active, setActive] = useState(-1);
  const n = features.length;

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = box.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const step = (r.height + GAP) / n - PEEK;
      const v = Math.max(-1, Math.min(n - 1, (TOP - r.top) / step));
      passed.set(v);
      const seen = r.top < window.innerHeight * 0.7 && r.bottom > 120;
      setActive(seen ? Math.max(0, Math.round(v)) : -1);
    };
    const on = () => { raf ||= requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [n, passed, TOP, PEEK, GAP]);

  return (
    <>
      <ul ref={box} className={web ? undefined : "px-5"}>
        {features.map((f, i) => <Card key={f.title} f={f} i={i} n={n} passed={passed} live={i === active} web={web} />)}
      </ul>
      <FeatureSceneStyles />
      <style>{`
        .fs-card { height: clamp(360px, calc(100dvh - 250px), 404px); will-change: transform; }
        .fs-web { height: clamp(430px, min(calc(100vh - 190px), 53vw), 600px); }
        .fs-p { background: #6323E6; color: #FFFFFF; } .fs-p .fs-d { color: rgba(255,255,255,.9); }
        .fs-y { background: #EACD2C; color: #17112B; } .fs-y .fs-d { color: #3B3109; }
        .gh .fs-card { box-shadow: 0 -1px 0 1px #FFFFFF; } html.dark .gh .fs-card { box-shadow: 0 -1px 0 1px #000000; }
        .fs-web { box-shadow: 0 0 0 3px #FFFFFF; } html.dark .fs-web { box-shadow: 0 0 0 3px #000000; }
      `}</style>
    </>
  );
}
