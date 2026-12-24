/** نافبار الموبايل للصفحات اللي برّه (الدخول، التسجيل، ولي الأمر): نفس نافبار الرئيسية بالظبط */
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { LiquidEdge } from "@/components/ui/Liquid";
import { useBarColor } from "@/lib/systemBars";
import { ModeSwitch } from "@/components/ui/ModeSwitch";
import { GuestMenu, MenuGlyph } from "@/components/layout/navbar/GuestMenu";

const ParentAccessModal = lazy(() => import("@/components/layout/navbar/ParentAccessModal").then((m) => ({ default: m.ParentAccessModal })));

export function CapBar({ action, title }: { /** زرار مكان القايمة */ action?: ReactNode; /** عنوان مكان اللوجو */ title?: ReactNode }) {
  const navigate = useNavigate();
  useBarColor();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [parent, setParent] = useState<boolean | null>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <>
      <div ref={box} className="relative z-30">
        <div data-open={open || undefined} className="nb-cap relative z-[1] flex items-center justify-between px-3">
          {action ?? <button type="button" onClick={() => setOpen(!open)} aria-label={open ? "اقفل القايمة" : "افتح القايمة"} aria-expanded={open} className="nb-round"><MenuGlyph open={open} /></button>}
          <span className="absolute left-1/2 flex -translate-x-1/2 items-center whitespace-nowrap text-[17px] font-black text-white">
            {title ?? <button type="button" onClick={() => navigate("/")} aria-label="منصة الكيميائي، الرئيسية"><img src="/images/brand/alkemiaei-white.svg?v=2" alt="" className="h-[clamp(33px,10.8vw,42px)] w-auto max-w-none" draggable={false} /></button>}
          </span>
          <ModeSwitch />
          <LiquidEdge />
        </div>
        {!action && <GuestMenu open={open} onClose={() => setOpen(false)} onParent={() => setParent(true)} className="-inset-x-3 top-[28px]" />}
      </div>
      {parent !== null && <Suspense fallback={null}><ParentAccessModal open={parent} onClose={() => setParent(false)} /></Suspense>}
    </>
  );
}
