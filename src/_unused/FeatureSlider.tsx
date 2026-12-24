/** "ليه تختار مستر زياد": كارتين في كل صفحة، بتقلب لوحدها، وتحتها نقط توضّح إن فيه غيرهم */
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { FEATURE_ART, FeatureArtStyles } from "@/features/home/components/FeatureArt";

const EVERY = 4500;

export default function FeatureSlider({ features }: { features: { title: string; description: string }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [hold, setHold] = useState(false);
  const [seen, setSeen] = useState(false);
  const still = useReducedMotion();
  const pages = Array.from({ length: Math.ceil(features.length / 2) }, (_, i) => features.slice(i * 2, i * 2 + 2));

  const go = useCallback((n: number) => {
    const el = box.current;
    const to = el?.children[n];
    if (!el || !to) return;
    // الفرق بين الحافتين بيشتغل صح في RTL على كل المتصفحات
    el.scrollBy({ left: to.getBoundingClientRect().right - el.getBoundingClientRect().right, behavior: still ? "auto" : "smooth" });
  }, [still]);

  // بيقلب بس وهو ظاهر قدام الطالب
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.5 });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (hold || !seen || still || pages.length < 2) return;
    const t = setTimeout(() => go((page + 1) % pages.length), EVERY);
    return () => clearTimeout(t);
  }, [page, hold, seen, still, go, pages.length]);
  // بعد ما يسيبها بشوية ترجع تقلب
  const release = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pause = () => { clearTimeout(release.current); setHold(true); };
  const resume = () => { clearTimeout(release.current); release.current = setTimeout(() => setHold(false), 3500); };
  useEffect(() => () => clearTimeout(release.current), []);

  return (
    <div role="region" aria-label="مميزات المنصة">
      <div ref={box} className="gh-row flex snap-x snap-mandatory overflow-x-auto" onPointerDown={pause} onPointerUp={resume} onPointerCancel={resume} onTouchEnd={resume}
        onScroll={(e) => setPage(Math.min(pages.length - 1, Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth)))}>
        {pages.map((two, p) => (
          <div key={p} className="grid w-full shrink-0 snap-center grid-cols-2 gap-2.5 px-5 pb-1">
            {two.map((f, i) => {
              const Art = FEATURE_ART[p * 2 + i];
              return (
              <article key={f.title} className="gh-card flex flex-col rounded-[24px] p-2">
                <span className={`block aspect-[160/128] overflow-hidden rounded-[18px] ${seen && p === page ? "fa-live" : ""}`}>{Art && <Art />}</span>
                <h3 className="gh-t mt-3 px-1.5 text-[14.5px] font-black leading-6">{f.title}</h3>
                <p className="gh-m mt-0.5 px-1.5 pb-2 text-[12.5px] font-bold leading-[21px]">{f.description}</p>
              </article>
              );
            })}
          </div>
        ))}
      </div>
      <FeatureArtStyles />
      <div className="mt-2 flex justify-center">
        {pages.map((_, p) => (
          <button key={p} type="button" aria-label={`صفحة ${p + 1} من ${pages.length}`} aria-current={p === page || undefined} onClick={() => { pause(); go(p); resume(); }} className="flex h-9 items-center px-[5px]">
            <span className={`block h-[8px] rounded-full transition-all duration-300 ${p === page ? "gh-dot--on w-[26px]" : "gh-dot w-[8px]"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
