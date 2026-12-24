/**
 * غلاف الدخول والتسجيل: على الفون ملوش أثر، وعلى التابلت الفورم في النص،
 * وعلى الكمبيوتر الفورم على اليمين وصورة المستر على الشمال، نفس اللي في الرئيسية وبتتحرك مع الماوس.
 */
import type { ReactNode } from "react";
import { useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import TeacherArt from "@/features/web/TeacherArt";

export default function AuthShell({ under, wide = false, children }: { /** سطر تحت الصورة */ under?: ReactNode; /** التسجيل محتاج عرض أكبر */ wide?: boolean; children: ReactNode }) {
  const still = useReducedMotion();
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const mx = useSpring(rx, { stiffness: 60, damping: 16 }), my = useSpring(ry, { stiffness: 60, damping: 16 });
  return (
    <div dir="rtl" onPointerMove={(e) => { if (still || e.pointerType === "touch") return; rx.set((e.clientX / window.innerWidth - 0.5) * 2); ry.set((e.clientY / window.innerHeight - 0.5) * 2); }} className="aw md:min-h-screen md:overflow-x-clip md:px-6 md:pb-6 md:pt-[calc(104px+var(--nb-banner,0px))]">
      <div className="md:mx-auto md:grid md:max-w-[1320px] md:items-stretch md:gap-8 lg:grid-cols-[1.05fr_1fr] xl:gap-14">
        <div className={`md:mx-auto md:flex md:w-full md:flex-col md:justify-center md:py-6 lg:py-0 ${wide ? "md:max-w-[620px]" : "md:max-w-[460px]"}`}>{children}</div>
        <aside className="sticky top-[calc(104px+var(--nb-banner,0px))] flex h-[calc(100vh-128px-var(--nb-banner,0px))] min-h-[540px] flex-col items-center justify-center max-lg:hidden">
          <div className="relative w-full" style={{ maxWidth: `min(560px, calc((100vh - ${under ? 215 : 155}px - var(--nb-banner, 0px)) * .856))` }}><TeacherArt mx={mx} my={my} /></div>
          {under}
        </aside>
      </div>
      <style>{`
        @media (min-width: 768px) {
          .aw { background: #FFFFFF; } html.dark .aw { background: #000000; }
          .aw form.rw, .aw form :is(.rw-body, .rw-foot, .rw-top), .aw form.rw-body, html.dark .aw form.rw, html.dark .aw form :is(.rw-body, .rw-foot, .rw-top), html.dark .aw form.rw-body { background: transparent; }
          .aw button { cursor: pointer; } .aw .rw-cta { transition: transform .35s cubic-bezier(.34,1.56,.64,1); } .aw .rw-cta:hover:not(:disabled) { transform: translateY(-2px) scale(1.012); }
          .aw .af { height: 68px; border-radius: 22px; } .aw .af:hover { background: #EFEFF1; } .aw .af:focus-within { background: #FFFFFF; } html.dark .aw .af:hover { background: #202025; } html.dark .aw .af:focus-within { background: #101013; }
          .aw .gp-cell:hover .gp-face { background: #EDE7FC; } html.dark .aw .gp-cell:hover .gp-face { background: #2A2A30; }
        }
      `}</style>
    </div>
  );
}
