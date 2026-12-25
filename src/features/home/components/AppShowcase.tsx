/** "نزّل التطبيق" على الموبايل: الكلام والزرار فوق، والمنصة شغالة على الجهازين تحت */
import { useEffect, useRef } from "react";
import { PiDeviceMobileFill, PiDeviceTabletFill, PiDownloadSimpleBold } from "react-icons/pi";
import { BarPattern } from "@/components/layout/BarArt";
import { kashida } from "@/components/ui/KTitle";
import LiveDevices, { LiveTabs, useLive } from "./LiveDevices";

/** الأجهزة اللي المنصة بتنزل عليها */
export const AppDevices = ({ className = "" }: { className?: string }) => (
  <ul className={`flex flex-wrap gap-2 ${className}`}>
    {([[PiDeviceMobileFill, "موبايل", "آيفون وأندرويد"], [PiDeviceTabletFill, "تابلت", "آيباد وأندرويد"]] as const).map(([I, t, d]) => <li key={t} className="flex items-center gap-2 text-right"><I size={34} className="shrink-0" /><span><b className="block text-[17.500px] font-black leading-[1.45]">{t}</b><span className="block whitespace-nowrap text-[14px] font-bold leading-[1.5]">{d}</span></span></li>)}
  </ul>
);

export default function AppShowcase({ onInstall }: { onInstall: () => void }) {
  const live = useLive();
  // جاي من الكود اللي على الكمبيوتر
  const sec = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.location.hash !== "#app") return;
    const t = setTimeout(() => sec.current?.scrollIntoView({ behavior: "smooth" }), 700);
    return () => clearTimeout(t);
  }, []);
  return (
    <section ref={sec} id="app" data-nav="نزّل التطبيق" className="scroll-mt-4 pt-20">
      <div className="relative mx-4 overflow-hidden rounded-[36px] bg-[#EACD2C] text-[#17112B]">
        <svg aria-hidden className="absolute inset-0 h-full w-full"><defs><BarPattern id="as-art" color="#17112B" /></defs><rect width="100%" height="100%" fill="url(#as-art)" opacity=".34" /></svg>
        <div className="relative px-5 pt-9 text-center">
          <h2 className="text-[clamp(33px,9.8vw,41px)] font-black leading-[1.35]">المنصة كلها<br />في {kashida("إيدك", 1)}</h2>
          <p className="mt-1.5 text-[16.5px] font-bold leading-[1.75] text-balance">بتنزل تطبيق على موبايلك وعلى التابلت، وتفتحها بدوسة واحدة</p>
          <AppDevices className="mt-4 justify-center gap-x-6" />
          <button type="button" onClick={onInstall} className="mt-5 flex h-[60px] w-full items-center justify-center gap-2.5 rounded-[20px] bg-[#6323E6] text-[18px] font-black text-white active:scale-[.985]"><PiDownloadSimpleBold size={22} /> {kashida("نزّل التطبيق", 1)}</button>
        </div>
        <LiveDevices live={live} className="mt-8 aspect-[100/117]" />
        <div className="relative px-3 pb-3"><LiveTabs live={live} className="rounded-full bg-[#CFB114] p-1" /></div>
      </div>
    </section>
  );
}
