/** النوتة: مقفولة بغلافها، ترفعه لفوق بصباعك (أو تدوس عليه) فتتفتح على الصفحات */
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { PiArrowUpBold, PiCheckBold, PiCloudSlashBold, PiXBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { shortGrade } from "@/lib/grade";
import { CoverFront } from "./Cover";
import { COVERS } from "./covers";
import PageEditor from "./PageEditor";
import { edit, openBook, useBook } from "./store";
import { loadQuestions, unseen, useQuestions } from "./questions";
import { Wire } from "./Wire";
const LessonNotes = lazy(() => import("./LessonNotes"));
const Questions = lazy(() => import("./Questions"));
const Tasks = lazy(() => import("./Tasks"));

export type Tab = "pages" | "lessons" | "asks" | "tasks";
const TABS: [Tab, string][] = [["pages", "صفحاتي"], ["lessons", "نوت الحصص"], ["asks", "أسئلتي"], ["tasks", "مهامي"]];

const useWide = () => {
  const [w, set] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => { const m = window.matchMedia("(min-width: 1024px)"), f = () => set(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return w;
};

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

  // على اللاب: الغلاف كتاب بالطول، ولما يترفع الورقة بتتفرد على الجنبين
  const wide = useWide();
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const lid = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState(0);
  useLayoutEffect(() => {
    const m = () => setSide(Math.max(0, ((box.current?.offsetWidth || 0) - (lid.current?.offsetWidth || box.current?.offsetWidth || 0)) / 2));
    m(); window.addEventListener("resize", m); return () => window.removeEventListener("resize", m);
  }, [wide]);
  const gap = useTransform(turn, [35, 160], [side, 0]);
  const clip = useTransform(gap, (g) => (g > 0.5 ? `inset(0 ${g}px 0 ${g}px round 30px)` : "none"));
  const wire = useTransform(gap, (g) => g + 20);

  const lift = useCallback(() => { setOpen(true); animate(turn, 180, still ? { duration: 0 } : { duration: 0.85, ease: [0.45, 0, 0.15, 1] }); }, [turn, still]);
  const shut = useCallback(() => { setOpen(false); (document.activeElement as HTMLElement)?.blur?.(); animate(turn, 0, still ? { duration: 0 } : { duration: 0.5, ease: [0.45, 0, 0.15, 1] }).then(onClose); }, [turn, still, onClose]);
  const fresh = unseen(useQuestions());
  useEffect(() => { if (user?.studentId) { openBook(user.studentId); loadQuestions(user.studentId); } }, [user?.studentId]);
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
    <motion.div role="dialog" aria-modal="true" aria-label="نوتتي" dir="rtl" className="nb fixed inset-0 z-[10000] flex items-center justify-center md:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
      <button type="button" tabIndex={-1} aria-label="اقفل النوتة" onClick={() => (open ? shut() : onClose())} className="absolute inset-0 cursor-default bg-black/70" />
      <motion.div ref={box} style={{ scale, perspective: 1700 }} initial={{ y: 70 }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} className="relative h-[100dvh] w-full md:h-full">
        {/* جوه النوتة */}
        <motion.div inert={!open} style={{ clipPath: clip }} className="nb-body absolute inset-x-0 bottom-0 top-[max(20px,env(safe-area-inset-top))] flex flex-col overflow-hidden rounded-t-[26px] pt-[38px] md:rounded-[30px] lg:flex-row lg:pt-0">
          <aside className="flex shrink-0 flex-col px-4 pt-1 lg:w-[284px] xl:w-[330px] lg:overflow-y-auto lg:px-5 lg:pb-5 lg:pt-[42px]">
            <div className="flex items-center gap-3">
              <h2 className="nb-h text-[25px] font-black leading-[1.55] lg:text-[32px]">{kashida("نوتتي", 2)}</h2>
              <span aria-live="polite" className="nb-m flex items-center gap-1.5 text-[13.5px] font-bold">{state === "saved" ? <><PiCheckBold size={15} /> محفوظة</> : state === "saving" ? "بتتحفظ" : <><PiCloudSlashBold size={16} className="shrink-0" /> محفوظة على جهازك لحد ما النت يرجع</>}</span>
              <button type="button" onClick={shut} aria-label="اقفل النوتة" className="nb-key mr-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><PiXBold size={19} /></button>
            </div>
            <div role="tablist" className="mt-1 flex justify-between gap-2 px-1 md:justify-start md:gap-8 nb-tabs lg:mt-4 lg:flex-col lg:gap-1.5 lg:px-0">
              {TABS.map(([k, t]) => {
                const on = tab === k, badge = k === "asks" && fresh ? <bdi className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#E5484D] px-1.5 text-[13px] text-white">{fresh}</bdi> : null;
                return wide
                  ? <button key={k} role="tab" type="button" aria-selected={on} onClick={() => setTab(k)} className={`flex h-[50px] items-center justify-between rounded-[17px] px-4 text-[17px] font-black ${on ? "nb-tab" : "nb-t"}`}>{t}{badge}</button>
                  : <button key={k} role="tab" type="button" aria-selected={on} onClick={() => setTab(k)} className={`relative flex h-11 items-center gap-1.5 text-[clamp(14.5px,4.1vw,16.5px)] font-black ${on ? "nb-h" : "nb-m"}`}>{t}{badge}{on && <motion.i layoutId="nb-tab" className="absolute inset-x-0 bottom-0 block h-[4px] rounded-full bg-[#EACD2C]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}</button>;
              })}
            </div>
            {/* على اللاب أدوات الصفحة هنا جنب الورقة */}
            {wide && <div ref={setSlot} className="nb-slot mt-5 flex flex-1 flex-col pt-5 empty:hidden" />}
          </aside>
          <div className="nb-line min-h-0 min-w-0 flex-1 lg:pt-[34px]">
            <Suspense fallback={null}>
              {tab === "pages" ? ready && <PageEditor slot={wide ? slot : undefined} /> : tab === "lessons" ? <LessonNotes onGo={onClose} onAsks={() => setTab("asks")} slot={wide ? slot : undefined} /> : tab === "asks" ? <Questions onGo={onClose} /> : user?.studentId && <Tasks sid={user.studentId} />}
            </Suspense>
          </div>
          <motion.i aria-hidden style={{ opacity: shade }} className="pointer-events-none absolute inset-0 block bg-black" />
        </motion.div>

        {/* الغلاف */}
        <motion.div ref={lid} style={{ rotateX: turn, display: shown, transformStyle: "preserve-3d" }} className="nb-lid absolute inset-x-0 bottom-0 top-[max(20px,env(safe-area-inset-top))] z-[2] mx-auto origin-top">
          <motion.div role="button" tabIndex={open ? -1 : 0} aria-label="افتح النوتة" style={{ opacity: front, touchAction: "none" }}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lift(); } }}
            onPointerDown={(e) => { if ((e.target as Element).closest("[data-pick]")) return; drag.current = { y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { const d = drag.current; if (!d) return; const m = d.y - e.clientY; if (Math.abs(m) > 6) d.moved = true; if (d.moved) turn.set(Math.max(0, Math.min(170, (m / H()) * 180))); }}
            onPointerUp={() => { const d = drag.current; drag.current = null; if (!d) return; if (!d.moved || turn.get() > 32) lift(); else animate(turn, 0, { type: "spring", stiffness: 300, damping: 26 }); }}
            onPointerCancel={() => { drag.current = null; animate(turn, 0); }}
            className="absolute inset-0 cursor-grab select-none overflow-hidden rounded-t-[26px] outline-none active:cursor-grabbing md:rounded-[30px]">
            <CoverFront i={book.cover} name={user?.name || ""} grade={shortGrade(user?.grade)} picks={
              <div className="flex shrink-0 flex-col items-center gap-4 md:gap-2.5">
                <span className="flex flex-col items-center gap-1 text-[16.5px] font-black md:flex-row md:gap-2 md:text-[clamp(14px,2vh,16.5px)]"><PiArrowUpBold size={22} className="nb-up" /> ارفع الغلاف</span>
                <span data-pick className="flex gap-3 md:gap-2.5">{COVERS.map((c, i) => <button key={c.name} type="button" aria-label={`غلاف ${c.name}`} aria-pressed={book.cover === i} onClick={(e) => { e.stopPropagation(); edit((b) => ({ ...b, cover: i, coverAt: Date.now() })); }} className="h-10 w-10 rounded-full md:h-[clamp(28px,4.4vh,38px)] md:w-[clamp(28px,4.4vh,38px)]" style={{ background: c.small ? `url(${c.small}) 55% 32% / 190%` : c.bg, boxShadow: `0 0 0 3px ${book.cover === i ? (COVERS[book.cover] || COVERS[0]).ink : (COVERS[book.cover] || COVERS[0]).img ? "#FFFFFF" : "rgba(255,255,255,.35)"}` }} />)}</span>
              </div>
            } />
          </motion.div>
          <motion.i aria-hidden style={{ opacity: back, background: (COVERS[book.cover] || COVERS[0]).back }} className="pointer-events-none absolute inset-0 block rounded-t-[26px] md:rounded-[30px]" />
        </motion.div>

        {/* السلك اللي ماسك النوتة من فوق */}
        <motion.div aria-hidden style={{ left: wire, right: wire }} className="pointer-events-none absolute top-[max(0px,calc(env(safe-area-inset-top)-20px))] z-[3] h-[52px]"><Wire /></motion.div>
      </motion.div>
      <style>{`
        .nb { --ink: #17112B; } html.dark .nb { --ink: #F5F5F7; }
        .nb-body { background: #FFFFFF; color: #17112B; } html.dark .nb-body { background: #0C0C0E; color: #F5F5F7; }
        .nb-h { color: #6323E6; } html.dark .nb-h { color: #FFFFFF; } .nb-m { color: #65656E; } html.dark .nb-m { color: #A3A3AD; }
        .nb-line { border-top: 1.5px solid #E4E4E8; } html.dark .nb-line { border-top-color: #26262B; }
        @media (min-width: 768px) { .nb-lid { width: calc((100dvh - 52px) * .8); max-width: 100%; } }
        @media (min-width: 1024px) { html .nb .nb-line { border-top: 0; border-right: 1.5px solid #E4E4E8; } html.dark .nb .nb-line { border-right-color: #26262B; } }
        .nb-tab { background: #6323E6; color: #FFFFFF; } html.dark .nb-tab { background: #EACD2C; color: #17112B; } .nb-slot { border-top: 1.5px solid #E4E4E8; } html.dark .nb-slot { border-top-color: #26262B; }
        @media (min-width: 1024px) and (max-height: 800px) { .nb-tabs { display: grid; grid-template-columns: 1fr 1fr; } .nb-tabs > button { height: 44px; padding: 0 12px; font-size: 15px; } .nb-slot { margin-top: 12px; padding-top: 12px; } }
        .nb-newp { background: #FFFFFF; } html.dark .nb-newp { background: #0C0C0E; }
        .nb-spread > * + * { border-right: 1.5px solid #D5D5DB; } html.dark .nb-spread > * + * { border-right-color: #34343B; }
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
        .nb button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; } .nb button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
        @media (prefers-reduced-motion: no-preference) { .nb-up { animation: nb-up 1.5s ease-in-out infinite; } } @keyframes nb-up { 50% { transform: translateY(-8px); } }
      `}</style>
    </motion.div>
  );
}
