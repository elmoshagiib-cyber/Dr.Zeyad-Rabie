/**
 * هيكل لوحة المستر: نفس هيكل داش بورد الطالب. نافبار بعرض الشاشة واللوجو في النص،
 * وسيدبار بنفسجي عايم بعيد عن الحرف والصفحة المفتوحة طالعة منه. على الفون نفس اللوح بالعرض تحت النافبار.
 */
import { ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiArrowSquareOutBold, PiCaretDoubleLeftBold, PiCaretDoubleRightBold, PiMagnifyingGlassBold, PiSignOutBold, PiXBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { ModeSwitch } from "@/components/ui/ModeSwitch";
import { BarPattern } from "@/components/layout/BarArt";
import { useApplyInstructorTheme, useInstructorTheme } from "@/features/instructor/layout/instructorTheme";
import { useOpenQuestions } from "@/features/instructor/layout/openQuestions";
import { useToFix } from "@/features/instructor/layout/toFix";
import { PAGES, where } from "@/features/instructor/layout/nav";
import { match, short, useStudents } from "@/features/instructor/layout/students";
import { InsStyle } from "@/features/instructor/layout/InsStyle";
import { ask, AskHost, guard, KitStyle } from "@/features/instructor/ui/kit";

type Props = { children: ReactNode; type: "student" | "instructor" | "admin"; sidebarOpen: boolean; setSidebarOpen: (v: boolean) => void };
const SPRING = { type: "spring", stiffness: 330, damping: 32 } as const;
/** كل صفحة بتركّب الهيكل من أول وجديد، فبنفتكر مكان العلامة وتتحرك منه */
let lastV: { y: number; h: number; mini: boolean } | null = null, lastH: { x: number; w: number } | null = null, scV = 0, scH = 0, warmed = false;
/** باقي الصفحات بتتحمّل في الخلفية فالتنقل يبقى فوري */
function warm() {
  if (warmed || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  warmed = true;
  [() => import("@/features/instructor/pages/InstructorStudents"), () => import("@/features/instructor/pages/InstructorCourses"), () => import("@/features/instructor/pages/InstructorQuestions"), () => import("@/features/instructor/pages/InstructorWallets"), () => import("@/features/instructor/pages/InstructorSubscriptions"), () => import("@/features/instructor/pages/InstructorWatchProgress"), () => import("@/features/instructor/pages/StudentDetails"), () => import("@/features/instructor/pages/InstructorReports")]
    .reduce((p, l) => p.then(() => l().then(() => undefined, () => undefined)), Promise.resolve() as Promise<undefined | void>);
}

function Finder({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate(), all = useStudents();
  const [q, setQ] = useState(""), [at, setAt] = useState(0), box = useRef<HTMLInputElement>(null);
  useEffect(() => { box.current?.focus(); }, []);
  const hits = q.trim() ? (all || []).filter((s) => match(s, q)).slice(0, 7) : [];
  const go = (id?: number) => { if (!id) return; onClose(); navigate(`/instructor/students/${id}`); };
  return (
    <motion.div role="dialog" aria-modal="true" aria-label="بحث عن طالب" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="fixed inset-0 z-[90] bg-[#0A0812]/60 md:p-6 md:pt-[92px]" onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowDown") { e.preventDefault(); setAt((x) => Math.min(hits.length - 1, x + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setAt((x) => Math.max(0, x - 1)); } }}>
      <motion.div initial={{ y: -22 }} animate={{ y: 0 }} transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }} className="is-pop mx-auto flex h-full max-w-[620px] flex-col p-3 md:h-auto md:rounded-[30px] md:p-4">
        <form onSubmit={(e) => { e.preventDefault(); go(hits[at]?.id); }} className="flex gap-2">
          <label className="is-soft flex h-14 min-w-0 flex-1 items-center gap-3 rounded-[18px] px-4"><PiMagnifyingGlassBold size={21} className="shrink-0" /><input ref={box} value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} placeholder="اسم الطالب أو رقمه" aria-label="اسم الطالب أو رقمه" className="h-full min-w-0 flex-1 bg-transparent text-[18px] font-bold outline-none" /></label>
          <button type="button" onClick={onClose} aria-label="اقفل" className="is-soft flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px]"><PiXBold size={19} /></button>
        </form>
        <div className="mt-2 min-h-0 overflow-y-auto">
          {hits.map((s, i) => <button key={s.id} type="button" onMouseMove={() => at !== i && setAt(i)} onClick={() => go(s.id)} className={`flex w-full items-center gap-3 rounded-[18px] p-3 text-right ${i === at ? "is-soft" : ""}`}><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#EACD2C] text-[18px] font-black text-[#17112B]">{s.full_name.trim()[0]}</span><span className="min-w-0 flex-1"><b className="block truncate text-[17px] font-black leading-[1.6]">{s.full_name}</b><span className="is-m block text-[14.5px] font-bold">{short(s.grade)}، {s.type === "center" ? "سنتر" : "أونلاين"}</span></span><bdi dir="ltr" className="is-m text-[15px] font-bold tabular-nums">{s.phone}</bdi></button>)}
          {q.trim() && all && !hits.length && <p className="py-10 text-center text-[17px] font-black">مفيش طالب بالاسم أو الرقم ده</p>}
          {q.trim() && !all && <p className="is-m py-10 text-center text-[16px] font-bold">بنجيب الطلاب</p>}
        </div>
      </motion.div>
    </motion.div>
  );
}

type Nav = { go: (to: string) => void; on?: string; count: Record<string, number>; out: () => void };
const site = () => window.open("/", "_blank");

function Side({ on, count, out, go }: Nav) {
  const { user } = useApp(), art = useId();
  const [small, setSmall] = useState(() => { try { return localStorage.getItem("ins-side") === "1"; } catch { return false; } }), [xl, setXl] = useState(() => window.matchMedia("(min-width: 1280px)").matches), mini = small || !xl;
  const list = useRef<HTMLElement>(null), refs = useRef<Record<string, HTMLButtonElement | null>>({}), [at, setAt] = useState<{ y: number; h: number } | null>(null), from = useRef(lastV && lastV.mini === mini ? lastV : null);
  useLayoutEffect(() => { const m = window.matchMedia("(min-width: 1280px)"), f = () => setXl(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  useLayoutEffect(() => { if (list.current) list.current.scrollTop = scV; }, []);
  useLayoutEffect(() => {
    const el = on ? refs.current[on] : null, box = list.current; if (!el || !box) { setAt(null); return; }
    const p = { y: el.offsetTop, h: el.offsetHeight }; setAt(p); lastV = { ...p, mini };
    if (p.y < box.scrollTop + 8) box.scrollTop = p.y - 40; else if (p.y + p.h > box.scrollTop + box.clientHeight - 48) box.scrollTop = p.y + p.h - box.clientHeight + 64;
  }, [on, mini]);
  const flip = () => { setSmall(!small); from.current = null; try { localStorage.setItem("ins-side", small ? "" : "1"); } catch { /* مش مهم */ } };
  const name = (user?.name || "المستر").replace(/^(مستر|أ\.?|د\.?)\s+/, "").trim();
  return (
    <aside aria-label="لوحة المستر" className={`relative z-30 hidden h-full shrink-0 pb-4 pr-4 pt-5 md:block ${mini ? "w-[108px]" : "w-[264px]"}`}>
      <div className="isn relative flex h-full flex-col overflow-hidden rounded-[32px] text-white">
        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={art} /></defs><rect width="100%" height="100%" fill={`url(#${art})`} opacity=".45" /></svg>
        <div className={`relative flex shrink-0 items-center gap-3 ${mini ? "justify-center py-4" : "px-5 pb-2 pt-5"}`}><span className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-[#EACD2C] text-[21px] font-black text-[#17112B]">{name[0]}</span>{!mini && <span className="min-w-0"><b className="block truncate text-[17px] font-black leading-[1.6]">مستر {name.split(" ").slice(0, 2).join(" ")}</b><span className="block text-[14px] font-bold leading-[1.6]">لوحة المستر</span></span>}</div>
        <nav ref={list} onScroll={(e) => { scV = e.currentTarget.scrollTop; }} className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-[46px] pt-[24px]">
          {at && <motion.i aria-hidden className="isn-on absolute left-0 right-3 top-0 block" initial={{ y: from.current?.y ?? at.y, height: from.current?.h ?? at.h }} animate={{ y: at.y, height: at.h }} transition={SPRING} />}
          {PAGES.map(({ t, s, to, I, gap }) => { const a = to === on, n = count[to]; return (
            <button key={to} ref={(el) => { refs.current[to] = el; }} type="button" aria-current={a ? "page" : undefined} onClick={() => go(to)} className={`isn-i relative flex w-full items-center font-black ${a ? "isn-a" : ""} ${mini ? "h-[64px] flex-col justify-center gap-[3px] pr-3 text-[12.500px]" : `h-[45px] gap-3.5 pl-4 pr-8 text-[16.500px] ${gap ? "mt-3" : ""}`}`}>
              <I size={mini ? 25 : 23} className="isn-ic shrink-0" /><span className="whitespace-nowrap leading-[1.5]">{mini ? s || t : t}</span>
              {!!n && <bdi className={`flex items-center justify-center rounded-full bg-[#EACD2C] font-black tabular-nums text-[#17112B] ${mini ? "absolute right-[24px] top-1 h-[21px] min-w-[21px] px-1 text-[12px]" : "mr-auto h-[26px] min-w-[26px] px-2 text-[14px]"}`}>{n > 99 ? "99+" : n}</bdi>}
            </button>); })}
        </nav>
        <div className={`relative flex shrink-0 items-center ${mini ? "flex-col gap-1 py-3" : "justify-between px-4 py-2.5"}`}>
          <button type="button" onClick={out} aria-label="تسجيل الخروج" title="تسجيل الخروج" className={`isn-b flex h-11 items-center justify-center gap-2.5 rounded-full text-[15.500px] font-black ${mini ? "w-11" : "px-4"}`}><PiSignOutBold size={21} />{!mini && "خروج"}</button>
          {xl && <button type="button" onClick={flip} aria-label={mini ? "وسّع القايمة" : "صغّر القايمة"} title={mini ? "وسّع القايمة" : "صغّر القايمة"} className="isn-b flex h-11 w-11 items-center justify-center rounded-full">{mini ? <PiCaretDoubleLeftBold size={19} /> : <PiCaretDoubleRightBold size={19} />}</button>}
        </div>
      </div>
    </aside>
  );
}

/** الفون: نفس اللوح بالعرض تحت النافبار */
function Strip({ on, count, out, go }: Nav) {
  const art = useId(), box = useRef<HTMLElement>(null), refs = useRef<Record<string, HTMLButtonElement | null>>({}), from = useRef(lastH), [at, setAt] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const b = box.current, el = on ? refs.current[on] : null; if (!b || !b.offsetWidth) return;
    b.scrollLeft = scH; if (!el) { setAt(null); return; }
    setAt((lastH = { x: el.offsetLeft, w: el.offsetWidth })); const r = el.getBoundingClientRect(), v = b.getBoundingClientRect();
    b.scrollBy({ left: r.left + r.width / 2 - (v.left + v.width / 2), behavior: from.current ? "smooth" : "auto" });
  }, [on]);
  const cell = "isp-i relative flex h-full w-[76px] shrink-0 flex-col items-center justify-center gap-[3px] text-[13px] font-black";
  return (
    <div className="shrink-0 px-2.5 pb-2 pt-2 md:hidden"><div className="isp relative h-[70px] overflow-hidden rounded-[26px] text-white">
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={art} /></defs><rect width="100%" height="100%" fill={`url(#${art})`} opacity=".45" /></svg>
      <nav ref={box} aria-label="صفحات اللوحة" onScroll={(e) => { scH = e.currentTarget.scrollLeft; }} className="no-scrollbar relative flex h-full overflow-x-auto overflow-y-hidden overscroll-x-contain px-[18px]">
        {at && <motion.i aria-hidden className="isp-on absolute bottom-0 left-0 top-[7px] block" initial={{ x: from.current?.x ?? at.x, width: from.current?.w ?? at.w }} animate={{ x: at.x, width: at.w }} transition={SPRING} />}
        {PAGES.map(({ t, s, to, I }) => { const a = to === on, n = count[to]; return <button key={to} ref={(el) => { refs.current[to] = el; }} type="button" aria-label={t} aria-current={a ? "page" : undefined} onClick={() => go(to)} className={`${cell} ${a ? "isp-a" : ""}`}><I size={25} /><span className="whitespace-nowrap leading-[1.45]">{s || t}</span>{!!n && <bdi className="absolute right-[11px] top-[7px] flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[#EACD2C] px-1 text-[12px] font-black tabular-nums text-[#17112B]">{n > 99 ? "99+" : n}</bdi>}</button>; })}
        <button type="button" onClick={out} className={cell}><PiSignOutBold size={25} /><span className="leading-[1.45]">خروج</span></button>
      </nav>
    </div></div>
  );
}

export function DashboardLayout({ children, type }: Props) {
  useApplyInstructorTheme(type !== "student");
  const { logout } = useApp(), theme = useInstructorTheme(), asks = useOpenQuestions(), fix = useToFix();
  const navigate = useNavigate(), { pathname } = useLocation(), on = where(pathname), [find, setFind] = useState(false);
  useEffect(() => { const t = setTimeout(warm, 1200); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "/" && !(e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable=true]")) { e.preventDefault(); setFind(true); } };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, []);
  const out = async () => { if (!(await ask({ t: "تخرج من لوحة المستر؟", yes: "اخرج" }))) return; await logout(); navigate("/staff-login", { replace: true }); };
  const go = async (to: string) => { if (guard.on) { if (!(await ask({ t: "تخرج من غير ما تحفظ؟", s: "التعديلات اللي عملتها هتضيع.", yes: "اخرج", bad: true }))) return; guard.on = false; } navigate(to); };
  const nav = { on, out, go, count: { "/instructor/questions": asks, "/instructor/submissions": fix } };
  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" className="is theme-instructor flex h-[100dvh] flex-col overflow-hidden">
        <header className="is-nav z-40 shrink-0 pt-[env(safe-area-inset-top)]"><div className="is-navin mx-auto grid items-center gap-2 px-2.5 md:px-6">
          <div className="flex min-w-0 items-center"><button type="button" onClick={() => setFind(true)} aria-label="دوّر على طالب" className="is-nb flex h-9 items-center justify-center gap-2.5 rounded-full text-[15.500px] font-bold max-lg:w-9 md:h-11 md:max-lg:w-11 lg:w-[220px] lg:justify-start lg:px-4"><PiMagnifyingGlassBold size={19} /><span className="max-lg:hidden">دوّر على طالب</span></button></div>
          <button type="button" onClick={() => go("/instructor")} aria-label="الرئيسية" className="is-logo min-w-0">{([["alkemiaei-brand.svg?v=3", "max-md:hidden dark:hidden"], ["alkemiaei-white.svg?v=2", "hidden md:dark:block"], ["alkemiaei-solo-brand.svg", "md:hidden dark:hidden"], ["alkemiaei-solo-white.svg", "hidden max-md:dark:block"]] as const).map(([f, c]) => <img key={f} src={`/images/brand/${f}`} alt="" className={`h-full w-full object-contain ${c}`} draggable={false} />)}</button>
          <div className="flex min-w-0 items-center justify-end gap-1.5 md:gap-2"><ModeSwitch size="l" ctl={theme} className="cursor-pointer max-md:hidden" /><ModeSwitch ctl={theme} className="cursor-pointer md:hidden" /><button type="button" onClick={site} aria-label="افتح الموقع" title="افتح الموقع" className="is-nb flex h-9 w-9 shrink-0 items-center justify-center rounded-full md:h-11 md:w-11"><PiArrowSquareOutBold size={20} /></button></div>
        </div></header>
        <Strip {...nav} />
        <div className="flex min-h-0 flex-1">
          <Side {...nav} />
          <main className="is-main min-w-0 flex-1 overflow-y-auto px-4 pb-[max(32px,env(safe-area-inset-bottom))] pt-3 md:px-7 md:pb-12 md:pt-8 lg:px-10"><div className="mx-auto w-full max-w-[1180px]">{children}</div></main>
        </div>
        <AnimatePresence>{find && <Finder onClose={() => setFind(false)} />}</AnimatePresence>
        <AskHost /><InsStyle /><KitStyle />
        <style>{`
          .is-nav { background: #FFFFFF; box-shadow: 0 1px 0 #E6E6E9; } html.dark .is-nav { background: #0B0B0D; box-shadow: 0 1px 0 #26262B; } .is-navin { grid-template-columns: 1fr auto 1fr; height: 60px; max-width: 1520px; } @media (min-width: 768px) { .is-navin { height: 72px; } }
          .is-nb { background: #F2F2F3; color: #17112B; transition: background-color .2s; } .is-nb:hover { background: #E8E8EA; } html.dark .is-nb { background: #26262B; color: #F5F5F7; } html.dark .is-nb:hover { background: #303036; } .is-nb > svg { color: #6323E6; } html.dark .is-nb > svg { color: #EACD2C; } .is-logo { height: 40px; width: 103px; } @media (min-width: 768px) { .is-logo { height: 46px; width: 168px; } }
          .isn, .isp { background: #6323E6; --pg: #FFFFFF; } html.dark :is(.isn, .isp) { background: #17171B; --pg: #000000; }
          .isn-on { background: var(--pg); border-radius: 0 24px 24px 0; } .isn-on::before, .isn-on::after { content: ""; position: absolute; left: 0; width: 22px; height: 22px; } .isn-on::before { bottom: calc(100% - 1px); border-bottom-left-radius: 22px; box-shadow: -11px 11px 0 8px var(--pg); clip-path: inset(0); } .isn-on::after { top: calc(100% - 1px); border-top-left-radius: 22px; box-shadow: -11px -11px 0 8px var(--pg); clip-path: inset(0); }
          .isn nav { mask-image: linear-gradient(transparent, #000 18px calc(100% - 36px), transparent); -webkit-mask-image: linear-gradient(transparent, #000 18px calc(100% - 36px), transparent); }
          .isn-i, .isp-i { transition: color .25s; -webkit-tap-highlight-color: transparent; } :is(.isn-a, .isp-a) { color: #6323E6; } html.dark :is(.isn-a, .isp-a) { color: #EACD2C; } .isn-ic { transition: transform .4s cubic-bezier(.34,1.56,.64,1); } .isn-a .isn-ic { transform: scale(1.1); }
          .isp-on { background: var(--pg); border-radius: 22px 22px 0 0; } .isp-on::before, .isp-on::after { content: ""; position: absolute; bottom: 0; width: 18px; height: 18px; } .isp-on::before { right: calc(100% - 1px); border-bottom-right-radius: 18px; box-shadow: 9px 9px 0 7px var(--pg); clip-path: inset(0); } .isp-on::after { left: calc(100% - 1px); border-bottom-left-radius: 18px; box-shadow: -9px 9px 0 7px var(--pg); clip-path: inset(0); }
          @media (prefers-reduced-motion: no-preference) { .isn-a, .isp-a { animation: isn-c .34s ease-in; } } @keyframes isn-c { 0%, 45% { color: #FFFFFF; } }
          @media (hover: hover) { .isn-i:not(.isn-a):hover, .isn-b:hover { color: #EACD2C; } .isn-i:not(.isn-a):hover .isn-ic { transform: translateY(-3px) rotate(-8deg); } } .is :is(.isn, .isp) button:focus-visible { outline-offset: -4px; border-radius: 22px; }
        `}</style>
      </div>
    </MotionConfig>
  );
}
