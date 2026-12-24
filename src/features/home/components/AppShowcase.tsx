/** "نزّل التطبيق": صفحات المنصة الحقيقية جوه تليفونات، بتلف لوحدها أو بالسحب أو بالضغط على التليفون اللي في الجنب */
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { PiAndroidLogoFill, PiAppleLogoFill, PiDownloadSimpleBold } from "react-icons/pi";
import { BarPattern } from "@/components/layout/BarArt";
import { kashida } from "@/components/ui/KTitle";

const SCREENS = [
  { k: "home", t: "الرئيسية" },
  { k: "grade", t: "كل الكورسات" },
  { k: "course", t: "تفاصيل الكورس" },
  { k: "exams", t: "امتحاناتك" },
  { k: "courses", t: "كورساتك" },
  { k: "profile", t: "حسابك" },
];
const N = SCREENS.length;
export const AppSystems = ({ className = "" }: { className?: string }) => <span className={`flex items-center gap-2 font-extrabold ${className}`}><PiAppleLogoFill size={22} /><PiAndroidLogoFill size={23} /> شغال على آيفون وأندرويد</span>;
const EVERY = 3000;
/** مكان كل تليفون حسب بعده عن اللي في النص */
const SPOT: Record<string, { x: string; y: number; scale: number; rotate: number; opacity: number; zIndex: number }> = {
  "0": { x: "0%", y: 0, scale: 1, rotate: 0, opacity: 1, zIndex: 3 },
  "1": { x: "-50%", y: 22, scale: 0.8, rotate: -7, opacity: 1, zIndex: 2 },
  "-1": { x: "50%", y: 22, scale: 0.8, rotate: 7, opacity: 1, zIndex: 2 },
  "3": { x: "0%", y: 34, scale: 0.6, rotate: 0, opacity: 0, zIndex: 0 },
  "2": { x: "-36%", y: 34, scale: 0.62, rotate: -4, opacity: 0, zIndex: 1 },
  "-2": { x: "36%", y: 34, scale: 0.62, rotate: 4, opacity: 0, zIndex: 1 },
};

/** جسم التليفون: الزراير والشاشة. k = اسم الصورة في public/images/m/app */
export const PhoneBody = ({ k }: { k: string }) => (
  <>
          {/* زراير الجنب */}
          <i aria-hidden className="as-key -left-[3px] top-[74px] h-[17px]" /><i aria-hidden className="as-key -left-[3px] top-[104px] h-[31px]" /><i aria-hidden className="as-key -left-[3px] top-[142px] h-[31px]" /><i aria-hidden className="as-key -right-[3px] top-[114px] h-[48px]" />
          <span className="as-screen relative block overflow-hidden rounded-[29px]">
            <span aria-hidden dir="ltr" className="as-bar relative flex h-[27px] items-center justify-between px-[15px] pt-[3px]">
              <b className="text-[9.500px] font-bold leading-none" style={{ fontFamily: "'Geist Variable', Arial, sans-serif" }}>9:41</b>
              <i className="absolute left-1/2 top-[7px] h-[15px] w-[50px] -translate-x-1/2 rounded-full bg-black dark:ring-1 dark:ring-[#26262B]" />
              <svg viewBox="0 0 34 10" className="h-[8px] w-[27px]" fill="currentColor"><rect x="0" y="6" width="2" height="4" rx=".7" /><rect x="3" y="4" width="2" height="6" rx=".7" /><rect x="6" y="2" width="2" height="8" rx=".7" /><rect x="9" y="0" width="2" height="10" rx=".7" /><rect x="16.500" y="1" width="14.500" height="8.500" rx="2.600" fill="none" stroke="currentColor" strokeOpacity=".5" /><rect x="18" y="2.500" width="10.500" height="5.500" rx="1.400" /><rect x="32" y="3.800" width="1.300" height="3" rx=".6" opacity=".5" /></svg>
            </span>
            <img src={`/images/m/app/${k}-light.webp?v=10`} alt="" width={460} height={995} loading="lazy" draggable={false} className="block h-auto w-full dark:hidden" />
            <img src={`/images/m/app/${k}-dark.webp?v=10`} alt="" width={460} height={995} loading="lazy" draggable={false} className="hidden h-auto w-full dark:block" />
            <i aria-hidden className="absolute bottom-[4px] left-1/2 h-[3px] w-[62px] -translate-x-1/2 rounded-full bg-black dark:bg-white" />
          </span>
  </>
);
export const PhoneStyle = () => (
  <style>{`
        .as-phone.as-phone { background: #0A0A0C; box-shadow: inset 0 0 0 1.5px #2C2C31, 0 0 0 2px #A7A39B, 0 0 0 2.800px #6F6B64, 0 18px 34px -16px rgba(23,17,43,.55); transition: none; }
        html.dark .as-phone.as-phone { background: #0A0A0C; box-shadow: inset 0 0 0 1.5px #2C2C31, 0 0 0 2px #A7A39B, 0 0 0 2.800px #6F6B64, 0 18px 34px -16px rgba(0,0,0,.8); }
        .as-key { position: absolute; width: 3px; border-radius: 2px; background: #8A867E; }
        .as-screen { background: #FFFFFF; color: #0A0A0C; } html.dark .as-screen { background: #000000; color: #FFFFFF; }
`}</style>
);

export default function AppShowcase({ onInstall }: { onInstall: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { amount: 0.4 });
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const [touched, setTouched] = useState(0);
  const go = (d: number) => { setAt((a) => (a + d + N) % N); setTouched(Date.now()); };

  useEffect(() => {
    if (!seen || still) return;
    // لو لمسها بنستنى شوية قبل ما تكمل لوحدها
    const t = setTimeout(() => setAt((a) => (a + 1) % N), Date.now() - touched < 500 ? EVERY * 2 : EVERY);
    return () => clearTimeout(t);
  }, [at, seen, still, touched]);

  // جاي من الكود اللي على الكمبيوتر
  const sec = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.location.hash !== "#app") return;
    const t = setTimeout(() => sec.current?.scrollIntoView({ behavior: "smooth" }), 700);
    return () => clearTimeout(t);
  }, []);

  return (
    <section ref={sec} id="app" data-nav="نزّل التطبيق" className="overflow-hidden pt-20 text-center">
      {/* لوح أصفر: الكلام والزرار فوق، والتليفونات طالعة من تحت */}
      <div className="relative mx-4 overflow-hidden rounded-[36px] bg-[#EACD2C] text-[#17112B]">
        <svg aria-hidden className="absolute inset-0 h-full w-full"><defs><BarPattern id="as-art" color="#17112B" /></defs><rect width="100%" height="100%" fill="url(#as-art)" opacity=".34" /></svg>
        <div className="relative px-5 pt-9">
          <h2 className="text-[clamp(33px,9.8vw,41px)] font-black leading-[1.35]">المنصة كلها<br />في {kashida("موبايلك", 2)}</h2>
          <p className="mt-1.5 text-[15.5px] font-bold leading-[26px]">نزّل التطبيق وافتحها بدوسة واحدة</p>
          <button type="button" onClick={onInstall} className="mt-5 flex h-[60px] w-full items-center justify-center gap-2.5 rounded-[20px] bg-[#6323E6] text-[18px] font-black text-white active:scale-[.985]"><PiDownloadSimpleBold size={22} /> {kashida("نزّل التطبيق", 1)}</button>
          <AppSystems className="mt-3 justify-center text-[14px]" />
        </div>
        <motion.div ref={box} role="group" aria-label="صور من جوه المنصة" onPanEnd={(_, i) => { if (Math.abs(i.offset.x) > 36 && Math.abs(i.offset.x) > Math.abs(i.offset.y)) go(i.offset.x > 0 ? 1 : -1); }}
          className="relative mx-auto mt-7 h-[clamp(330px,96vw,400px)] w-full max-w-[420px] touch-pan-y select-none">
          {SCREENS.map((s, i) => {
            const d = ((i - at + N + 2) % N) - 2;
            return (
              <motion.button key={s.k} type="button" tabIndex={Math.abs(d) === 1 ? 0 : -1} aria-hidden={Math.abs(d) > 1} aria-label={s.t} onClick={() => d && go(d)}
                initial={false} animate={SPOT[d]} transition={still ? { duration: 0 } : { duration: 0.75, ease: [0.45, 0, 0.15, 1], zIndex: { delay: 0.2, duration: 0 } }}
                className="as-phone absolute inset-x-0 top-1 mx-auto block h-fit w-[clamp(186px,55vw,226px)] rounded-[36px] p-[7px]">
                <PhoneBody k={s.k} />
              </motion.button>
            );
          })}
        </motion.div>
      </div>
      <PhoneStyle />
    </section>
  );
}
