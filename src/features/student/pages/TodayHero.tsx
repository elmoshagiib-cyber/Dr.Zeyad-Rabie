/**
 * أول صفحة «يومي»: كارت بنفسجي فيه جبال وشمس (وبالليل قمر ونجوم)، والمستر طالع من فوق الكارت،
 * واسم الطالب كبير، وزرار يكمّل آخر درس، وتحته خطة النهارده: درس وسؤال وجلسة تركيز بتتعلّم لوحدها.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { motion } from "framer-motion";
import { PiArrowLeftBold, PiCheckBold, PiPlayFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import ski from "@/assets/teacher-ski.webp";
import type { LastLesson } from "@/features/home/components/HomeFeed";
import { doneToday } from "@/features/daily/store";
import { useFocus } from "@/features/focus/store";
import { EASE } from "@/features/web/CourseTile";
import { deep, lines, tall } from "./cheer";

const hour = () => new Date().getHours();
const hello = () => { const h = hour(); return h >= 5 && h < 12 ? "صباح الخيـــر يــا" : h >= 12 && h < 17 ? "أهـــلًا يــا" : "مساء الخيـــر يــا"; };
const mins = (n: number) => (n === 1 ? "دقيقة" : n === 2 ? "دقيقتين" : n <= 10 ? `${n} دقايق` : `${n} دقيقة`);
const SNOW: [number, number, number, number][] = [[4, 0, 13, 6], [12, 5, 16, 4], [21, 9, 12, 7], [30, 2, 15, 4], [39, 7, 12, 5], [47, 11, 14, 6], [56, 3, 17, 4], [65, 8, 13, 5], [74, 1, 15, 6], [83, 6, 12, 4], [92, 10, 16, 5]];
const STARS: [number, number, number][] = [[7, 18, 5], [36, 12, 4], [44, 30, 3], [52, 14, 5], [63, 22, 3], [78, 11, 4], [90, 26, 5], [95, 9, 3]];
const Quote = ({ className }: { className: string }) => <svg aria-hidden viewBox="0 0 34 26" className={`h-[20px] w-[26px] shrink-0 ${className}`} fill="#EACD2C"><path d="M34 0H20V14H27C27 19 24.500 21.500 20 22V26C29 25.500 34 21 34 12ZM14 0H0V14H7C7 19 4.500 21.500 0 22V26C9 25.500 14 21 14 12Z" /></svg>;

/** جملة التشجيع: سطر واحد، ولو المكان مش مكفّي بتنزل على سطرين قد بعض */
function Say({ t }: { t: string }) {
  const box = useRef<HTMLParagraphElement>(null), probe = useRef<HTMLSpanElement>(null), [two, setTwo] = useState(false), [a, b] = lines(t);
  useLayoutEffect(() => {
    const fit = () => { if (box.current && probe.current) setTwo(probe.current.offsetWidth > box.current.clientWidth); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(box.current!); document.fonts?.ready.then(fit); return () => ro.disconnect();
  }, [t]);
  const row = "flex justify-center gap-2.5 whitespace-nowrap @min-[580px]:justify-start";
  return (
    <p ref={box} className="th-say relative [overflow-x:clip] font-extrabold leading-[1.7]">
      <span ref={probe} aria-hidden className="pointer-events-none invisible absolute right-0 top-0 flex gap-2.5 whitespace-nowrap"><span>{t}</span><Quote className="" /><Quote className="" /></span>
      {two ? <><span className={`${row} items-start`}><Quote className="mt-[.2em]" />{a}</span><span className={`${row} items-end @min-[580px]:pr-9`}>{b}<Quote className="mb-[.2em] rotate-180" /></span></>
        : <span className={row}><Quote className="mt-[.2em]" />{t}<Quote className="mb-[.2em] rotate-180 self-end" /></span>}
    </p>
  );
}

/** الجبال: طبقتين بلون واحد لكل طبقة، والتلج على القمم */
const Hills = () => (
  <svg aria-hidden viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" className="th-hills absolute inset-x-0 bottom-0 h-[62%] w-full">
    <path className="th-h1" d="M0 300V190L96 112L170 168L286 40L392 158L452 110L560 206L690 92L782 172L866 118L1010 214L1100 150L1200 206V300Z" />
    <path className="th-cap" d="M286 40L333 92L315 85L299 102L282 84L262 99L239 92ZM690 92L734 130L716 124L701 141L686 126L668 139L647 130Z" />
    <path className="th-h2" d="M0 300V246L130 196L250 252L380 178L500 246L640 200L800 262L930 206L1060 256L1200 212V300Z" />
  </svg>
);

const near = (sel: string) => { const e = document.querySelector(sel); if (e) window.scrollTo({ top: window.scrollY + e.getBoundingClientRect().top - Math.max(90, (window.innerHeight - e.getBoundingClientRect().height) / 2), behavior: "smooth" }); };
/** خطة النهارده: 3 حاجات صغيرة، وكل واحدة بتتعلّم أول ما تخلص */
function Plan({ watched, study }: { watched: boolean; study: () => void }) {
  const f = useFocus(), [q, setQ] = useState(doneToday);
  useEffect(() => { const g = () => setQ(doneToday()); window.addEventListener("daily-done", g); document.addEventListener("visibilitychange", g); return () => { window.removeEventListener("daily-done", g); document.removeEventListener("visibilitychange", g); }; }, []);
  const list: [string, boolean, () => void][] = [["درس", watched, study], ["سؤال", q, () => near(".sq")], ["تركيز", f.today > 0, () => near(".fk")]], n = list.filter((x) => x[1]).length;
  return (
    <div className="th-plan">
      <p className="mb-2 flex items-baseline gap-3 px-1 text-[16.500px] font-black leading-[1.6]"><span>{n === 3 ? "خلّصت خطة النهارده، عاش" : "خطة النهارده"}</span><span className="tabular-nums text-[#EACD2C]">{n} من 3</span></p>
      <div className="grid grid-cols-3 gap-2">
        {list.map(([t, ok, go]) => <button key={t} type="button" onClick={go} aria-label={`${t}${ok ? "، خلص" : ""}`} className={`th-step flex h-[58px] min-w-0 items-center justify-center gap-2.5 rounded-[20px] text-[17px] font-black ${ok ? "th-ok" : ""}`}><span className="th-tick flex h-7 w-7 shrink-0 items-center justify-center rounded-full">{ok && <motion.i initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}><PiCheckBold size={16} /></motion.i>}</span>{t}</button>)}
      </div>
    </div>
  );
}

export function TodayHero({ name, say, last, fresh, onLesson, onAll, onMine }: { name: string; say: string; last: LastLesson[] | null | undefined; fresh: boolean; onLesson: (v: LastLesson) => void; onAll: () => void; onMine: () => void }) {
  const v = last?.[0], len = Math.max(4, name.length), night = hour() >= 17 || hour() < 5, nameEl: RefObject<HTMLSpanElement | null> = useRef(null);
  const watched = !!v && new Date(v.watchedAt).toDateString() === new Date().toDateString(), study = v ? () => onLesson(v) : fresh ? onAll : onMine;
  return (
    <section className="th relative" data-night={night ? "" : undefined}>
      <div aria-hidden className="th-sky absolute inset-0 overflow-hidden">
        {night && STARS.map(([x, y, z]) => <i key={x} className="th-star" style={{ left: `${x}%`, top: `${y}%`, width: z, height: z, animationDelay: `-${x / 9}s` }} />)}
        <motion.i initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 1.1, ease: EASE }} className="th-sun">{night && <><b style={{ left: "17%", top: "26%", width: "16%", height: "16%" }} /><b style={{ left: "72%", top: "16%", width: "10%", height: "10%" }} /><b style={{ left: "80%", top: "50%", width: "13%", height: "13%" }} /></>}</motion.i>
        <Hills />
      </div>
      <div aria-hidden className="th-man absolute overflow-hidden"><motion.img initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, delay: 0.1, ease: EASE }} src={ski} alt="" width={925} height={988} fetchPriority="high" draggable={false} className="block h-full w-auto max-w-none" /></div>
      <svg aria-hidden viewBox="0 0 400 60" preserveAspectRatio="none" className="th-ridge absolute inset-x-0 h-[52px] w-full @min-[580px]:hidden"><path className="th-h2" d="M0 60V34L52 14L104 38L168 6L226 36L290 12L346 34L400 18V60Z" /></svg><i aria-hidden className="th-floor absolute inset-x-0 bottom-0 block @min-[580px]:hidden" />
      <span aria-hidden className="th-sky th-snow pointer-events-none absolute inset-0 overflow-hidden">{SNOW.map(([x, d, t, z]) => <i key={x} style={{ left: `${x}%`, width: z, height: z, animationDelay: `-${d}s`, animationDuration: `${t}s` }} />)}</span>
      <div className="th-in relative text-center @min-[580px]:text-right">
        <h1 className="th-hi font-black leading-[1.5]">{hello()}<b className="th-name block font-black" data-hat={/^.?[أآ]/.test(name) || undefined} data-tall={tall(name) || undefined} data-deep={deep(name) || undefined} style={{ ["--n" as string]: len }}><span ref={nameEl}>{name.length < 9 ? kashida(name, 1) : name}</span></b></h1>
        <Say t={say} />
        <div className="th-go mt-5">
          {last === undefined ? <span aria-hidden className="th-wait block h-[84px] animate-pulse rounded-[28px]" />
            : v ? <button type="button" onClick={() => onLesson(v)} className="th-cta flex w-full items-center gap-4 rounded-[28px] p-3 text-right"><span className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-[20px] bg-[#17112B] text-[#EACD2C]"><PiPlayFill size={26} className="-mr-0.5" /></span><span className="min-w-0 flex-1 pl-2"><b className="line-clamp-1 text-[19px] font-black leading-[1.55] @min-[920px]:text-[21px]">كمّل {v.title}</b><span className="mt-1 flex items-center gap-3"><span className="relative block h-2.5 flex-1 overflow-hidden rounded-full bg-[#C9AE17]"><motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(4, v.percent))}%` }} transition={{ duration: 1, delay: 0.4, ease: EASE }} className="absolute inset-y-0 right-0 block rounded-full bg-[#17112B]" /></span><span className="shrink-0 text-[15.500px] font-extrabold leading-[1.5]">{v.leftMin > 0 ? `فاضل ${mins(v.leftMin)}` : "قرّبت تخلّصه"}</span></span></span></button>
            : <button type="button" onClick={study} className="th-cta flex h-[68px] w-full items-center justify-center gap-3 rounded-[26px] text-[20px] font-black">{fresh ? "شوف كورسات صفّك" : "ابدأ أول درس"} <PiArrowLeftBold size={19} /></button>}
          <Plan watched={watched} study={study} />
        </div>
      </div>
      <style>{`
        .wd section.th { margin-top: 34px; } @container (min-width: 580px) { .wd section.th { margin-top: 12px; } } @container (min-width: 920px) { .wd section.th { margin-top: 36px; } }
        .th { --sky: #6323E6; --h1: #5219C8; --h2: #4814B0; --tile: #35108A; color: #FFFFFF; isolation: isolate; } html.dark .th { --sky: #2E0F7A; --h1: #270C69; --h2: #200A58; --tile: #15063D; }
        .th-sky { border-radius: 36px; } .th > .th-sky:first-child { background: var(--sky); } .th-h1 { fill: var(--h1); } .th-h2 { fill: var(--h2); } .th-cap { fill: #FFFFFF; opacity: .92; }
        .th-sun { position: absolute; display: block; border-radius: 50%; background: #EACD2C; width: 250px; height: 250px; left: 50%; margin-left: -125px; top: 22px; } .th-sun b { position: absolute; border-radius: 50%; background: #D3B51B; } .th-star { position: absolute; border-radius: 50%; background: #FFFFFF; }
        .th-man { height: 300px; top: -26px; left: 50%; margin-left: -140px; width: 281px; } .th-in { padding: 262px 16px 16px; } .th-ridge { top: 224px; } .th-floor { top: 274px; background: var(--h2); border-radius: 0 0 36px 36px; } .th > .th-sky:first-child .th-hills { display: none; } @container (min-width: 580px) { .th > .th-sky:first-child .th-hills { display: block; } }
        .th-hi { font-size: 21px; padding-top: 14px; } .th-say { font-size: 18px; } .th-name { line-height: 1.12; margin-top: -.25em; font-size: clamp(50px, min(19cqw, calc(120cqw / var(--n))), 92px); } .th-name[data-tall] { line-height: 1.3; margin-top: -.2em; } .th-name[data-hat] { margin-top: -.08em; } .th-name[data-deep="1"] { margin-bottom: .1em; } .th-name[data-deep="2"] { margin-bottom: .27em; }
        .th-cta { background: #EACD2C; color: #17112B; transition: transform .3s cubic-bezier(.34,1.56,.64,1); } .th-cta:active { transform: scale(.98); } @media (hover: hover) { .th-cta:hover { transform: translateY(-3px); } .th-step:not(.th-ok):hover { background: #FFFFFF; color: #35108A; } } .th button { cursor: pointer; } .th button:focus-visible { outline: 3px solid #FFFFFF; outline-offset: 3px; } .th-wait { background: var(--tile); }
        .th-plan { margin-top: 16px; } .th-step { background: var(--tile); color: #FFFFFF; transition: background-color .2s, color .2s; } .th-tick { box-shadow: inset 0 0 0 2.5px currentColor; } .th-step:not(.th-ok) .th-tick { opacity: .55; } .th-ok .th-tick { background: #EACD2C; color: #17112B; box-shadow: none; }
        .th-snow i { position: absolute; top: -10px; border-radius: 50%; background: #FFFFFF; opacity: 0; } @media (prefers-reduced-motion: no-preference) { .th-snow i { animation: th-snow linear infinite; } .th-star { animation: th-star 4s ease-in-out infinite; } } @keyframes th-snow { 0% { transform: none; opacity: 0; } 8% { opacity: .9; } 80% { opacity: .7; } 100% { transform: translate(22px, 620px); opacity: 0; } } @keyframes th-star { 50% { opacity: .3; } }
        @container (min-width: 580px) {
          .th-sky { border-radius: 44px; } .th-in { margin-right: 0; width: 56%; min-height: 430px; padding: 30px 30px 30px 0; display: flex; flex-direction: column; justify-content: center; } .th-hi { padding-top: 0; font-size: 24px; } .th-say { font-size: 19px; }
          .th-man { left: 0; margin: 0; top: auto; bottom: 0; height: 390px; width: 50%; border-bottom-left-radius: 44px; } .th-man img { margin-left: -64px; } .th-sun { left: 3%; margin: 0; top: 30px; width: 280px; height: 280px; } .th-name { font-size: clamp(52px, min(12cqw, calc(60cqw / var(--n))), 120px); }
        }
        @container (min-width: 920px) {
          .th-sky { border-radius: 52px; } .th-in { width: 53%; min-height: 460px; padding: 34px 52px 36px 0; } .th-hi { font-size: 29px; } .th-say { font-size: 23px; } .th-go { max-width: 520px; }
          .th-man { height: min(512px, 46cqw); width: 46%; border-bottom-left-radius: 52px; } .th-man img { margin-left: 2cqw; } .th-sun { left: 8%; top: 36px; width: min(372px, 34cqw); height: min(372px, 34cqw); } .th-name { font-size: clamp(80px, min(12cqw, calc(58cqw / var(--n))), 136px); }
        }
      `}</style>
    </section>
  );
}
