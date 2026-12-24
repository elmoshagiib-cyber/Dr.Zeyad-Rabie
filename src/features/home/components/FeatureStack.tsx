/**
 * "ليه تختار مستر زياد" على الموبايل: كروت كبيرة بتتكوّم فوق بعض مع الاسكرول.
 * كل كارت بيثبت فوق، واللي بعده بيطلع يغطيه، واللي وراه بيصغر سنة ويفضل طرفه باين.
 */
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { FEATURE_ART, FeatureArtStyles } from "@/features/home/components/FeatureArt";

type Feature = { title: string; description: string };
const TOP = 82;
const PEEK = 9;
const GAP = 18;

function Card({ f, i, n, passed, live }: { f: Feature; i: number; n: number; passed: MotionValue<number>; live: boolean }) {
  const still = useReducedMotion();
  const Art = FEATURE_ART[i];
  // كل كارت بييجي فوقه بيصغّره سنة
  const scale = useTransform(passed, (v) => (still ? 1 : 1 - 0.035 * Math.max(0, Math.min(v - i, 3))));
  return (
    <motion.li style={{ top: `calc(${TOP + i * PEEK}px + var(--nb-banner, 0px))`, scale, marginBottom: i === n - 1 ? 0 : GAP }}
      className={`fs-card sticky flex origin-top flex-col overflow-hidden rounded-[30px] ${i % 2 ? "fs-y" : "fs-p"} ${live ? "fa-live" : ""}`}>
      <div className="relative z-10 px-6 pt-6">
        <h3 className="text-[clamp(24px,7.2vw,29px)] font-black leading-[1.4]">{f.title}</h3>
        <p className="fs-d mt-1.5 max-w-[290px] [text-wrap:balance] text-[15px] font-bold leading-[26px]">{f.description}</p>
      </div>
      <div className="relative mt-1 min-h-0 flex-1">{Art && <Art />}</div>
    </motion.li>
  );
}

export default function FeatureStack({ features }: { features: Feature[] }) {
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
  }, [n, passed]);

  return (
    <>
      <ul ref={box} className="px-5">
        {features.map((f, i) => <Card key={f.title} f={f} i={i} n={n} passed={passed} live={i === active} />)}
      </ul>
      <FeatureArtStyles />
      <style>{`
        .fs-card { height: clamp(360px, calc(100dvh - 250px), 404px); will-change: transform; }
        .fs-p { background: #6323E6; color: #FFFFFF; } .fs-p .fs-d { color: rgba(255,255,255,.9); }
        .fs-y { background: #EACD2C; color: #17112B; } .fs-y .fs-d { color: #3B3109; }
        .gh .fs-card { box-shadow: 0 -1px 0 1px #FFFFFF; } html.dark .gh .fs-card { box-shadow: 0 -1px 0 1px #000000; }
      `}</style>
    </>
  );
}
