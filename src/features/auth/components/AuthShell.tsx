/**
 * غلاف الدخول والتسجيل: على الفون ملوش أثر، وعلى التابلت الفورم في النص،
 * وعلى الكمبيوتر الفورم على اليمين ولوح بنفسجي حي على الشمال بيتفاعل مع اللي الطالب بيكتبه.
 */
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { BarPattern } from "@/components/layout/BarArt";
import { Wave } from "@/components/ui/Liquid";

export default function AuthShell({ panel, wide = false, children }: { panel: ReactNode; /** التسجيل محتاج عرض أكبر */ wide?: boolean; children: ReactNode }) {
  return (
    <div dir="rtl" className="aw md:min-h-screen md:px-6 md:pb-6 md:pt-[104px]">
      <div className="md:mx-auto md:grid md:max-w-[1320px] md:items-stretch md:gap-8 lg:grid-cols-[1.05fr_1fr] xl:gap-14">
        <div className={`md:mx-auto md:flex md:w-full md:flex-col md:justify-center md:py-6 lg:py-0 ${wide ? "md:max-w-[620px]" : "md:max-w-[460px]"}`}>{children}</div>
        <motion.aside initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, ease: [0.22, 0.8, 0.24, 1] }} className="aw-p sticky top-[104px] h-[calc(100vh-128px)] min-h-[540px] overflow-hidden rounded-[48px] bg-[#6323E6] text-white max-lg:hidden">
          <svg aria-hidden className="absolute inset-0 h-full w-full"><defs><BarPattern id="aw-art" /></defs><rect width="100%" height="100%" fill="url(#aw-art)" opacity=".6" /></svg>
          <span aria-hidden className="absolute inset-x-0 bottom-0 block h-[84px] bg-[#4814B0]"><Wave color="#4814B0" w={340} h={34} dur={10} className="bottom-[calc(100%-1px)]" /></span>
          {panel}
        </motion.aside>
      </div>
      <style>{`
        @media (min-width: 768px) {
          .aw { background: #FFFFFF; } html.dark .aw { background: #000000; }
          .aw form.rw, .aw form :is(.rw-body, .rw-foot, .rw-top), .aw form.rw-body, html.dark .aw form.rw, html.dark .aw form :is(.rw-body, .rw-foot, .rw-top), html.dark .aw form.rw-body { background: transparent; }
          .aw button { cursor: pointer; } .aw .rw-cta { transition: transform .35s cubic-bezier(.34,1.56,.64,1); } .aw .rw-cta:hover:not(:disabled) { transform: translateY(-2px) scale(1.012); }
          .aw .af { height: 68px; border-radius: 22px; } .aw .af:hover { background: #EFEFF1; } .aw .af:focus-within { background: #FFFFFF; } html.dark .aw .af:hover { background: #202025; } html.dark .aw .af:focus-within { background: #101013; }
          .aw .gp-cell:hover .gp-face { background: #EDE7FC; } html.dark .aw .gp-cell:hover .gp-face { background: #2A2A30; }
        }
        .aw-p .fl-glass { fill: rgba(255,255,255,.14); } .aw-p .fl-line { stroke: #FFFFFF; } .aw-p .fl-back { fill: #B89F17; } .aw-p .fl-liquid { fill: #EACD2C; } .aw-p .fl-done { fill: #FFFFFF; } .aw-p .fl-bubble { fill: #FFFFFF; } .aw-p .fl-drop { fill: #EACD2C; } .aw-p .fl-cork { fill: #EACD2C; stroke: #FFFFFF; }
      `}</style>
    </div>
  );
}
