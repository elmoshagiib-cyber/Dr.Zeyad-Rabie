/** النوتة: مقفولة بغلافها، ترفعه لفوق بصباعك (أو تدوس عليه) فتتفتح على الصفحات */
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { PiArrowUpBold, PiCheckBold, PiCloudSlashBold, PiXBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { shortGrade } from "@/lib/grade";
import { CoverFront } from "./Cover";
import { COVERS } from "./covers";
import PageEditor from "./PageEditor";
import { edit, openBook, useBook } from "./store";
const LessonNotes = lazy(() => import("./LessonNotes"));
const Tasks = lazy(() => import("./Tasks"));

export type Tab = "pages" | "lessons" | "tasks";
const TABS: [Tab, string][] = [["pages", "صفحاتي"], ["lessons", "نوت الحصص"], ["tasks", "مهامي"]];

export default function Notebook({ start, onClose }: { start?: Tab; onClose: () => void }) {
  const { user } = useApp();
  const { book, state, ready } = useBook();
  const [tab, setTab] = useState<Tab>(start || "pages");
  const [open, setOpen] = useState(false);
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  // زاوية الغلاف: 0 مقفول، 180 مرفوع كله
  const turn = useMotionValue(0);
  const scale = useTransform(turn, [0, 120], [0.93, 1]);
  const shade = useTransform(turn, [0, 90, 180], [0, 0.32, 0]);
  const shown = useTransform(turn, (v) => (v > 176 ? "none" : "block"));
  const front = useTransform(turn, (v) => (v < 90 ? 1 : 0));
  const back = useTransform(turn, (v) => (v < 90 ? 0 : 1));

  const lift = useCallback(() => { setOpen(true); animate(turn, 180, still ? { duration: 0 } : { duration: 0.85, ease: [0.45, 0, 0.15, 1] }); }, [turn, still]);
  const shut = useCallback(() => { setOpen(false); (document.activeElement as HTMLElement)?.blur?.(); animate(turn, 0, still ? { duration: 0 } : { duration: 0.5, ease: [0.45, 0, 0.15, 1] }).then(onClose); }, [turn, still, onClose]);
  useEffect(() => { if (user?.studentId) openBook(user.studentId); }, [user?.studentId]);
  useEffect(() => { if (!start) return; const t = setTimeout(lift, 450); return () => clearTimeout(t); }, [start, lift]);
  useEffect(() => {
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); if (turn.get() > 90) shut(); else onClose(); } };
    document.addEventListener("keydown", key, true);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", key, true); };
  }, [shut, onClose, turn]);
  // السحب لفوق بيحرّك الغلاف مع الصباع بالظبط
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const H = () => (box.current?.clientHeight || 700) * 0.85;

  return (
    <motion.div role="dialog" aria-modal="true" aria-label="نوتتي" dir="rtl" className="nb fixed inset-0 z-[10000] flex items-center justify-center md:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
      <button type="button" tabIndex={-1} aria-label="اقفل النوتة" onClick={() => (open ? shut() : onClose())} className="absolute inset-0 cursor-default bg-black/70" />
      <motion.div ref={box} style={{ scale, perspective: 1700 }} initial={{ y: 70 }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} className="relative h-[100dvh] w-full md:h-[min(900px,92dvh)] md:max-w-[720px]">
        {/* جوه النوتة */}
        <div inert={!open} className="nb-body absolute inset-x-0 bottom-0 top-[max(20px,env(safe-area-inset-top))] flex flex-col overflow-hidden rounded-t-[26px] pt-[30px] md:rounded-[30px]">
          <header className="shrink-0 px-4 pt-1">
            <div className="flex items-center gap-3">
              <h2 className="nb-h text-[25px] font-black leading-[1.55]">{kashida("نوتتي", 2)}</h2>
              <span aria-live="polite" className="nb-m flex items-center gap-1.5 text-[13.5px] font-bold">{state === "saved" ? <><PiCheckBold size={15} /> محفوظة</> : state === "saving" ? "بتتحفظ" : <><PiCloudSlashBold size={16} /> محفوظة على جهازك لحد ما النت يرجع</>}</span>
              <button type="button" onClick={shut} aria-label="اقفل النوتة" className="nb-key mr-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><PiXBold size={19} /></button>
            </div>
            <div role="tablist" className="mt-1 flex gap-6 px-1">
              {TABS.map(([k, t]) => <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={`relative h-11 text-[16px] font-black ${tab === k ? "nb-h" : "nb-m"}`}>{t}{tab === k && <motion.i layoutId="nb-tab" className="absolute inset-x-0 bottom-0 block h-[4px] rounded-full bg-[#EACD2C]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}</button>)}
            </div>
          </header>
          <div className="nb-line min-h-0 flex-1">
            <Suspense fallback={null}>
              {tab === "pages" ? ready && <PageEditor /> : tab === "lessons" ? <LessonNotes onGo={onClose} /> : user?.studentId && <Tasks sid={user.studentId} />}
            </Suspense>
          </div>
          <motion.i aria-hidden style={{ opacity: shade }} className="pointer-events-none absolute inset-0 block bg-black" />
        </div>

        {/* الغلاف */}
        <motion.div style={{ rotateX: turn, display: shown, transformStyle: "preserve-3d" }} className="absolute inset-x-0 bottom-0 top-[max(20px,env(safe-area-inset-top))] z-[2] origin-top md:bottom-0">
          <motion.div role="button" tabIndex={open ? -1 : 0} aria-label="افتح النوتة" style={{ opacity: front, touchAction: "none" }}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lift(); } }}
            onPointerDown={(e) => { if ((e.target as Element).closest("[data-pick]")) return; drag.current = { y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { const d = drag.current; if (!d) return; const m = d.y - e.clientY; if (Math.abs(m) > 6) d.moved = true; if (d.moved) turn.set(Math.max(0, Math.min(170, (m / H()) * 180))); }}
            onPointerUp={() => { const d = drag.current; drag.current = null; if (!d) return; if (!d.moved || turn.get() > 32) lift(); else animate(turn, 0, { type: "spring", stiffness: 300, damping: 26 }); }}
            onPointerCancel={() => { drag.current = null; animate(turn, 0); }}
            className="absolute inset-0 cursor-grab select-none overflow-hidden rounded-t-[26px] outline-none active:cursor-grabbing md:rounded-[30px]">
            <CoverFront i={book.cover} name={user?.name || ""} grade={shortGrade(user?.grade)} />
            <div className="absolute inset-x-0 bottom-[max(26px,env(safe-area-inset-bottom))] flex flex-col items-center gap-5" style={{ color: (COVERS[book.cover] || COVERS[0]).ink }}>
              <span className="flex flex-col items-center gap-1 text-[16.5px] font-black"><PiArrowUpBold size={24} className="nb-up" /> ارفع الغلاف</span>
              <span data-pick className="flex gap-3">{COVERS.map((c, i) => <button key={c.name} type="button" aria-label={`غلاف ${c.name}`} aria-pressed={book.cover === i} onClick={(e) => { e.stopPropagation(); edit((b) => ({ ...b, cover: i, coverAt: Date.now() })); }} className="h-10 w-10 rounded-full" style={{ background: c.small ? `url(${c.small}) 55% 32% / 190%` : c.bg, boxShadow: `0 0 0 3px ${book.cover === i ? (COVERS[book.cover] || COVERS[0]).ink : (COVERS[book.cover] || COVERS[0]).img ? "#FFFFFF" : "rgba(255,255,255,.35)"}` }} />)}</span>
            </div>
          </motion.div>
          <motion.i aria-hidden style={{ opacity: back, background: (COVERS[book.cover] || COVERS[0]).back }} className="pointer-events-none absolute inset-0 block rounded-t-[26px] md:rounded-[30px]" />
        </motion.div>

        {/* السلك اللي ماسك النوتة من فوق */}
        <div aria-hidden className="pointer-events-none absolute inset-x-5 top-[max(4px,calc(env(safe-area-inset-top)-16px))] z-[3] flex justify-between">{Array.from({ length: 13 }, (_, i) => <i key={i} className={`nb-ringw block h-[36px] w-[9px] rounded-full ${i % 2 ? "max-sm:hidden" : ""}`} />)}</div>
      </motion.div>
      <style>{`
        .nb { --ink: #17112B; } html.dark .nb { --ink: #F5F5F7; }
        .nb-body { background: #FFFFFF; color: #17112B; } html.dark .nb-body { background: #0C0C0E; color: #F5F5F7; }
        .nb-h { color: #6323E6; } html.dark .nb-h { color: #FFFFFF; } .nb-m { color: #65656E; } html.dark .nb-m { color: #A3A3AD; }
        .nb-line { border-top: 1.5px solid #E4E4E8; } html.dark .nb-line { border-top-color: #26262B; }
        .nb-key { background: #F2F2F3; color: #17112B; } html.dark .nb-key { background: #1F1F24; color: #F5F5F7; }
        .nb-on { background: #6323E6; color: #FFFFFF; } html.dark .nb-on { background: #EACD2C; color: #17112B; }
        .nb-t { color: #3F3F47; } html.dark .nb-t { color: #C9C9D1; } .nb-tools { background: #F2F2F3; } html.dark .nb-tools { background: #1F1F24; }
        .nb-ring { box-shadow: 0 0 0 3px #FFFFFF, 0 0 0 6px var(--ink); } html.dark .nb-ring { box-shadow: 0 0 0 3px #0C0C0E, 0 0 0 6px var(--ink); }
        .nb-bar { border-top: 1.5px solid #E4E4E8; background: #FFFFFF; } html.dark .nb-bar { border-top-color: #26262B; background: #0C0C0E; }
        .nb-card, .nb-in { background: #F6F6F7; } html.dark :is(.nb-card, .nb-in) { background: #17171B; } .nb-in::placeholder, .nb-in input::placeholder { color: #7A7A83; }
        .nb-row + .nb-row { border-top: 1.5px solid #ECECEF; } html.dark .nb-row + .nb-row { border-top-color: #232327; }
        .nb-check { box-shadow: inset 0 0 0 2.5px #B9B9C1; } html.dark .nb-check { box-shadow: inset 0 0 0 2.5px #55555E; }
        .nb-track { background: #E4E4E8; } html.dark .nb-track { background: #2B2B31; } .nb-dot { box-shadow: 0 0 0 3.5px #FFFFFF; } html.dark .nb-dot { box-shadow: 0 0 0 3.5px #0C0C0E; }
        .nb-paper { background-color: #FFFFFF; --l: #E6E6EA; } html.dark .nb-paper { background-color: #0C0C0E; --l: #232328; }
        .nb-paper textarea { color: inherit; } .nb-paper textarea::placeholder { color: #8A8A93; }
        .nb-lines { background-image: repeating-linear-gradient(to bottom, transparent 0 calc(var(--u) - 1.5px), var(--l) calc(var(--u) - 1.5px) var(--u)); }
        .nb-grid { background-image: repeating-linear-gradient(to bottom, transparent 0 calc(var(--u) - 1.5px), var(--l) calc(var(--u) - 1.5px) var(--u)), repeating-linear-gradient(to right, transparent 0 calc(var(--u) - 1.5px), var(--l) calc(var(--u) - 1.5px) var(--u)); }
        .nb-ringw { background: #C9C9D1; box-shadow: inset 0 0 0 2px #A1A1AA; } html.dark .nb-ringw { background: #8E8E98; box-shadow: inset 0 0 0 2px #6B6B75; }
        .nb button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; } .nb button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
        @media (prefers-reduced-motion: no-preference) { .nb-up { animation: nb-up 1.5s ease-in-out infinite; } } @keyframes nb-up { 50% { transform: translateY(-8px); } }
      `}</style>
    </motion.div>
  );
}
